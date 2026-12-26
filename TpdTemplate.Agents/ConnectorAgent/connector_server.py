#!/usr/bin/env python3
"""
Connector MCP server — the single, self-contained external-access gateway for the
TpdTemplate SDD agent suite. One MCP server bundles every integration the agents need:

  - azure-devops : work items, Test Plan test cases, wiki, pipelines, pull requests
  - app          : read-only (GET) access to the deployed TpdTemplate API
  - teams        : post a message to a Microsoft Teams channel through a webhook

Configuration comes from the environment (or ConnectorAgent/.env); nothing is defaulted to a
real organization or host:
  - Azure DevOps: AZDO_ORG, AZDO_PROJECT, AZDO_REPO. AZDO_AUTH_MODE = "azcli" (default; uses
    your `az login` session) | "pat" (AZDO_PAT, or a raw AZDO_BEARER_TOKEN).
  - TpdTemplate API: APP_BASE_URL and APP_API_TOKEN, a bearer token you supply. The token is
    sent to the APP_BASE_URL origin only and is never returned by any tool.
  - Teams: TEAMS_WEBHOOK_URL (a secret).
"""

import asyncio
import base64
import concurrent.futures
import json
import os
import shutil
import subprocess
import tempfile
import time
from email import policy as _email_policy
from email.parser import BytesParser as _EmailBytesParser
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, quote, unquote, urlparse

import httpx
from dotenv import load_dotenv

try:
    import winreg  # Windows-only; lets us re-read User-scope env vars live (no restart needed)
except ImportError:  # pragma: no cover - non-Windows
    winreg = None

from mcp.server import Server
from mcp.server.stdio import stdio_server
from mcp.types import CallToolResult, TextContent, Tool

# Config lives beside this server (ConnectorAgent/.env); also honor a .env in the launch cwd.
load_dotenv(Path(__file__).resolve().parent / ".env")
load_dotenv()

# --------------------------------------------------------------------------- config
API_TIMEOUT = int(os.getenv("API_TIMEOUT", "30"))

# The deployed TpdTemplate API (app_api_get / app_token_status). No default host: the caller
# decides which environment (DEV / STAGING / PROD) the connector points at.
APP_BASE_URL = os.getenv("APP_BASE_URL", "").strip()

# Microsoft Teams — Workflows webhook ("Post to a channel when a webhook request is received"
# template, or an equivalent Power Automate flow). Requires an Adaptive Card payload, not plain
# text. One default destination; the URL itself is a secret (never logged or echoed back).
TEAMS_WEBHOOK_URL = os.getenv("TEAMS_WEBHOOK_URL", "")

# azure devops — org, project and repo have no default; see _require_azdo_config
AZDO_ORG = os.getenv("AZDO_ORG", "").strip()
AZDO_PROJECT = os.getenv("AZDO_PROJECT", "").strip()
AZDO_PAT = os.getenv("AZDO_PAT", "")
AZDO_BEARER_TOKEN = os.getenv("AZDO_BEARER_TOKEN", "")
AZDO_AUTH_MODE = os.getenv("AZDO_AUTH_MODE", "azcli").strip().lower()
AZ_CLI_PATH = os.getenv("AZ_CLI_PATH", "")
AZDO_API_VERSION = os.getenv("AZDO_API_VERSION", "7.0")
AZDO_TESTPLAN_API_VERSION = os.getenv("AZDO_TESTPLAN_API_VERSION", "7.1")
# The work-item Comments (Discussion) endpoint is only served under a preview api-version.
AZDO_COMMENTS_API_VERSION = os.getenv("AZDO_COMMENTS_API_VERSION", "7.1-preview.4")
# Pipelines/build endpoints (devops-pipeline-agent). Same org/project, same az-CLI auth.
AZDO_PIPELINES_API_VERSION = os.getenv("AZDO_PIPELINES_API_VERSION", "7.0")
AZDO_RESOURCE_APP_ID = "499b84ac-1321-427f-aa17-267ca6975798"
AZDO_BASE_URL = f"https://dev.azure.com/{quote(AZDO_ORG)}/{quote(AZDO_PROJECT)}/_apis"
# The git repository the PR tools address. A name works as an id in the REST route.
AZDO_REPO = os.getenv("AZDO_REPO", "").strip()

_RICH_TEXT_FIELD_HINT = (
    "This is an HTML rich-text field — plain \\n newlines are NOT rendered as line breaks. "
    "Use HTML: <div>/<br/> for line breaks and paragraphs, <b> for headings, <ol><li> for "
    "numbered steps, <ul><li> for bullet lists. Do not use angle brackets for anything other "
    "than real HTML tags (e.g. write \"the employee's id\", not \"<employee id>\") — ADO strips "
    "unrecognized tag-like text silently."
)
_RICH_TEXT_NOTE = (
    "IMPORTANT: description/repro_steps/system_info/acceptance_criteria are HTML rich-text "
    "fields — format them with real HTML tags (<div>, <br/>, <b>, <ol>/<li>, <ul>/<li>), not "
    "plain-text newlines, or the content renders as one unreadable wall of text."
)

server = Server("connector")


# ============================================================ az-CLI auth (Azure DevOps)
# Cache AAD tokens per resource so we don't shell out to `az` on every request.
_token_cache: dict[str, dict[str, Any]] = {}  # resource -> {"token": str, "exp": float}
# Run `az` off the event-loop thread: a blocking subprocess on Windows' asyncio
# Proactor loop deadlocks the MCP stdio transport while its overlapped I/O is in flight.
_AZ_EXECUTOR = concurrent.futures.ThreadPoolExecutor(max_workers=1, thread_name_prefix="azcli-token")


def _resolve_az_cli() -> str | None:
    if AZ_CLI_PATH and os.path.exists(AZ_CLI_PATH):
        return AZ_CLI_PATH
    az_path = shutil.which("az")
    if az_path:
        return az_path
    windows_default = r"C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin\az.cmd"
    if os.path.exists(windows_default):
        return windows_default
    return None


def _az_token(resource: str) -> str:
    """Mint an AAD access token for `resource` from the `az login` session (cached ~50m)."""
    now = time.time()
    cached = _token_cache.get(resource)
    if cached and now < cached["exp"]:
        return cached["token"]
    az_executable = _resolve_az_cli()
    if not az_executable:
        raise RuntimeError(
            "azcli auth requested but Azure CLI was not found. Install Azure CLI or set AZ_CLI_PATH."
        )
    cmd = [
        az_executable, "account", "get-access-token",
        "--resource", resource, "--query", "accessToken", "-o", "tsv",
    ]
    # stdin=DEVNULL is essential: the MCP server's stdin is the JSON-RPC pipe, and a
    # child az.cmd/cmd.exe that inherits it blocks indefinitely on Windows.
    proc = _AZ_EXECUTOR.submit(
        subprocess.run, cmd,
        stdin=subprocess.DEVNULL, capture_output=True, text=True, check=False, timeout=30,
    ).result(timeout=35)
    if proc.returncode != 0:
        raise RuntimeError(
            f"Unable to get an Azure access token for {resource}. Run 'az login' first. "
            f"Details: {proc.stderr.strip() or proc.stdout.strip()}"
        )
    token = proc.stdout.strip()
    if not token:
        raise RuntimeError("Azure CLI returned an empty token. Run 'az login' and try again.")
    _token_cache[resource] = {"token": token, "exp": now + 50 * 60}
    return token


def _azdo_authorization() -> str:
    if AZDO_AUTH_MODE == "azcli":
        return f"Bearer {_az_token(AZDO_RESOURCE_APP_ID)}"
    if AZDO_BEARER_TOKEN:
        return f"Bearer {AZDO_BEARER_TOKEN}"
    if not AZDO_PAT:
        raise RuntimeError(
            "No Azure DevOps authentication configured. "
            "Set AZDO_PAT, or set AZDO_AUTH_MODE=azcli and run 'az login'."
        )
    encoded = base64.b64encode(f":{AZDO_PAT}".encode()).decode()
    return f"Basic {encoded}"


class ConfigError(RuntimeError):
    """A required setting is missing or invalid. The message is user-facing guidance."""


class TokenError(RuntimeError):
    """No usable (present + unexpired) APP_API_TOKEN. The message is user-facing guidance —
    surfaced verbatim so the caller can fix and retry. Never contains the token."""


def _require_azdo_config(tool: str, args: dict) -> None:
    """Fail with a clear message, before any request, when a tool's Azure DevOps settings are unset."""
    if tool == "azdo_read_email_attachment" and args.get("localPath"):
        return  # purely local
    if tool in ("azdo_download_attachment", "azdo_read_email_attachment"):
        needed = {} if args.get("url") else {"AZDO_ORG": AZDO_ORG}
    elif tool == "azdo_get_wiki_page":
        needed = {} if args.get("url") else {
            "AZDO_ORG": args.get("org") or AZDO_ORG, "AZDO_PROJECT": args.get("project") or AZDO_PROJECT,
        }
    else:
        needed = {"AZDO_ORG": AZDO_ORG, "AZDO_PROJECT": AZDO_PROJECT}
        if "pull_request" in tool:
            needed["AZDO_REPO"] = AZDO_REPO
    missing = [name for name, value in needed.items() if not value]
    if missing:
        raise ConfigError(
            f"{', '.join(missing)} not set. Set it in the environment or in "
            "TpdTemplate.Agents/ConnectorAgent/.env, then restart the connector."
        )


def _read_user_env_var(name: str) -> str | None:
    """Read the CURRENT User-scope env var from the registry (Windows) so a value updated AFTER
    the server started is picked up live — no Claude Code / server restart needed. None if N/A."""
    if winreg is None:
        return None
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as key:
            value, _ = winreg.QueryValueEx(key, name)
            return value or None
    except OSError:
        return None


def _jwt_exp(token: str) -> int | None:
    """Best-effort decode of a JWT's `exp` (epoch seconds). None if not a decodable JWT."""
    try:
        payload = token.split(".")[1]
        payload += "=" * (-len(payload) % 4)
        data = json.loads(base64.urlsafe_b64decode(payload.encode()))
        exp = data.get("exp")
        return int(exp) if exp is not None else None
    except Exception:  # noqa: BLE001 - opaque/non-JWT token
        return None


def _token_expired(token: str, skew_seconds: int = 60) -> bool:
    """True if the JWT is past (or within `skew` of) its expiry. Opaque tokens → not expired."""
    exp = _jwt_exp(token)
    return exp is not None and exp <= time.time() + skew_seconds


def _app_token() -> str:
    """APP_API_TOKEN, re-read on every call so a refreshed User-scope value is picked up without
    a restart. An unexpired process value wins; otherwise the registry's; otherwise whichever exists."""
    proc = os.environ.get("APP_API_TOKEN", "").strip()
    reg = (_read_user_env_var("APP_API_TOKEN") or "").strip()
    for candidate in (proc, reg):
        if candidate and not _token_expired(candidate):
            return candidate
    return proc or reg


def _app_base() -> str:
    """Validated APP_BASE_URL without a trailing slash. HTTPS only, except on a loopback host,
    so the bearer token never travels in clear text."""
    if not APP_BASE_URL:
        raise ConfigError(
            "APP_BASE_URL is not set. Set it to the deployed API's root (e.g. https://<host>) in "
            "TpdTemplate.Agents/ConnectorAgent/.env, then restart the connector."
        )
    parsed = urlparse(APP_BASE_URL)
    loopback = parsed.hostname in ("localhost", "127.0.0.1", "::1")
    if not parsed.hostname or not (parsed.scheme == "https" or (parsed.scheme == "http" and loopback)):
        raise ConfigError("APP_BASE_URL must be an absolute https:// URL (http:// is allowed for localhost only).")
    if parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ConfigError("APP_BASE_URL must be a plain root URL: no credentials, query string or fragment.")
    return APP_BASE_URL.rstrip("/")


def _app_url(endpoint: str) -> str:
    """Resolve a relative API path under APP_BASE_URL. Anything that could address another host
    or climb out of the base path is refused, so the token cannot leave the configured API."""
    base = _app_base()
    path = endpoint.strip()
    decoded = unquote(path.split("?", 1)[0])
    if (
        "\\" in decoded or path.startswith("//") or urlparse(path).scheme or urlparse(path).netloc
        or any(ord(c) < 32 for c in decoded) or ".." in decoded.split("/") or "#" in path
    ):
        raise ValueError(
            "endpoint must be a relative path under APP_BASE_URL, e.g. '/api/v1/orders'. "
            "Absolute URLs, '..' segments, backslashes and fragments are refused."
        )
    url = httpx.URL(f"{base}/{path.lstrip('/')}")
    root = httpx.URL(base)
    if (url.scheme, url.host, url.port) != (root.scheme, root.host, root.port):
        raise ValueError("endpoint resolved outside APP_BASE_URL and was refused.")
    return str(url)


def _app_token_status() -> dict[str, Any]:
    """Non-secret status of the TpdTemplate API credential (never returns the token itself).
    Local check only: it reads the token's expiry, it does not prove the API accepts it."""
    status: dict[str, Any] = {"base_url": None, "present": False, "valid": False, "minutesLeft": None}
    try:
        status["base_url"] = _app_base()
    except ConfigError as e:
        return {**status, "present": bool(_app_token()), "guidance": str(e)}
    token = _app_token()
    if not token:
        return {**status, "guidance": "APP_API_TOKEN is not set. Supply a bearer token for this API through the "
                                      "environment or ConnectorAgent/.env."}
    status["present"] = True
    exp = _jwt_exp(token)
    if exp is None:
        return {**status, "valid": None, "guidance": "Token has no readable expiry (opaque, or no `exp` claim). "
                                                     "Only a real call can prove it: a 401 means it was rejected."}
    status["minutesLeft"] = int((exp - time.time()) / 60)
    if _token_expired(token):
        return {**status, "guidance": "APP_API_TOKEN has expired. Obtain a fresh token and update it, then re-check "
                                      "(a User-scope variable on Windows is re-read live; .env needs a restart)."}
    return {**status, "valid": True, "guidance": None}


def _app_authorization() -> str:
    token = _app_token()
    if not token or _token_expired(token):
        raise TokenError(_app_token_status().get("guidance") or "No valid APP_API_TOKEN available.")
    return f"Bearer {token}"


def _azdo_headers(json_patch: bool = False) -> dict[str, str]:
    return {
        "Authorization": _azdo_authorization(),
        "Content-Type": "application/json-patch+json" if json_patch else "application/json",
        "Accept": "application/json",
    }


# ============================================================ helpers
def _safe_int(value: Any) -> int | None:
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _build_patch_document(
    title: str | None = None, description: str | None = None, parent_id: int | None = None,
    assigned_to: str | None = None, priority: int | None = None, tags: str | None = None,
    acceptance_criteria: str | None = None, area_path: str | None = None,
    iteration_path: str | None = None, repro_steps: str | None = None,
    system_info: str | None = None, comment: str | None = None,
    state: str | None = None, reason: str | None = None,
) -> list[dict]:
    # `title` is optional so this same builder serves azdo_update_work_item, where every field
    # is a partial patch — omitted fields must be left untouched, not blanked.
    ops = []
    if title:
        ops.append({"op": "add", "path": "/fields/System.Title", "value": title})
    if state:
        # System.State is process-defined (Agile: New/Active/Resolved/Closed; Scrum: New/Approved/
        # Committed/Done) AND transition-validated by ADO against the item's current state. An
        # illegal hop is rejected with HTTP 400, surfaced to the caller as `Error 400: ...` — so
        # read the item's current `state` before setting it rather than guessing the workflow.
        ops.append({"op": "add", "path": "/fields/System.State", "value": state})
    if reason:
        # Some transitions want a matching System.Reason (e.g. a Bug → Resolved takes
        # "Fixed"/"Deferred"/"Duplicate"). ADO rejects a Reason that is not legal for the State.
        ops.append({"op": "add", "path": "/fields/System.Reason", "value": reason})
    if description:
        ops.append({"op": "add", "path": "/fields/System.Description", "value": description})
    if assigned_to:
        ops.append({"op": "add", "path": "/fields/System.AssignedTo", "value": assigned_to})
    if priority:
        ops.append({"op": "add", "path": "/fields/Microsoft.VSTS.Common.Priority", "value": priority})
    if tags:
        ops.append({"op": "add", "path": "/fields/System.Tags", "value": tags})
    if acceptance_criteria:
        ops.append({"op": "add", "path": "/fields/Microsoft.VSTS.Common.AcceptanceCriteria", "value": acceptance_criteria})
    if repro_steps:
        ops.append({"op": "add", "path": "/fields/Microsoft.VSTS.TCM.ReproSteps", "value": repro_steps})
    if system_info:
        ops.append({"op": "add", "path": "/fields/Microsoft.VSTS.TCM.SystemInfo", "value": system_info})
    if area_path:
        ops.append({"op": "add", "path": "/fields/System.AreaPath", "value": area_path})
    if iteration_path:
        ops.append({"op": "add", "path": "/fields/System.IterationPath", "value": iteration_path})
    if comment:
        # System.History is the Discussion thread — appended, never replacing prior comments.
        ops.append({"op": "add", "path": "/fields/System.History", "value": comment})
    if parent_id:
        ops.append({
            "op": "add", "path": "/relations/-",
            "value": {
                "rel": "System.LinkTypes.Hierarchy-Reverse",
                "url": f"https://dev.azure.com/{AZDO_ORG}/_apis/wit/workItems/{parent_id}",
                "attributes": {"name": "Parent"},
            },
        })
    return ops


def _format_relations(item: dict) -> list[dict]:
    """Flatten a work item's `relations` array into the three things agents actually route on:
    attachments (`rel == "AttachedFile"`), non-hierarchical links (`rel` starting
    `System.LinkTypes.Related` — where a Defect filed during development shows up), and
    Test Case links (`rel` starting `Microsoft.VSTS.Common.TestedBy`)."""
    out = []
    for rel in item.get("relations", []) or []:
        url = rel.get("url", "")
        target_id = url.rstrip("/").split("/")[-1]
        entry = {
            "rel": rel.get("rel"),
            "target_id": _safe_int(target_id) if target_id.isdigit() else target_id,
            "name": (rel.get("attributes") or {}).get("name"),
        }
        if rel.get("rel") == "AttachedFile":
            # Raw materials a PO/spec-gathering member attached to the work item (e.g. a
            # Feature) — pass this straight to azdo_download_attachment's `url` to fetch it.
            entry["url"] = url
        out.append(entry)
    return out


def _format_work_item(item: dict) -> dict:
    fields = item.get("fields", {})
    assigned = fields.get("System.AssignedTo")
    return {
        "id": item.get("id"),
        "type": fields.get("System.WorkItemType"),
        "title": fields.get("System.Title"),
        "state": fields.get("System.State"),
        "assigned_to": assigned.get("displayName") if isinstance(assigned, dict) else assigned,
        "priority": fields.get("Microsoft.VSTS.Common.Priority"),
        "tags": fields.get("System.Tags"),
        "area_path": fields.get("System.AreaPath"),
        "iteration_path": fields.get("System.IterationPath"),
        "description": _strip_html(fields.get("System.Description") or "") or None,
        "acceptance_criteria": _strip_html(fields.get("Microsoft.VSTS.Common.AcceptanceCriteria") or "") or None,
        "repro_steps": _strip_html(fields.get("Microsoft.VSTS.TCM.ReproSteps") or "") or None,
        "system_info": _strip_html(fields.get("Microsoft.VSTS.TCM.SystemInfo") or "") or None,
        "relations": _format_relations(item),
        "url": item.get("_links", {}).get("html", {}).get("href",
               f"https://dev.azure.com/{AZDO_ORG}/{AZDO_PROJECT}/_workitems/edit/{item.get('id')}"),
    }


def _format_comments(payload: dict) -> list[dict]:
    out = []
    for c in payload.get("comments", []) or []:
        author = c.get("createdBy") or {}
        out.append({
            "id": c.get("id"),
            "text": _strip_html(c.get("text") or ""),
            "author": author.get("displayName"),
            "created_date": c.get("createdDate"),
            "modified_date": c.get("modifiedDate"),
        })
    return out


def _ok(payload: Any) -> CallToolResult:
    return CallToolResult(content=[TextContent(type="text", text=json.dumps(payload, indent=2))])


def _err(message: str) -> CallToolResult:
    return CallToolResult(content=[TextContent(type="text", text=message)], isError=True)


def _json_or_text(resp: httpx.Response) -> Any:
    try:
        return resp.json()
    except (json.JSONDecodeError, ValueError):
        return resp.text


# ============================================================ Azure DevOps test-plan helpers
import html  # noqa: E402
import re  # noqa: E402
import xml.etree.ElementTree as ET  # noqa: E402


def _fields_to_dict(work_item: dict) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for entry in work_item.get("workItemFields", []) or []:
        if isinstance(entry, dict):
            out.update(entry)
    return out


def _strip_html(text: str) -> str:
    if not text:
        return ""
    text = re.sub(r"<\s*br\s*/?\s*>", " ", text, flags=re.IGNORECASE)
    text = re.sub(r"<[^>]+>", "", text)
    return html.unescape(text).strip()


def _parse_test_steps(steps_xml: str) -> list[dict[str, Any]]:
    if not steps_xml:
        return []
    try:
        root = ET.fromstring(steps_xml)
    except ET.ParseError:
        return []
    steps: list[dict[str, Any]] = []
    for i, step in enumerate(root.findall(".//step"), 1):
        parts = step.findall("parameterizedString")
        action = _strip_html(parts[0].text or "") if len(parts) >= 1 else ""
        expected = _strip_html(parts[1].text or "") if len(parts) >= 2 else ""
        steps.append({"step": i, "action": action, "expected": expected})
    return steps


def _normalize_test_case(case: dict, include_steps: bool) -> dict:
    work_item = case.get("workItem", {}) or {}
    fields = _fields_to_dict(work_item)
    out: dict[str, Any] = {
        "id": _safe_int(work_item.get("id")),
        "name": work_item.get("name") or fields.get("System.Title"),
        "priority": fields.get("Microsoft.VSTS.Common.Priority"),
        "automationStatus": fields.get("Microsoft.VSTS.TCM.AutomationStatus"),
    }
    if include_steps:
        out["steps"] = _parse_test_steps(fields.get("Microsoft.VSTS.TCM.Steps", ""))
    return out


# ============================================================ tool list
@server.list_tools()
async def handle_list_tools():
    tools = [
        Tool(
            name="azdo_get_work_item",
            description="Get an Azure DevOps work item by id (with relations).",
            inputSchema={
                "type": "object",
                "properties": {"work_item_id": {"type": "integer"}},
                "required": ["work_item_id"],
            },
        ),
        Tool(
            name="azdo_list_child_work_items",
            description="List child work items (recursive hierarchy) under a parent work item id.",
            inputSchema={
                "type": "object",
                "properties": {"parent_id": {"type": "integer"}},
                "required": ["parent_id"],
            },
        ),
        Tool(
            name="azdo_create_backlog_item",
            description="Create a work item (e.g. Product Backlog Item, Task, Bug, User Story) in the configured project.",
            inputSchema={
                "type": "object",
                "properties": {
                    "work_item_type": {"type": "string"},
                    "title": {"type": "string"},
                    "description": {"type": "string"},
                    "repro_steps": {"type": "string", "description": "Repro steps (for Bug work items)."},
                    "parent_id": {"type": "integer"},
                    "assigned_to": {"type": "string"},
                    "priority": {"type": "integer", "enum": [1, 2, 3, 4]},
                    "tags": {"type": "string"},
                    "acceptance_criteria": {"type": "string"},
                    "area_path": {"type": "string"},
                    "iteration_path": {"type": "string"},
                },
                "required": ["work_item_type", "title"],
            },
        ),
        Tool(
            name="azdo_get_test_cases",
            description="Get Azure DevOps test cases in a Test Plan suite (planId + suiteId), with id, title, steps and expected results.",
            inputSchema={
                "type": "object",
                "properties": {
                    "planId": {"type": "integer"},
                    "suiteId": {"type": "integer"},
                    "includeSteps": {"type": "boolean", "default": True},
                },
                "required": ["planId", "suiteId"],
            },
        ),
        Tool(
            name="app_api_get",
            description=(
                "GET any endpoint of the deployed TpdTemplate API at APP_BASE_URL, e.g. '/api/v1/orders', "
                "'/api/v1/products/12', with optional query params. This is the workhorse for reproducing "
                "a ticket against real data. Read-only by construction: GET only, relative paths only. "
                "Returns status_code and the body; a 401/403/404/422 is data, not a tool failure."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "endpoint": {"type": "string", "description": "Relative path, e.g. '/api/v1/orders'. Absolute URLs are refused."},
                    "params": {"type": "object", "description": "Optional query parameters."},
                },
                "required": ["endpoint"],
            },
        ),
        Tool(
            name="teams_post_message",
            description=(
                "Post a message to a Microsoft Teams channel via the configured webhook "
                "(TEAMS_WEBHOOK_URL in .env). text/title are wrapped into an Adaptive Card automatically. "
                "Use `body` to override the outer JSON envelope for a webhook with a different trigger schema."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "text": {"type": "string", "description": "Message body."},
                    "title": {"type": "string", "description": "Optional bold heading shown above the message body."},
                    "body": {"type": "object", "description": "Optional raw extra fields merged into the JSON POST body."},
                },
                "required": ["text"],
            },
        ),
        Tool(
            name="azdo_update_work_item",
            description=(
                "Update fields on an existing Azure DevOps work item. Only the fields you pass "
                "are changed; omitted fields are left as-is. For Bugs, prefer repro_steps/"
                "system_info over description (see azdo_create_backlog_item). "
                "`comment` posts to the item's Discussion thread (System.History) instead of "
                "replacing any field — use it for questions/notes that should stay visible to "
                "whoever owns the item, without touching the item's actual content. "
                "`state` (+ optional `reason`) moves the item through the board's workflow; "
                "ADO transition-validates it, so read the item's current state with "
                "azdo_get_work_item before setting it. "
                + _RICH_TEXT_NOTE
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "work_item_id": {"type": "integer"},
                    "title": {"type": "string"},
                    "state": {
                        "type": "string",
                        "description": "Move the item to this workflow state (System.State), e.g. 'Active', "
                                       "'Resolved', 'Closed', 'Committed', 'Done'. Legal values come from the "
                                       "project's process template, and the legal transitions also depend on the "
                                       "item's CURRENT state — read it with azdo_get_work_item first. An illegal "
                                       "transition returns `Error 400: ...`, never a silent no-op.",
                    },
                    "reason": {
                        "type": "string",
                        "description": "System.Reason accompanying a `state` change (e.g. 'Fixed', 'Deferred', "
                                       "'Duplicate', 'As Designed' when resolving a Bug). Must be legal for the "
                                       "target state; omit it to let ADO apply that state's default reason.",
                    },
                    "description": {"type": "string", "description": _RICH_TEXT_FIELD_HINT},
                    "repro_steps": {
                        "type": "string",
                        "description": "Bug repro steps (Microsoft.VSTS.TCM.ReproSteps) — steps, actual result, expected result. "
                                       + _RICH_TEXT_FIELD_HINT,
                    },
                    "system_info": {
                        "type": "string",
                        "description": "Bug system info (Microsoft.VSTS.TCM.SystemInfo) — e.g. environment (DEV/STAGING/PROD). "
                                       + _RICH_TEXT_FIELD_HINT,
                    },
                    "assigned_to": {"type": "string"},
                    "priority": {"type": "integer", "enum": [1, 2, 3, 4]},
                    "tags": {"type": "string"},
                    "acceptance_criteria": {"type": "string", "description": _RICH_TEXT_FIELD_HINT},
                    "area_path": {"type": "string"},
                    "iteration_path": {"type": "string"},
                    "comment": {
                        "type": "string",
                        "description": "Posts to the Discussion thread (System.History) — appended, never replaces prior "
                                       "comments. " + _RICH_TEXT_FIELD_HINT,
                    },
                },
                "required": ["work_item_id"],
            },
        ),
        Tool(
            name="azdo_get_work_item_comments",
            description=(
                "Get the Discussion thread (comments) on an Azure DevOps work item, oldest "
                "first — text, author, and created date for each. This is the read-side "
                "counterpart to azdo_update_work_item's `comment` field: use it to check "
                "whether a PO/requester has already replied to a question posted there "
                "(e.g. one of manage-specs-agent's 'Question from TpdTemplate Spec Agent:' comments) "
                "before treating the item's Description/AcceptanceCriteria fields alone as "
                "the full picture — a reply in Discussion can supersede or clarify what the "
                "fields still say."
            ),
            inputSchema={
                "type": "object",
                "properties": {"work_item_id": {"type": "integer"}},
                "required": ["work_item_id"],
            },
        ),
        Tool(
            name="azdo_download_attachment",
            description=(
                "Download a file attached to an Azure DevOps work item (e.g. a Feature's raw "
                "spec materials — documents/images a PO or spec-gathering member attached) to "
                "a local temp path. Pass the `url` from that work item's AttachedFile relation "
                "(see azdo_get_work_item's `relations`), or an `attachmentId` + `fileName` "
                "directly. Returns `localPath` — read it with the docx/xlsx/pptx skill (Office "
                "files) or the Read tool (images/PDF/text) matching its type; this tool only "
                "downloads, it doesn't parse file contents itself."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "Full attachment URL from a work item's AttachedFile relation."},
                    "attachmentId": {"type": "string", "description": "Attachment GUID, if you don't have the full url."},
                    "fileName": {"type": "string", "description": "Original filename — sets the downloaded file's name/extension; required when using attachmentId without url."},
                },
            },
        ),
        Tool(
            name="azdo_read_email_attachment",
            description=(
                "Parse an email file (.eml or .msg) attached to an Azure DevOps work item — "
                "returns subject/from/to/cc/date/body (plain text, HTML bodies are stripped to "
                "text) and best-effort extracts the email's own nested attachments to local "
                "paths. Pass the same `url` (from the work item's AttachedFile relation) or "
                "`attachmentId`+`fileName` as azdo_download_attachment to download-and-parse in "
                "one call, or `localPath` if you already downloaded it. Only .eml and .msg are "
                "supported — for any other attachment type (pdf/docx/images), use "
                "azdo_download_attachment plus the matching skill/Read tool instead."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "Full attachment URL from a work item's AttachedFile relation."},
                    "attachmentId": {"type": "string", "description": "Attachment GUID, if you don't have the full url."},
                    "fileName": {"type": "string", "description": "Original filename — needed to tell .eml from .msg; required when using attachmentId without url."},
                    "localPath": {"type": "string", "description": "Path to an already-downloaded .eml/.msg file (e.g. from a prior azdo_download_attachment call) — skips the download."},
                },
            },
        ),
        Tool(
            name="azdo_get_wiki_page",
            description=(
                "Get an Azure DevOps wiki page's content (markdown) and, optionally, its direct "
                "child pages. Primary use: a PO hands you a wiki page url copied from the "
                "browser (e.g. 'https://dev.azure.com/{org}/{project}/_wiki/wikis/{wiki}/"
                "{pageId}/{Page-Title}') — pass it as `url` and everything else (org, project, "
                "wiki identifier, page id) is parsed from it. Falls back to explicit "
                "`wiki_identifier` + `page_id` or `path` (+ optional `org`/`project` override) "
                "when you don't have a full url."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "Full wiki page URL from the browser address bar. If given, wiki_identifier/page_id/path/org/project are derived from it and may be omitted."},
                    "wiki_identifier": {"type": "string", "description": "Wiki id or name, e.g. 'MyProject.wiki'. Required if not deriving from url."},
                    "page_id": {"type": "integer", "description": "Numeric wiki page id (the segment right after the wiki identifier in a page url)."},
                    "path": {"type": "string", "description": "Wiki page path (alternative to page_id), e.g. '/TpdTemplate/Orders'."},
                    "org": {"type": "string", "description": "Azure DevOps org, if different from this connector's default or the url's org."},
                    "project": {"type": "string", "description": "Azure DevOps project, if different from this connector's default or the url's project."},
                    "include_children": {"type": "boolean", "default": False, "description": "Include the page's direct child pages (recursionLevel=OneLevel)."},
                },
            },
        ),
        Tool(
            name="azdo_list_pipelines",
            description=(
                "List the Azure Pipelines definitions in the project (id, name, folder, queue status). Use it "
                "to resolve a pipeline name to an id before reading or queuing runs: a pipeline's Azure "
                "DevOps name is chosen when it is created and need not match its YAML filename."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "name_filter": {"type": "string", "description": "Case-insensitive substring on the pipeline name, e.g. 'tpdtemplate'."},
                },
            },
        ),
        Tool(
            name="azdo_get_pipeline_runs",
            description=(
                "List recent runs of one pipeline, newest first — id, run name, status, result, branch, "
                "commit, timings, reason, who queued it. Identify the pipeline by `pipeline_id` or "
                "`pipeline_name`. IMPORTANT: a PR validation run is recorded against the merge ref "
                "'refs/pull/<pr id>/merge', NOT the PR's source branch — pass `pull_request_id` to find "
                "it, and `branch` only for a real branch like 'main'."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "pipeline_id": {"type": "integer", "description": "Pipeline/definition id (preferred)."},
                    "pipeline_name": {"type": "string", "description": "Case-insensitive substring of the ADO pipeline name (e.g. 'tpdtemplate-api-pullrequest'); must match exactly one."},
                    "pull_request_id": {"type": "integer", "description": "PR id — resolved to 'refs/pull/<id>/merge', which is where PR validation runs actually live."},
                    "branch": {"type": "string", "description": "Real branch to filter on, e.g. 'main' or 'refs/heads/feature/x'. Omit for any branch."},
                    "top": {"type": "integer", "default": 5, "description": "How many runs to return (1-50)."},
                    "status_filter": {"type": "string", "description": "Optional ADO statusFilter, e.g. 'inProgress', 'completed', 'notStarted'."},
                },
            },
        ),
        Tool(
            name="azdo_get_pipeline_run",
            description=(
                "Get one run's verdict and its stage/job breakdown from the timeline: per-record state "
                "and result, the log id of every failed record, and the errors/warnings ADO already "
                "extracted. A run whose status is not 'completed' is reported as in progress — never "
                "read a missing failure as a pass."
            ),
            inputSchema={
                "type": "object",
                "properties": {"run_id": {"type": "integer", "description": "Run id (same as the build id)."}},
                "required": ["run_id"],
            },
        ),
        Tool(
            name="azdo_get_run_logs",
            description=(
                "Read a run's logs. With `log_id` (from azdo_get_pipeline_run) it returns that log's "
                "tail; without one it returns the tail of every failed record's log — the usual "
                "red-build triage path. Output is trimmed to `tail_lines` (default 120) because a full "
                "pipeline log does not fit in a conversation."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "run_id": {"type": "integer"},
                    "log_id": {"type": "integer", "description": "Log id of a specific record; omit to get every failed record's log."},
                    "tail_lines": {"type": "integer", "default": 120, "description": "Lines from the end of each log (20-1000)."},
                },
                "required": ["run_id"],
            },
        ),
        Tool(
            name="azdo_queue_pipeline_run",
            description=(
                "QUEUE a pipeline run — the only write in the pipelines set. `branch` is REQUIRED: this "
                "tool never queues an implicit default branch. Confirm with the human before calling "
                "it, and never queue a deploy pipeline off an unmerged branch without being told to. "
                "Returns the new run id; follow it with azdo_get_pipeline_run."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "pipeline_id": {"type": "integer"},
                    "pipeline_name": {"type": "string", "description": "Alternative to pipeline_id; must match exactly one pipeline."},
                    "branch": {"type": "string", "description": "REQUIRED. 'main' or a full 'refs/heads/...' ref."},
                    "template_parameters": {"type": "object", "description": "Optional templateParameters for the YAML template."},
                    "variables": {"type": "object", "description": "Optional pipeline variables as {name: value}."},
                    "stages_to_skip": {"type": "array", "items": {"type": "string"}, "description": "Optional stage names to skip."},
                },
                "required": ["branch"],
            },
        ),
        Tool(
            name="azdo_list_pull_requests",
            description=(
                "LIST pull requests on the TpdTemplate repo. Use it to find the PR for a branch. "
                "NOTE the default status filter is 'active' — a MERGED PR will not appear unless you "
                "pass status='completed' or 'all'. Returns id, title, status, source/target branch, "
                "merge status, draft flag and each reviewer's decoded vote."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "status": {"type": "string", "enum": ["active", "completed", "abandoned", "all"], "description": "Default 'active'. Use 'completed' or 'all' to see merged PRs."},
                    "source_branch": {"type": "string", "description": "Branch the PR is FROM, e.g. 'feature/x' or a full refs/heads/... ref."},
                    "target_branch": {"type": "string", "description": "Branch the PR is INTO, e.g. 'main'."},
                    "top": {"type": "integer", "description": "Max PRs to return (1-50, default 10)."},
                },
            },
        ),
        Tool(
            name="azdo_get_pull_request",
            description=(
                "READ one pull request by id: status, merge status, completion options, reviewer votes "
                "(decoded), linked work items, labels. **This is the tool that answers 'was it "
                "merged?'** — status='completed' plus a merge_commit is the only proof; 'active' means "
                "still open no matter how many approvals it carries. Set include_changes=true for the "
                "changed-file list (paths and change types, not file contents — review the diff with "
                "git, and use this to confirm the local diff matches the PR)."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "pull_request_id": {"type": "integer"},
                    "include_changes": {"type": "boolean", "description": "Also return the last iteration's changed-file list."},
                },
                "required": ["pull_request_id"],
            },
        ),
        Tool(
            name="azdo_get_pull_request_threads",
            description=(
                "READ the review comment threads on a pull request, each with its file, line and "
                "comments (ADO's own system chatter is filtered out). Read this BEFORE posting a "
                "review: a finding already raised here is a duplicate. Resolved/closed threads are "
                "hidden unless include_closed=true."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "pull_request_id": {"type": "integer"},
                    "include_closed": {"type": "boolean", "description": "Include closed/fixed/wontFix/byDesign threads."},
                },
                "required": ["pull_request_id"],
            },
        ),
        Tool(
            name="azdo_create_pull_request_thread",
            description=(
                "POST a comment thread on a pull request — a WRITE, visible to the whole team and not "
                "deletable through this server. Confirm with the human before calling it. Pass "
                "file_path (+ optional line) to anchor the comment to a line of the diff; omit both "
                "for a PR-level comment. It posts a COMMENT ONLY: it casts no vote, approves nothing "
                "and completes nothing — a PR approval is a human's to give."
            ),
            inputSchema={
                "type": "object",
                "properties": {
                    "pull_request_id": {"type": "integer"},
                    "content": {"type": "string", "description": "The comment text. Markdown renders in the ADO PR view."},
                    "file_path": {"type": "string", "description": "Repo-relative path to anchor to, e.g. 'src/TpdTemplate.Application/UseCases/X.cs'."},
                    "line": {"type": "integer", "description": "Line in the file's right (new) side. Requires file_path."},
                },
                "required": ["pull_request_id", "content"],
            },
        ),
        Tool(
            name="app_token_status",
            description=(
                "Verify the TpdTemplate API settings BEFORE calling app_api_get. Reports {base_url, present, "
                "valid, minutesLeft, guidance} — never the token itself. valid=false: ask the user to supply a "
                "fresh APP_API_TOKEN and re-check. valid=null: the token's expiry is unreadable, so only a real "
                "call can prove it. Check base_url too: it says which environment you are about to read."
            ),
            inputSchema={"type": "object", "properties": {}},
        ),
    ]
    return tools


# ============================================================ tool dispatch
@server.call_tool()
async def handle_call_tool(name: str, arguments: dict[str, Any] | None):
    arguments = arguments or {}
    try:
        if name.startswith("azdo_"):
            _require_azdo_config(name, arguments)
        if name == "azdo_get_work_item":
            return await _azdo_get_work_item(arguments)
        if name == "azdo_list_child_work_items":
            return await _azdo_list_child_work_items(arguments)
        if name == "azdo_create_backlog_item":
            return await _azdo_create_backlog_item(arguments)
        if name == "azdo_update_work_item":
            return await _azdo_update_work_item(arguments)
        if name == "azdo_get_work_item_comments":
            return await _azdo_get_work_item_comments(arguments)
        if name == "azdo_get_test_cases":
            return await _azdo_get_test_cases(arguments)
        if name == "azdo_download_attachment":
            return await _azdo_download_attachment(arguments)
        if name == "azdo_read_email_attachment":
            return await _azdo_read_email_attachment(arguments)
        if name == "azdo_get_wiki_page":
            return await _azdo_get_wiki_page(arguments)
        if name == "app_api_get":
            return await _app_api_get(arguments)
        if name == "teams_post_message":
            return await _teams_post_message(arguments)
        if name == "azdo_list_pipelines":
            return await _azdo_list_pipelines(arguments)
        if name == "azdo_get_pipeline_runs":
            return await _azdo_get_pipeline_runs(arguments)
        if name == "azdo_get_pipeline_run":
            return await _azdo_get_pipeline_run(arguments)
        if name == "azdo_get_run_logs":
            return await _azdo_get_run_logs(arguments)
        if name == "azdo_queue_pipeline_run":
            return await _azdo_queue_pipeline_run(arguments)
        if name == "azdo_list_pull_requests":
            return await _azdo_list_pull_requests(arguments)
        if name == "azdo_get_pull_request":
            return await _azdo_get_pull_request(arguments)
        if name == "azdo_get_pull_request_threads":
            return await _azdo_get_pull_request_threads(arguments)
        if name == "azdo_create_pull_request_thread":
            return await _azdo_create_pull_request_thread(arguments)
        if name == "app_token_status":
            return _ok(_app_token_status())
        return _err(f"Unknown tool: {name}")
    except ConfigError as e:
        return _err(f"CONFIG_MISSING: {e}")
    except TokenError as e:
        return _err(f"TOKEN_INVALID: {e}")
    except httpx.HTTPStatusError as e:
        return _err(f"Error {e.response.status_code}: {e.response.text}")
    except Exception as e:  # noqa: BLE001
        return _err(f"Error: {e}")


# ---- the deployed TpdTemplate API (read-only)
async def _app_api_get(args: dict) -> CallToolResult:
    endpoint = args.get("endpoint")
    if not endpoint or not str(endpoint).strip():
        return _err("endpoint is required.")
    params = args.get("params")
    if params is not None and not isinstance(params, dict):
        return _err("params must be an object of query parameters.")
    url = _app_url(str(endpoint))
    headers = {
        "Accept": "application/json", "User-Agent": "MCP-Connector/1.0",
        "Authorization": _app_authorization(),
    }
    # follow_redirects stays False: a redirect is reported, never followed with the token attached.
    async with httpx.AsyncClient(timeout=API_TIMEOUT, follow_redirects=False) as client:
        resp = await client.get(url, headers=headers, params=params or None)
    return _ok({
        "method": "GET", "url": str(resp.url),
        "status_code": resp.status_code, "success": resp.is_success,
        "data": _json_or_text(resp),
    })


# ---- teams (Workflows webhook — expects an Adaptive Card payload, not plain text)
async def _teams_post_message(args: dict) -> CallToolResult:
    if not TEAMS_WEBHOOK_URL:
        return _err(
            "No Teams webhook configured. Set TEAMS_WEBHOOK_URL in "
            "TpdTemplate.Agents/ConnectorAgent/.env to the workflow's HTTP POST URL."
        )
    text = args.get("text")
    if not text:
        return _err("text is required.")
    card_body: list[dict[str, Any]] = []
    if args.get("title"):
        card_body.append({"type": "TextBlock", "text": args["title"], "weight": "Bolder", "size": "Medium", "wrap": True})
    card_body.append({"type": "TextBlock", "text": text, "wrap": True})
    payload: dict[str, Any] = {
        "$schema": "http://adaptivecards.io/schemas/adaptive-card.json",
        "type": "AdaptiveCard",
        "version": "1.4",
        "body": card_body,
    }
    extra = args.get("body")
    if isinstance(extra, dict):
        payload.update(extra)
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        resp = await client.post(TEAMS_WEBHOOK_URL, json=payload)
    # Never echo TEAMS_WEBHOOK_URL back — it's a bearer-style secret embedded in the URL.
    return _ok({"status_code": resp.status_code, "success": resp.is_success, "data": _json_or_text(resp)})


# ---- azure devops: work items
async def _azdo_get_work_item(args: dict) -> CallToolResult:
    wid = args.get("work_item_id")
    url = f"{AZDO_BASE_URL}/wit/workitems/{wid}?$expand=relations&api-version={AZDO_API_VERSION}"
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        resp = await client.get(url, headers=_azdo_headers())
        resp.raise_for_status()
        return _ok(_format_work_item(resp.json()))


async def _azdo_list_child_work_items(args: dict) -> CallToolResult:
    parent_id = int(args["parent_id"])
    wiql = {"query": (
        "SELECT [System.Id] FROM WorkItemLinks "
        f"WHERE [Source].[System.Id] = {parent_id} "
        "AND [System.Links.LinkType] = 'System.LinkTypes.Hierarchy-Forward' MODE (Recursive)"
    )}
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        resp = await client.post(
            f"{AZDO_BASE_URL}/wit/wiql?api-version={AZDO_API_VERSION}", headers=_azdo_headers(), json=wiql,
        )
        resp.raise_for_status()
        relations = resp.json().get("workItemRelations", [])
        child_ids = [r["target"]["id"] for r in relations if r.get("target") and r["target"]["id"] != parent_id]
        if not child_ids:
            return _ok([])
        items = []
        for i in range(0, len(child_ids), 200):
            ids = ",".join(str(x) for x in child_ids[i:i + 200])
            # $expand=relations matters here: Flow B of manage-specs-agent scans each child's
            # own relations for Related Defects and TestedBy Test Cases. Without it the batch
            # endpoint returns fields only, and those links are invisible.
            d = await client.get(
                f"{AZDO_BASE_URL}/wit/workitems?ids={ids}&$expand=relations&api-version={AZDO_API_VERSION}",
                headers=_azdo_headers(),
            )
            d.raise_for_status()
            items.extend(d.json().get("value", []))
        return _ok([_format_work_item(it) for it in items])


async def _azdo_create_backlog_item(args: dict) -> CallToolResult:
    wit = args["work_item_type"]
    patch = _build_patch_document(
        title=args["title"], description=args.get("description"), parent_id=args.get("parent_id"),
        assigned_to=args.get("assigned_to"), priority=args.get("priority"), tags=args.get("tags"),
        acceptance_criteria=args.get("acceptance_criteria"), area_path=args.get("area_path"),
        iteration_path=args.get("iteration_path"), repro_steps=args.get("repro_steps"),
    )
    url = f"{AZDO_BASE_URL}/wit/workitems/${wit}?api-version={AZDO_API_VERSION}"
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        resp = await client.post(url, headers=_azdo_headers(json_patch=True), json=patch)
        resp.raise_for_status()
        return _ok(_format_work_item(resp.json()))


async def _azdo_update_work_item(args: dict) -> CallToolResult:
    work_item_id = int(args["work_item_id"])
    patch = _build_patch_document(
        title=args.get("title"), description=args.get("description"), assigned_to=args.get("assigned_to"),
        priority=args.get("priority"), tags=args.get("tags"), acceptance_criteria=args.get("acceptance_criteria"),
        area_path=args.get("area_path"), iteration_path=args.get("iteration_path"),
        repro_steps=args.get("repro_steps"), system_info=args.get("system_info"), comment=args.get("comment"),
        state=args.get("state"), reason=args.get("reason"),
    )
    if not patch:
        return _err("No fields provided to update.")
    url = f"{AZDO_BASE_URL}/wit/workitems/{work_item_id}?api-version={AZDO_API_VERSION}"
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        resp = await client.patch(url, headers=_azdo_headers(json_patch=True), json=patch)
        resp.raise_for_status()
        return _ok(_format_work_item(resp.json()))


async def _azdo_get_work_item_comments(args: dict) -> CallToolResult:
    wid = args.get("work_item_id")
    url = f"{AZDO_BASE_URL}/wit/workItems/{wid}/comments?api-version={AZDO_COMMENTS_API_VERSION}&order=asc"
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        resp = await client.get(url, headers=_azdo_headers())
        resp.raise_for_status()
        return _ok(_format_comments(resp.json()))


# ---- azure devops: attachments (raw spec materials on a Feature)
async def _fetch_azdo_attachment(args: dict) -> tuple[httpx.Response | None, str, CallToolResult | None]:
    """Shared download step for a work item attachment (e.g. raw spec materials a PO/
    spec-gathering member attached to a Feature). Read azdo_get_work_item -> find
    `relations` with rel=="AttachedFile" (each carries its own `url`) -> pass that `url`
    here, or an `attachmentId` (+ `fileName`). Returns (response, name, error) — error is
    set (response is None) only when neither url nor attachmentId was given; a non-2xx
    HTTP response is returned as-is for the caller to report."""
    url = args.get("url")
    if not url:
        attachment_id = args.get("attachmentId")
        if not attachment_id:
            return None, "", _err("Provide either `url` (from a work item's AttachedFile relation) or `attachmentId`.")
        url = f"https://dev.azure.com/{quote(AZDO_ORG)}/_apis/wit/attachments/{attachment_id}"
    host = (urlparse(url).hostname or "").lower()
    if urlparse(url).scheme != "https" or not (host == "dev.azure.com" or host.endswith(".visualstudio.com")):
        # This request carries the Azure DevOps credential, so it may only go to Azure DevOps.
        return None, "", _err("url must be an https Azure DevOps attachment URL (dev.azure.com or *.visualstudio.com).")
    params = {"api-version": AZDO_API_VERSION}
    if args.get("fileName"):
        params["fileName"] = args["fileName"]
    headers = {"Authorization": _azdo_authorization()}
    async with httpx.AsyncClient(timeout=API_TIMEOUT, follow_redirects=True) as client:
        resp = await client.get(url, headers=headers, params=params)
    name = _safe_file_name(args.get("fileName") or args.get("attachmentId"))
    return resp, name, None


def _safe_file_name(name: Any) -> str:
    """Reduce a remote-supplied file name to its last segment so it cannot escape the target folder."""
    last = re.split(r"[\\/:]", str(name or ""))[-1].strip()
    return last if last not in ("", ".", "..") else "attachment"


def _attachment_dir() -> Path:
    return Path(tempfile.gettempdir()) / "connector-azdo-attachments"


async def _azdo_download_attachment(args: dict) -> CallToolResult:
    resp, name, err = await _fetch_azdo_attachment(args)
    if err:
        return err
    if not resp.is_success:
        return _ok({"status_code": resp.status_code, "success": False, "data": _json_or_text(resp)})
    dest_dir = _attachment_dir()
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest_path = dest_dir / name
    dest_path.write_bytes(resp.content)
    return _ok({
        "status_code": resp.status_code, "success": True,
        "name": name, "localPath": str(dest_path),
        "note": "Read localPath with the docx/xlsx/pptx skill (Office files) or the Read tool (images/PDF/text) matching its type — this tool only downloads, it doesn't parse file contents.",
    })


def _html_to_text(html_content: str) -> str:
    """Best-effort HTML -> plain text for an email's HTML body (used when no plain-text
    part exists). Prefers BeautifulSoup (pulled in by extract-msg) for real DOM-aware
    stripping; falls back to a regex pass so .eml parsing still works if extract-msg (and
    its bs4 dependency) isn't installed."""
    try:
        from bs4 import BeautifulSoup  # noqa: PLC0415 - optional, lazy on purpose
        return BeautifulSoup(html_content, "html.parser").get_text(separator="\n").strip()
    except ImportError:
        text = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", "", html_content)
        text = re.sub(r"(?i)<br\s*/?>", "\n", text)
        text = re.sub(r"(?i)</p>", "\n", text)
        text = re.sub(r"(?s)<[^>]+>", "", text)
        return html.unescape(text).strip()


def _parse_eml(content: bytes, name: str, saved_path: Path) -> dict:
    """Parse a .eml (RFC 822/MIME) file using the stdlib `email` package only — no
    third-party dependency needed for this format."""
    msg = _EmailBytesParser(policy=_email_policy.default).parsebytes(content)
    body = ""
    body_part = msg.get_body(preferencelist=("plain", "html"))
    if body_part is not None:
        body = body_part.get_content()
        if body_part.get_content_type() == "text/html":
            body = _html_to_text(body)
    attachments = []
    attach_dir = _attachment_dir() / f"{saved_path.stem}-parts"
    for part in msg.iter_attachments():
        fname = _safe_file_name(part.get_filename())
        try:
            attach_dir.mkdir(parents=True, exist_ok=True)
            dest = attach_dir / fname
            dest.write_bytes(part.get_payload(decode=True) or b"")
            attachments.append({"name": fname, "localPath": str(dest)})
        except Exception:  # noqa: BLE001 - best-effort extraction, one bad part shouldn't fail the whole email
            attachments.append({"name": fname, "localPath": None, "note": "could not extract"})
    return {
        "success": True, "type": "eml", "name": name, "localPath": str(saved_path),
        "subject": msg.get("Subject"), "from": msg.get("From"), "to": msg.get("To"),
        "cc": msg.get("Cc"), "date": msg.get("Date"), "body": body,
        "attachments": attachments,
    }


def _parse_msg(path: Path, name: str) -> CallToolResult:
    """Parse a .msg (Outlook binary/OLE) file via the third-party `extract-msg` package —
    there's no way to read this proprietary format with the stdlib alone."""
    try:
        import extract_msg  # noqa: PLC0415 - optional heavy dependency, imported on demand
    except ImportError:
        return _err(
            "The 'extract-msg' package is required to parse .msg attachments but isn't "
            "installed in the connector's environment. Install it with: "
            "TpdTemplate.Agents/ConnectorAgent/.venv/Scripts/pip install extract-msg"
        )
    m = extract_msg.openMsg(str(path))
    try:
        body = m.body
        if not body and m.htmlBody:
            html_body = m.htmlBody
            if isinstance(html_body, bytes):
                html_body = html_body.decode("utf-8", "ignore")
            body = _html_to_text(html_body)
        attach_dir = _attachment_dir() / f"{path.stem}-parts"
        attachments = []
        for a in m.attachments:
            fname = a.getFilename()
            try:
                attach_dir.mkdir(parents=True, exist_ok=True)
                a.save(customPath=str(attach_dir), extractEmbedded=True)
                dest = attach_dir / fname
                attachments.append({"name": fname, "localPath": str(dest) if dest.exists() else None})
            except Exception:  # noqa: BLE001 - best-effort extraction, one bad attachment shouldn't fail the whole email
                attachments.append({"name": fname, "localPath": None, "note": "could not extract"})
        return _ok({
            "success": True, "type": "msg", "name": name, "localPath": str(path),
            "subject": m.subject, "from": m.sender, "to": m.to, "cc": m.cc,
            "date": str(m.date) if m.date else None, "body": body or "",
            "attachments": attachments,
        })
    finally:
        m.close()


async def _azdo_read_email_attachment(args: dict) -> CallToolResult:
    local_path = args.get("localPath")
    if local_path:
        path = Path(local_path)
        if not path.is_file():
            return _err(f"localPath does not exist: {local_path}")
        name = path.name
        content = path.read_bytes()
    else:
        resp, name, err = await _fetch_azdo_attachment(args)
        if err:
            return err
        if not resp.is_success:
            return _ok({"status_code": resp.status_code, "success": False, "data": _json_or_text(resp)})
        content = resp.content
        dest_dir = _attachment_dir()
        dest_dir.mkdir(parents=True, exist_ok=True)
        path = dest_dir / name
        path.write_bytes(content)

    ext = path.suffix.lower()
    if ext == ".eml":
        return _ok(_parse_eml(content, name, path))
    if ext == ".msg":
        return _parse_msg(path, name)
    return _err(
        f"Unsupported email attachment type '{ext or '(none)'}' on '{name}' — only .eml and "
        ".msg are supported. For other attachment types (pdf/docx/images), use "
        "azdo_download_attachment plus the matching skill/Read tool instead."
    )


# ---- azure devops: wiki
def _parse_azdo_wiki_url(url: str) -> dict[str, Any]:
    """Parse a browser-copied Azure DevOps wiki page URL into its API pieces. Handles both
    url shapes: '.../{org}/{project}/_wiki/wikis/{wikiIdentifier}/{pageId}/{Page-Title}' and
    '.../{org}/{project}/_wiki/wikis/{wikiIdentifier}?pagePath=%2FSome%2FPath'."""
    parsed = urlparse(url)
    parts = [unquote(p) for p in parsed.path.split("/") if p]
    if "wikis" not in parts:
        raise ValueError(
            "Not a recognizable Azure DevOps wiki page URL — expected '.../_wiki/wikis/{wiki}/...' in the path."
        )
    wiki_idx = parts.index("wikis")
    if wiki_idx < 2 or wiki_idx + 1 >= len(parts):
        raise ValueError("URL is missing the org/project segments before 'wikis/', or the wiki identifier after it.")
    org, project = parts[0], parts[1]
    wiki_identifier = parts[wiki_idx + 1]
    remainder = parts[wiki_idx + 2:]
    page_id = int(remainder[0]) if remainder and remainder[0].isdigit() else None
    path = parse_qs(parsed.query).get("pagePath", [None])[0]
    return {"org": org, "project": project, "wiki_identifier": wiki_identifier, "page_id": page_id, "path": path}


async def _azdo_get_wiki_page(args: dict) -> CallToolResult:
    """Get a wiki page's content (and optionally its direct child pages). Primary entry
    point is `url` (a PO-provided browser link) — org/project/wiki id/page id are parsed
    from it; explicit `wiki_identifier` + `page_id`/`path` win over anything parsed from
    `url` when both are given."""
    url = args.get("url")
    org, project = AZDO_ORG, AZDO_PROJECT
    wiki_identifier = args.get("wiki_identifier")
    page_id = _safe_int(args.get("page_id"))
    path = args.get("path")
    if url:
        try:
            parsed = _parse_azdo_wiki_url(url)
        except ValueError as e:
            return _err(str(e))
        org, project = parsed["org"], parsed["project"]
        wiki_identifier = wiki_identifier or parsed["wiki_identifier"]
        page_id = page_id if page_id is not None else parsed["page_id"]
        path = path or parsed["path"]
    org = args.get("org") or org
    project = args.get("project") or project
    if not wiki_identifier:
        return _err("Provide either `url` (a full wiki page link) or `wiki_identifier` (+ page_id or path).")
    if page_id is None and not path:
        return _err("Could not determine which page to fetch — provide `page_id` or `path` (or a `url` containing one).")

    base = f"https://dev.azure.com/{org}/{project}/_apis"
    params: dict[str, Any] = {"api-version": AZDO_API_VERSION, "includeContent": "true"}
    if bool(args.get("include_children", False)):
        params["recursionLevel"] = "OneLevel"
    if page_id is not None:
        endpoint = f"{base}/wiki/wikis/{wiki_identifier}/pages/{page_id}"
    else:
        endpoint = f"{base}/wiki/wikis/{wiki_identifier}/pages"
        params["path"] = path

    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        resp = await client.get(endpoint, headers=_azdo_headers(), params=params)
        resp.raise_for_status()
        return _ok(resp.json())


# ---- azure devops: test plans
async def _fetch_all_test_cases(client: httpx.AsyncClient, plan_id: int, suite_id: int, include_steps: bool) -> list[dict]:
    wit_fields = "System.Title,Microsoft.VSTS.Common.Priority,Microsoft.VSTS.TCM.AutomationStatus"
    if include_steps:
        wit_fields += ",Microsoft.VSTS.TCM.Steps"
    url = f"{AZDO_BASE_URL}/testplan/Plans/{plan_id}/Suites/{suite_id}/TestCase"
    all_cases: list[dict] = []
    continuation: str | None = None
    while True:
        params: dict[str, Any] = {"api-version": AZDO_TESTPLAN_API_VERSION, "witFields": wit_fields}
        if continuation:
            params["continuationToken"] = continuation
        resp = await client.get(url, headers=_azdo_headers(), params=params)
        resp.raise_for_status()
        all_cases.extend(resp.json().get("value", []))
        continuation = resp.headers.get("x-ms-continuationtoken")
        if not continuation:
            break
    return all_cases


async def _azdo_get_test_cases(args: dict) -> CallToolResult:
    plan_id = _safe_int(args.get("planId"))
    suite_id = _safe_int(args.get("suiteId"))
    if plan_id is None or suite_id is None:
        return _err("planId and suiteId are required integers.")
    include_steps = bool(args.get("includeSteps", True))
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        raw = await _fetch_all_test_cases(client, plan_id, suite_id, include_steps)
    cases = [_normalize_test_case(c, include_steps) for c in raw]
    return _ok({
        "organization": AZDO_ORG, "project": AZDO_PROJECT,
        "planId": plan_id, "suiteId": suite_id, "total": len(cases), "testCases": cases,
    })


# ---- azure devops: pipelines (build / test / deploy)
# devops-pipeline-agent's tool set. Reads (list/status/logs) are unrestricted; the single
# write - _azdo_queue_pipeline_run - always demands an explicit branch, so a "deploy it"
# can never resolve to main by omission.
def _format_pipeline_run(build: dict) -> dict:
    definition = build.get("definition") or {}
    return {
        "run_id": build.get("id"),
        "run_name": build.get("buildNumber"),
        "pipeline_id": definition.get("id"),
        "pipeline_name": definition.get("name"),
        "status": build.get("status"),
        "result": build.get("result"),
        "branch": build.get("sourceBranch"),
        "commit": build.get("sourceVersion"),
        "reason": build.get("reason"),
        "queued_at": build.get("queueTime"),
        "started_at": build.get("startTime"),
        "finished_at": build.get("finishTime"),
        "requested_for": (build.get("requestedFor") or {}).get("displayName"),
        "web_url": ((build.get("_links") or {}).get("web") or {}).get("href"),
    }


def _normalize_ref(branch: str) -> str:
    branch = branch.strip()
    return branch if branch.startswith("refs/") else f"refs/heads/{branch}"


def _short_ref(ref: Any) -> str | None:
    """'refs/heads/feature/x' -> 'feature/x'. Left alone if it is not a heads ref."""
    if not isinstance(ref, str) or not ref:
        return None
    return ref[len("refs/heads/"):] if ref.startswith("refs/heads/") else ref


# Azure DevOps encodes a reviewer's decision as an int. Decoding it here means no agent has to
# remember that -5 is "waiting for author" and 5 is "approved with suggestions" — a distinction a
# gate can turn on.
_PR_VOTE = {
    10: "approved",
    5: "approved with suggestions",
    0: "no vote",
    -5: "waiting for author",
    -10: "rejected",
}

_PR_GATE_NOTE = (
    "status='completed' with a mergeCommit is the only evidence a PR was actually merged; "
    "'active' means open however many approvals it carries. reviewer votes are decoded, and "
    "'no vote' is not consent."
)


def _pr_web_url(pull_request_id: Any) -> str:
    return (
        f"https://dev.azure.com/{AZDO_ORG}/{quote(AZDO_PROJECT)}"
        f"/_git/{quote(str(AZDO_REPO))}/pullrequest/{pull_request_id}"
    )


def _format_pull_request(pr: dict, *, verbose: bool = False) -> dict:
    created_by = pr.get("createdBy") or {}
    reviewers = [
        {
            "name": r.get("displayName"),
            "vote": _PR_VOTE.get(_safe_int(r.get("vote")) or 0, str(r.get("vote"))),
            "required": bool(r.get("isRequired")),
            "container": bool(r.get("isContainer")),  # a group/team, not a person
        }
        for r in (pr.get("reviewers") or [])
    ]
    out: dict[str, Any] = {
        "pull_request_id": pr.get("pullRequestId"),
        "title": pr.get("title"),
        "status": pr.get("status"),
        "is_draft": bool(pr.get("isDraft")),
        "created_by": created_by.get("displayName"),
        "created_at": pr.get("creationDate"),
        "closed_at": pr.get("closedDate"),
        "source_branch": _short_ref(pr.get("sourceRefName")),
        "target_branch": _short_ref(pr.get("targetRefName")),
        "merge_status": pr.get("mergeStatus"),
        "merge_commit": (pr.get("lastMergeCommit") or {}).get("commitId"),
        "reviewers": reviewers,
        "web_url": _pr_web_url(pr.get("pullRequestId")),
    }
    if verbose:
        completion = pr.get("completionOptions") or {}
        out["description"] = _strip_html(pr.get("description") or "") or None
        out["merge_failure"] = pr.get("mergeFailureMessage")
        out["supports_iterations"] = pr.get("supportsIterations")
        out["completion_options"] = {
            "squash": completion.get("squashMerge"),
            "delete_source_branch": completion.get("deleteSourceBranch"),
            "merge_strategy": completion.get("mergeStrategy"),
        }
        out["work_item_refs"] = [w.get("id") for w in (pr.get("workItemRefs") or [])]
        out["labels"] = [l.get("name") for l in (pr.get("labels") or [])]
    return out


def _format_pr_thread(thread: dict) -> dict:
    ctx = thread.get("threadContext") or {}
    right = ctx.get("rightFileStart") or {}
    left = ctx.get("leftFileStart") or {}
    return {
        "thread_id": thread.get("id"),
        "status": thread.get("status"),
        "file": ctx.get("filePath"),
        "line": right.get("line") or left.get("line"),
        "published_at": thread.get("publishedDate"),
        "comments": [
            {
                "comment_id": c.get("id"),
                "author": (c.get("author") or {}).get("displayName"),
                "type": c.get("commentType"),
                "published_at": c.get("publishedDate"),
                "content": c.get("content"),
            }
            for c in (thread.get("comments") or [])
            # 'system' comments are ADO's own status chatter (vote changes, ref updates).
            if c.get("commentType") != "system" and not c.get("isDeleted")
        ],
    }


def _pr_url(pull_request_id: int, suffix: str = "") -> str:
    return (
        f"{AZDO_BASE_URL}/git/repositories/{quote(str(AZDO_REPO))}"
        f"/pullrequests/{pull_request_id}{suffix}"
    )


async def _azdo_fetch_definitions(client: httpx.AsyncClient) -> list[dict]:
    resp = await client.get(
        f"{AZDO_BASE_URL}/build/definitions",
        headers=_azdo_headers(),
        params={"api-version": AZDO_PIPELINES_API_VERSION},
    )
    resp.raise_for_status()
    return resp.json().get("value", [])


async def _azdo_resolve_pipeline(client: httpx.AsyncClient, args: dict) -> int:
    pipeline_id = _safe_int(args.get("pipeline_id"))
    if pipeline_id is not None:
        return pipeline_id
    name = (args.get("pipeline_name") or "").strip().lower()
    if not name:
        raise ValueError("pipeline_id or pipeline_name is required.")
    matches = [d for d in await _azdo_fetch_definitions(client) if name in (d.get("name") or "").lower()]
    if not matches:
        raise ValueError(
            f"No pipeline in {AZDO_PROJECT} matches '{name}'. Call azdo_list_pipelines for the names."
        )
    if len(matches) > 1:
        listed = ", ".join(f"{d.get('name')} (id {d.get('id')})" for d in matches[:10])
        raise ValueError(f"'{name}' matches {len(matches)} pipelines: {listed}. Pass pipeline_id instead.")
    return int(matches[0]["id"])


async def _azdo_fetch_timeline(client: httpx.AsyncClient, run_id: int) -> list[dict]:
    resp = await client.get(
        f"{AZDO_BASE_URL}/build/builds/{run_id}/timeline",
        headers=_azdo_headers(),
        params={"api-version": AZDO_PIPELINES_API_VERSION},
    )
    if resp.status_code == 404:
        return []
    resp.raise_for_status()
    payload = resp.json() or {}
    return payload.get("records", []) or []


def _format_timeline_record(record: dict) -> dict:
    return {
        "type": record.get("type"),
        "name": record.get("name"),
        "state": record.get("state"),
        "result": record.get("result"),
        "log_id": (record.get("log") or {}).get("id"),
        "started_at": record.get("startTime"),
        "finished_at": record.get("finishTime"),
    }


async def _azdo_list_pipelines(args: dict) -> CallToolResult:
    name_filter = (args.get("name_filter") or "").strip().lower()
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        definitions = await _azdo_fetch_definitions(client)
    pipelines = [
        {
            "pipeline_id": d.get("id"),
            "name": d.get("name"),
            "folder": d.get("path"),
            "queue_status": d.get("queueStatus"),
            "web_url": ((d.get("_links") or {}).get("web") or {}).get("href"),
        }
        for d in definitions
        if not name_filter or name_filter in (d.get("name") or "").lower()
    ]
    return _ok({
        "organization": AZDO_ORG, "project": AZDO_PROJECT,
        "total": len(pipelines), "pipelines": pipelines,
    })


async def _azdo_get_pipeline_runs(args: dict) -> CallToolResult:
    top = _safe_int(args.get("top")) or 5
    branch = (args.get("branch") or "").strip()
    # A PR validation run is recorded against the merge ref (refs/pull/<id>/merge), never against
    # the PR's source branch — filtering a PR pipeline by 'feature/x' finds nothing. Accept the PR
    # id directly so that footgun cannot be stepped on.
    pull_request_id = _safe_int(args.get("pull_request_id"))
    if pull_request_id is not None and not branch:
        branch = f"refs/pull/{pull_request_id}/merge"
    params: dict[str, Any] = {
        "api-version": AZDO_PIPELINES_API_VERSION,
        "$top": max(1, min(top, 50)),
        "queryOrder": "queueTimeDescending",
    }
    if branch:
        params["branchName"] = _normalize_ref(branch)
    status_filter = (args.get("status_filter") or "").strip()
    if status_filter:
        params["statusFilter"] = status_filter
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        pipeline_id = await _azdo_resolve_pipeline(client, args)
        params["definitions"] = pipeline_id
        resp = await client.get(f"{AZDO_BASE_URL}/build/builds", headers=_azdo_headers(), params=params)
        resp.raise_for_status()
        runs = [_format_pipeline_run(b) for b in resp.json().get("value", [])]
    return _ok({
        "project": AZDO_PROJECT,
        "pipeline_id": pipeline_id,
        "branch": params.get("branchName", "(any)"),
        "total": len(runs),
        "runs": runs,
        "note": "An empty runs list means no run exists for that pipeline/branch - not a failure.",
    })


async def _azdo_get_pipeline_run(args: dict) -> CallToolResult:
    run_id = _safe_int(args.get("run_id"))
    if run_id is None:
        return _err("run_id is required (integer).")
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        resp = await client.get(
            f"{AZDO_BASE_URL}/build/builds/{run_id}",
            headers=_azdo_headers(),
            params={"api-version": AZDO_PIPELINES_API_VERSION},
        )
        resp.raise_for_status()
        run = _format_pipeline_run(resp.json())
        records = await _azdo_fetch_timeline(client, run_id)
    stages = [_format_timeline_record(r) for r in records if r.get("type") in ("Stage", "Job")]
    failed = [
        _format_timeline_record(r)
        for r in records
        if r.get("result") in ("failed", "canceled") and r.get("type") in ("Stage", "Job", "Task")
    ]
    # Errors and warnings are separated on purpose: restore warnings and deprecated-task notices
    # would otherwise bury the lines that actually failed the build.
    all_issues = [
        {"record": r.get("name"), "type": i.get("type"), "message": i.get("message")}
        for r in records
        for i in (r.get("issues") or [])
    ]
    # The same error is usually recorded twice - once on the failing task, once on its job - so
    # dedupe by message to keep the real cause at the top of the list.
    def _dedupe(items: list[dict]) -> list[dict]:
        seen: set[str] = set()
        out: list[dict] = []
        for item in items:
            key = (item.get("message") or "").strip()
            # ADO records the same failure twice, once bare and once prefixed by the log's
            # "##[error]" marker, so normalize the prefix before comparing.
            if key.lower().startswith("error:"):
                key = key[len("error:"):].strip()
            if key in seen:
                continue
            seen.add(key)
            out.append(item)
        return out

    errors = _dedupe([i for i in all_issues if (i.get("type") or "").lower() == "error"])[:20]
    warnings = _dedupe([i for i in all_issues if (i.get("type") or "").lower() != "error"])[:10]
    verdict = (run.get("result") or "unknown") if run.get("status") == "completed" else "in progress"
    return _ok({
        "run": run,
        "verdict": verdict,
        "stages": stages,
        "failed_records": failed,
        "errors": errors,
        "warnings": warnings,
        "warnings_omitted": max(0, len(all_issues) - len(errors) - len(warnings)),
        "hint": "Read a failed record with azdo_get_run_logs {run_id, log_id}; omit log_id for all failures.",
    })


async def _azdo_get_run_logs(args: dict) -> CallToolResult:
    run_id = _safe_int(args.get("run_id"))
    if run_id is None:
        return _err("run_id is required (integer).")
    log_id = _safe_int(args.get("log_id"))
    tail_lines = max(20, min(_safe_int(args.get("tail_lines")) or 120, 1000))
    logs: list[dict[str, Any]] = []
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        if log_id is None:
            records = await _azdo_fetch_timeline(client, run_id)
            targets = [
                (r.get("name") or "(unnamed)", (r.get("log") or {}).get("id"))
                for r in records
                if r.get("result") == "failed" and (r.get("log") or {}).get("id")
            ]
            if not targets:
                return _ok({
                    "run_id": run_id, "logs": [],
                    "note": "No failed record carries a log - the run passed, or it is still running. "
                            "Check azdo_get_pipeline_run first.",
                })
        else:
            targets = [(f"log {log_id}", log_id)]
        for record_name, lid in targets[:5]:
            # Accept: text/plain matters. With the default JSON Accept header this endpoint returns
            # {"value": [<line>, ...]} on a single physical line, so splitlines() yields one giant
            # line and the tail is unreadable. Ask for plain text, and still handle JSON in case a
            # future api-version ignores the header.
            headers = {**_azdo_headers(), "Accept": "text/plain"}
            resp = await client.get(
                f"{AZDO_BASE_URL}/build/builds/{run_id}/logs/{lid}",
                headers=headers,
                params={"api-version": AZDO_PIPELINES_API_VERSION},
            )
            if resp.status_code != 200:
                logs.append({"record": record_name, "log_id": lid, "error": f"HTTP {resp.status_code}"})
                continue
            body = resp.text
            if body.lstrip().startswith("{"):
                try:
                    lines = [str(x) for x in (resp.json() or {}).get("value", [])]
                except (json.JSONDecodeError, ValueError):
                    lines = body.splitlines()
            else:
                lines = body.splitlines()
            logs.append({
                "record": record_name, "log_id": lid, "total_lines": len(lines),
                "truncated": len(lines) > tail_lines,
                "tail": "\n".join(lines[-tail_lines:]),
            })
    return _ok({"run_id": run_id, "tail_lines": tail_lines, "logs": logs})


async def _azdo_queue_pipeline_run(args: dict) -> CallToolResult:
    branch = (args.get("branch") or "").strip()
    if not branch:
        return _err(
            "branch is required - this tool never queues an implicit default branch. "
            "Pass 'main' or a full 'refs/heads/...' ref, and confirm it with the human first."
        )
    ref = _normalize_ref(branch)
    body: dict[str, Any] = {"resources": {"repositories": {"self": {"refName": ref}}}}
    template_parameters = args.get("template_parameters")
    if isinstance(template_parameters, dict) and template_parameters:
        body["templateParameters"] = template_parameters
    variables = args.get("variables")
    if isinstance(variables, dict) and variables:
        body["variables"] = {k: {"value": str(v)} for k, v in variables.items()}
    stages_to_skip = args.get("stages_to_skip")
    if isinstance(stages_to_skip, list) and stages_to_skip:
        body["stagesToSkip"] = [str(s) for s in stages_to_skip]
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        pipeline_id = await _azdo_resolve_pipeline(client, args)
        resp = await client.post(
            f"{AZDO_BASE_URL}/pipelines/{pipeline_id}/runs",
            headers=_azdo_headers(),
            params={"api-version": AZDO_PIPELINES_API_VERSION},
            json=body,
        )
        resp.raise_for_status()
        run = resp.json()
    return _ok({
        "queued": True,
        "pipeline_id": pipeline_id,
        "run_id": run.get("id"),
        "run_name": run.get("name"),
        "state": run.get("state"),
        "branch": ref,
        "web_url": ((run.get("_links") or {}).get("web") or {}).get("href"),
        "next": "Follow it with azdo_get_pipeline_run {run_id} until status is 'completed'.",
    })


# ---- azdo pull requests
async def _azdo_list_pull_requests(args: dict) -> CallToolResult:
    status = (args.get("status") or "active").strip().lower()
    if status not in {"active", "completed", "abandoned", "all"}:
        return _err("status must be one of: active, completed, abandoned, all.")
    top = max(1, min(_safe_int(args.get("top")) or 10, 50))
    params: dict[str, Any] = {
        "api-version": AZDO_API_VERSION,
        "$top": top,
        "searchCriteria.status": status,
    }
    source_branch = (args.get("source_branch") or "").strip()
    if source_branch:
        params["searchCriteria.sourceRefName"] = _normalize_ref(source_branch)
    target_branch = (args.get("target_branch") or "").strip()
    if target_branch:
        params["searchCriteria.targetRefName"] = _normalize_ref(target_branch)
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        resp = await client.get(
            f"{AZDO_BASE_URL}/git/repositories/{quote(str(AZDO_REPO))}/pullrequests",
            headers=_azdo_headers(),
            params=params,
        )
        resp.raise_for_status()
        prs = [_format_pull_request(p) for p in resp.json().get("value", [])]
    return _ok({
        "project": AZDO_PROJECT,
        "repository": AZDO_REPO,
        "status_filter": status,
        "source_branch": params.get("searchCriteria.sourceRefName", "(any)"),
        "total": len(prs),
        "pull_requests": prs,
        "note": (
            "An empty list means no PR matches these criteria - not a failure. Note the default "
            "status filter is 'active': a merged PR needs status='completed' or 'all' to appear. "
            + _PR_GATE_NOTE
        ),
    })


async def _azdo_get_pull_request(args: dict) -> CallToolResult:
    pull_request_id = _safe_int(args.get("pull_request_id"))
    if pull_request_id is None:
        return _err("pull_request_id is required (integer).")
    include_changes = bool(args.get("include_changes"))
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        resp = await client.get(
            _pr_url(pull_request_id),
            headers=_azdo_headers(),
            params={"api-version": AZDO_API_VERSION, "includeWorkItemRefs": "true"},
        )
        resp.raise_for_status()
        payload = _format_pull_request(resp.json(), verbose=True)
        if include_changes:
            # The last iteration's change list = the PR's current file set. File *contents* are not
            # fetched: review the diff with git, and use this to confirm the local diff matches.
            iters = await client.get(
                _pr_url(pull_request_id, "/iterations"),
                headers=_azdo_headers(),
                params={"api-version": AZDO_API_VERSION},
            )
            iters.raise_for_status()
            iterations = iters.json().get("value", [])
            if iterations:
                last = iterations[-1].get("id")
                ch = await client.get(
                    _pr_url(pull_request_id, f"/iterations/{last}/changes"),
                    headers=_azdo_headers(),
                    params={"api-version": AZDO_API_VERSION, "$top": 500},
                )
                ch.raise_for_status()
                entries = ch.json().get("changeEntries", [])
                payload["iteration_count"] = len(iterations)
                payload["changed_files"] = [
                    {
                        "path": (e.get("item") or {}).get("path"),
                        "change": e.get("changeType"),
                    }
                    for e in entries
                ]
                payload["changed_file_count"] = len(entries)
    payload["note"] = _PR_GATE_NOTE
    return _ok(payload)


async def _azdo_get_pull_request_threads(args: dict) -> CallToolResult:
    pull_request_id = _safe_int(args.get("pull_request_id"))
    if pull_request_id is None:
        return _err("pull_request_id is required (integer).")
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        resp = await client.get(
            _pr_url(pull_request_id, "/threads"),
            headers=_azdo_headers(),
            params={"api-version": AZDO_API_VERSION},
        )
        resp.raise_for_status()
        threads = [_format_pr_thread(t) for t in resp.json().get("value", [])]
    # A thread whose comments were all system chatter carries nothing a reviewer needs.
    threads = [t for t in threads if t["comments"]]
    if not bool(args.get("include_closed")):
        threads = [t for t in threads if (t.get("status") or "active") not in {"closed", "fixed", "wontFix", "byDesign"}]
    return _ok({
        "pull_request_id": pull_request_id,
        "total": len(threads),
        "threads": threads,
        "note": (
            "Read these before posting a review: a finding already raised here is a duplicate, and "
            "a thread the author answered may already be resolved. Closed/resolved threads are "
            "hidden unless include_closed=true."
        ),
    })


async def _azdo_create_pull_request_thread(args: dict) -> CallToolResult:
    pull_request_id = _safe_int(args.get("pull_request_id"))
    if pull_request_id is None:
        return _err("pull_request_id is required (integer).")
    content = (args.get("content") or "").strip()
    if not content:
        return _err("content is required - the comment text to post.")
    file_path = (args.get("file_path") or "").strip()
    line = _safe_int(args.get("line"))
    if line is not None and not file_path:
        return _err("line was given without file_path - an anchored comment needs both.")
    body: dict[str, Any] = {
        "comments": [{"parentCommentId": 0, "content": content, "commentType": "text"}],
        "status": "active",
    }
    if file_path:
        if not file_path.startswith("/"):
            file_path = "/" + file_path
        start = {"line": line or 1, "offset": 1}
        body["threadContext"] = {
            "filePath": file_path,
            "rightFileStart": start,
            "rightFileEnd": {"line": line or 1, "offset": 2},
        }
    async with httpx.AsyncClient(timeout=API_TIMEOUT) as client:
        resp = await client.post(
            _pr_url(pull_request_id, "/threads"),
            headers=_azdo_headers(),
            params={"api-version": AZDO_API_VERSION},
            json=body,
        )
        resp.raise_for_status()
        thread = resp.json()
    return _ok({
        "posted": True,
        "pull_request_id": pull_request_id,
        "thread_id": thread.get("id"),
        "file": file_path or None,
        "line": line,
        "web_url": _pr_web_url(pull_request_id),
        "note": (
            "This is visible to the whole team and cannot be deleted through this server. It posts "
            "a comment only - it casts no vote and approves nothing."
        ),
    })


async def main():
    async with stdio_server() as (read_stream, write_stream):
        await server.run(read_stream, write_stream, server.create_initialization_options())


if __name__ == "__main__":
    asyncio.run(main())
