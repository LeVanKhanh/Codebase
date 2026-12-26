# ConnectorAgent — Responsibility

## Role
The suite's **single, self-contained MCP server** (`connector_server.py`) — the shared
integration layer for the TpdTemplate SDD agents. It is infrastructure (a tool provider),
not an LLM agent. Every other agent reaches external systems through its tools, so
credentials and connection logic live in one place.

## Mission
Provide safe, uniform, well-described access to external systems for the whole suite, owned
entirely within this repository.

## Responsibilities
- Expose external systems through one MCP server (`connector`): Azure DevOps (work items, Test
  Plan test cases, wiki, pipelines, pull requests), read-only access to the deployed
  **TpdTemplate API**, and posting to a Microsoft Teams channel.
- Handle authentication centrally: Azure DevOps via `az login`/PAT/bearer, the API via a
  user-supplied bearer token (`APP_API_TOKEN`), Teams via a webhook URL.
- Normalize requests/responses and return structured, predictable results.
- Apply timeouts and clear error reporting; never leak secrets. The API token goes to
  `APP_BASE_URL` only: GET only, relative paths only, redirects not followed.

## Inputs
- A tool call from another agent (`mcp__connector__<tool>` with parameters).

## Outputs
- Structured JSON (REST envelope or normalized work-item / run / PR objects), or a typed message:
  `Error <code>: …`, `CONFIG_MISSING: …`, `TOKEN_INVALID: …`.

## Implementation
- **Server:** `TpdTemplate.Agents/ConnectorAgent/connector_server.py` (Python).
- **Deps:** `requirements.txt`, isolated in `./.venv`.
- **Config:** registered as the `connector` server in the repo-root `.mcp.json`; settings in
  `./.env` (copied from `.env.example`). Organization, project, repo and API host have no default.
- **Setup:** [SETUP.md](SETUP.md).

## Tools
- **Work items (5):** `azdo_get_work_item`, `azdo_list_child_work_items`,
  `azdo_get_work_item_comments`, `azdo_create_backlog_item`, `azdo_update_work_item` (fields +
  `comment` → Discussion + `state`/`reason` → workflow transitions, which Azure DevOps validates
  against the item's current state).
- **Attachments (2):** `azdo_download_attachment`, `azdo_read_email_attachment`.
- **Test cases and wiki (2):** `azdo_get_test_cases`, `azdo_get_wiki_page`.
- **Pipelines (5):** `azdo_list_pipelines`, `azdo_get_pipeline_runs`, `azdo_get_pipeline_run`,
  `azdo_get_run_logs`, `azdo_queue_pipeline_run`.
- **Pull requests (4):** `azdo_list_pull_requests`, `azdo_get_pull_request`,
  `azdo_get_pull_request_threads`, `azdo_create_pull_request_thread`.
- **TpdTemplate API (2):** `app_api_get`, `app_token_status`.
- **Teams (1):** `teams_post_message`.

## Adding a tool
Declare it in `handle_list_tools`, dispatch it in `handle_call_tool`, implement
`async def _<tool>(args: dict)`, then grant it in the `.claude/agents/*.md` that need it.
`eng/verify-agents.py` fails when one of these is missing.
