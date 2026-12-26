#!/usr/bin/env python3
"""
One-shot LIVE verification of the `connector` MCP server: tool registry → Azure DevOps → TpdTemplate API.

Run it via `verify.ps1` (which creates the venv, installs deps, copies .env, then calls this), or
directly from the repo root once the venv exists and you've run `az login`:

    TpdTemplate.Agents\\ConnectorAgent\\.venv\\Scripts\\python TpdTemplate.Agents\\ConnectorAgent\\verify_connector.py

It exercises the real tool handlers (the same code Claude Code drives) and prints PASS, FAIL or SKIP
per check. The API checks are skipped, not passed, when APP_BASE_URL / APP_API_TOKEN are unset.
Exit code 0 = no check failed. It never prints a token.
"""
import asyncio
import json
import os
import sys

# This file lives next to connector_server.py — make it importable regardless of the cwd.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import connector_server as cs  # noqa: E402

COLORS = {"PASS": "\033[32m", "FAIL": "\033[31m", "SKIP": "\033[33m"}
DIM, RST = "\033[2m", "\033[0m"
results: list[tuple[str, str]] = []  # (name, outcome)

# Checked by name, not by count: a count fails every time a tool is added.
EXPECTED_TOOLS = {
    "azdo_get_work_item", "azdo_list_child_work_items", "azdo_get_work_item_comments",
    "azdo_create_backlog_item", "azdo_update_work_item",
    "azdo_download_attachment", "azdo_read_email_attachment",
    "azdo_get_test_cases", "azdo_get_wiki_page",
    "azdo_list_pipelines", "azdo_get_pipeline_runs", "azdo_get_pipeline_run",
    "azdo_get_run_logs", "azdo_queue_pipeline_run",
    "azdo_list_pull_requests", "azdo_get_pull_request",
    "azdo_get_pull_request_threads", "azdo_create_pull_request_thread",
    "app_api_get", "app_token_status", "teams_post_message",
}


def record(name: str, outcome: str, detail: str) -> None:
    results.append((name, outcome))
    print(f"  [{COLORS[outcome]}{outcome}{RST}] {name}{DIM} — {detail}{RST}")


async def call(tool: str, args: dict) -> tuple[bool, str]:
    """Return (is_error, raw_text) from the real handler."""
    result = await cs.handle_call_tool(tool, args)
    return bool(result.isError), result.content[0].text if result.content else ""


async def main() -> int:
    print("== TpdTemplate connector — live verification ==\n")

    # 1) Tool registry — the agents' toolset is present.
    names = {t.name for t in await cs.handle_list_tools()}
    missing = sorted(EXPECTED_TOOLS - names)
    record(f"Tool registry ({len(names)} tools)", "FAIL" if missing else "PASS",
           "MISSING: " + ", ".join(missing) if missing else "all expected tools present")

    # 2) Azure DevOps auth + project: listing pipelines needs both, and an empty list still passes.
    is_error, raw = await call("azdo_list_pipelines", {})
    if is_error:
        record("Azure DevOps", "FAIL", raw[:200])
    else:
        record("Azure DevOps", "PASS", f"project reachable, {json.loads(raw)['total']} pipeline(s)")

    # 3) TpdTemplate API — settings, then one authenticated read.
    _, raw = await call("app_token_status", {})
    status = json.loads(raw)
    if not cs.APP_BASE_URL or not status["present"]:
        record("TpdTemplate API", "SKIP", status["guidance"])
    elif status["valid"] is False:
        record("TpdTemplate API token", "FAIL", status["guidance"])
    else:
        is_error, raw = await call("app_api_get", {"endpoint": "/api/v1/products"})
        code = None if is_error else json.loads(raw)["status_code"]
        record("TpdTemplate API — GET /api/v1/products", "PASS" if code == 200 else "FAIL",
               f"HTTP {code}" if code else raw[:200])

    failed = [n for n, outcome in results if outcome == "FAIL"]
    skipped = [n for n, outcome in results if outcome == "SKIP"]
    print()
    if failed:
        print(f"{COLORS['FAIL']}{len(failed)} check(s) failed:{RST} " + "; ".join(failed))
        print(f"{DIM}  Check `az login`, ConnectorAgent/.env and APP_API_TOKEN — see SETUP.md.{RST}")
        return 1
    print(f"{COLORS['PASS']}No check failed.{RST}" + (f" Not verified: {'; '.join(skipped)}." if skipped else ""))
    print(f"{DIM}  Next: launch `claude` from the repo root, then /mcp.{RST}")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
