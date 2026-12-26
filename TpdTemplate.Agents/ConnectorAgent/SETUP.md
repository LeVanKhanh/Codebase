# ConnectorAgent — Set up with AI (Claude Code)

The **connector** is one self-contained MCP server (`connector_server.py`) that gives the
TpdTemplate SDD agents access to **Azure DevOps** (work items, test cases, wiki, pipelines, pull
requests), the **deployed TpdTemplate API** (read-only) and **Microsoft Teams**.

A teammate who just cloned the repo gets it running by **pasting the prompts below into Claude Code**
opened at the repository root. `.venv` and `.env` are git-ignored, so a fresh clone has neither.

---

## Prerequisites (one-time — do these yourself)

1. **Python 3.10+** on your PATH.
2. **Azure CLI**, then **`az login`**. Azure DevOps tokens are minted from that session on demand and
   refresh themselves. (A PAT works too: see [Auth model](#auth-model-reference).)
3. **Azure DevOps coordinates**: organization, project and repository names.
4. *(Optional)* The root URL of a deployed TpdTemplate API and a bearer token for it.
5. **Claude Code**, launched from the repository root.

**Preflight prompt** — paste this first:

```text
Check my environment for setting up the ConnectorAgent MCP server. Tell me, without
installing anything or changing settings:
1. Is `python` on PATH, and what version (need 3.10+)?
2. Is the Azure CLI (`az`) installed, and am I logged in? (check `az account show`)
Report what's missing and the exact command to fix each on my OS.
```

---

## Step 1 — Bootstrap the connector

```text
Set up the ConnectorAgent MCP server in this repository (folder
`TpdTemplate.Agents/ConnectorAgent/`). Do all of this:

1. Create a Python virtual environment at `TpdTemplate.Agents/ConnectorAgent/.venv` and
   install `TpdTemplate.Agents/ConnectorAgent/requirements.txt` into it.

2. If `TpdTemplate.Agents/ConnectorAgent/.env` does not exist, create it by copying
   `.env.example`. Ask me for AZDO_ORG, AZDO_PROJECT, AZDO_REPO and APP_BASE_URL and fill
   them in. Do NOT ask me for a token or write one anywhere.

3. Confirm the repo-root `.mcp.json` `connector` server resolves to THIS clone's venv Python.
   The committed value uses `${CLAUDE_PROJECT_DIR}` and the Windows venv layout; on
   macOS/Linux the interpreter is `.venv/bin/python`. Never store secrets in `.mcp.json`.

4. Summarize what you changed, and remind me of anything I must still do myself
   (`az login`, and setting APP_API_TOKEN).
```

To set the API token yourself (Windows / PowerShell, User scope — do not use `setx`, which truncates
long tokens):

```powershell
[Environment]::SetEnvironmentVariable("APP_API_TOKEN", "<paste-token-here>", "User")
```

---

## Step 2 — Verify the connection

`verify.ps1` does Step 1 and the live checks in one go, and prints PASS/FAIL per check:

```powershell
# double-click TpdTemplate.Agents\ConnectorAgent\verify.cmd, or:
powershell -ExecutionPolicy Bypass -File TpdTemplate.Agents\ConnectorAgent\verify.ps1
```

The API checks are reported as **SKIP** when `APP_BASE_URL` / `APP_API_TOKEN` are not set: the rest of the
suite works without them. No script prints a token.

`test-agents.ps1` checks the suite's files and tool grants without any login.

---

## Step 3 — Use it in Claude Code

Open a **new** session at the repo root, so it loads `.mcp.json` and your environment variables. Then:
- `/mcp` → `connector` should be **connected**.
- `/agents` → you should see the agents under `.claude/agents/`.
- Try: `/tpd-support <work item id>`.

---

## Auth model (reference)

| System | How it authenticates |
|---|---|
| **Azure DevOps** | `AZDO_AUTH_MODE=azcli` (default): `az login`, auto-refreshed. `AZDO_AUTH_MODE=pat`: `AZDO_PAT`, or a raw `AZDO_BEARER_TOKEN`. |
| **TpdTemplate API** | `APP_API_TOKEN`, a bearer token you supply, sent to `APP_BASE_URL` only. |
| **Microsoft Teams** | `TEAMS_WEBHOOK_URL`; the URL itself is the secret. |

- **No defaults.** `AZDO_ORG`, `AZDO_PROJECT`, `AZDO_REPO` and `APP_BASE_URL` must be set; a tool that
  needs a missing one answers `CONFIG_MISSING: …` before sending anything.
- **`app_api_get` is GET only and takes relative paths only.** Absolute URLs and `..` are refused and
  redirects are not followed, so the token cannot be sent to another host.
- **`app_token_status`** reports `{base_url, present, valid, minutesLeft, guidance}`, never the token. It reads
  the expiry locally; only a real call proves the API accepts the token.
- **Refreshing the token:** on Windows a User-scope `APP_API_TOKEN` is re-read on each call, once the
  value the server started with has expired. A value in `.env` needs a connector restart.
- **Switching environment (DEV / STAGING / PROD):** change `APP_BASE_URL`, supply a token issued for that
  environment, restart the connector. PROD is live data; switch deliberately.

---

## Posting to Microsoft Teams (`teams_post_message`)

1. In the target **channel**, click **···** → **Workflows**.
2. Select **"Post to a channel when a webhook request is received"**, name it, create it.
3. Copy the **HTTP POST URL** into `.env` as `TEAMS_WEBHOOK_URL`. Never commit it.
4. Restart the connector (or your Claude Code session).

`text`/`title` are wrapped into an Adaptive Card automatically, which the template requires: a plain
`{"text": "..."}` is accepted with HTTP 202 but never renders.

---

## Troubleshooting prompts

```text
The `connector` server isn't connecting (it doesn't show in /mcp). Run the exact launch
command from the repo-root `.mcp.json` manually, show me the error output, and fix it
(common causes: wrong venv path in .mcp.json, missing deps, wrong cwd).
```

```text
app_api_get returns 401 or TOKEN_INVALID. Call app_token_status and tell me base_url,
valid and minutesLeft (never the token). If the token has expired, tell me to supply a fresh
one. If it is valid but still rejected, check that it was issued for the environment in
base_url and by a provider the API accepts (Authentication:Providers).
```

```text
Azure DevOps calls fail. Confirm I'm logged in (`az account show`), that
`az account get-access-token --resource 499b84ac-1321-427f-aa17-267ca6975798` succeeds
(don't print the token), and that AZDO_ORG / AZDO_PROJECT / AZDO_REPO in
TpdTemplate.Agents/ConnectorAgent/.env are correct.
```

(`499b84ac-…` is Microsoft's public application id for Azure DevOps, the same for every tenant.)

---

## Manual setup (without AI)

```powershell
# from the repo root
python -m venv TpdTemplate.Agents\ConnectorAgent\.venv
TpdTemplate.Agents\ConnectorAgent\.venv\Scripts\python -m pip install -r TpdTemplate.Agents\ConnectorAgent\requirements.txt
Copy-Item TpdTemplate.Agents\ConnectorAgent\.env.example TpdTemplate.Agents\ConnectorAgent\.env
# Edit .env: AZDO_ORG, AZDO_PROJECT, AZDO_REPO, APP_BASE_URL
az login
claude     # then /mcp should show `connector`
```

On macOS/Linux use `.venv/bin/python` and forward slashes, in `.mcp.json` too.
