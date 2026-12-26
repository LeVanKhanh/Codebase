---
description: Triage and resolve a TpdTemplate ticket or question via the users-support-agent
argument-hint: '[work item id | pasted ticket text | a "why does TpdTemplate..." question]'
---

Use the **users-support-agent** subagent to handle the following TpdTemplate user-support request.

Request: $ARGUMENTS

Guidance:
- If the request is (or contains) a numeric work item id, fetch it first with
  `mcp__connector__azdo_get_work_item` (and its comments), then triage and root-cause it. Otherwise treat
  the pasted text as the ticket.
- If it's a "why does TpdTemplate allow/block/show X" question with no ticket, answer it from the specs;
  a pure rules question needs no credentials. Get the governing rules from the **spec provider** —
  **manage-specs-agent** in **Provide** mode — rather than searching the tree; self-route the **Spec Map**
  (`docs/TpdTemplate.Specs/Features/README.md`) only if that call is unavailable, and say so.
- **Environment:** the connector reads the one environment its `APP_BASE_URL` points at. Check
  `app_token_status` first and report which environment was queried. If I named a different one, stop and
  tell me instead of answering from the wrong data. PROD is live data.
- If the ticket is about an **action that was refused**, get the **full HTTP-422 payload**, not just the
  error sentence: its `errorCode` + `diagnostic` is the root cause, decoded in
  `docs/TpdTemplate.Specs/Support/ticket-analysis-playbook.md`.
- Establish the **date** the issue is about: prices are dated and stock moves, so today's values may not
  explain an earlier order.
- Follow the agent's full workflow. Only file an Azure DevOps defect after confirming a real bug, and
  confirm with me before creating the work item.
- End with the concise resolution: classification, **one** root cause with its confidence
  (CONFIRMED / POTENTIAL), the **suggested closing actions** (owner · artifact · close-when), any work
  item id, and the exact business-rule reference (spec BR/VR + `.feature` scenario).
