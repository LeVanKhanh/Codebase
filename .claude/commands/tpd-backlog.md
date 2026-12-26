---
description: Classify Bug vs Backlog Item, fill/groom Azure DevOps work items, or move Status per SDD stage — via the manage-backlog-agent
argument-hint: [work-item-id | feature-id | a problem to classify] [classify|decompose|groom|status <target>]
---

Use the **manage-backlog-agent** subagent to handle the following TpdTemplate backlog request.

Request: $ARGUMENTS

Guidance:
- **STEP 0 first, always.** Tell the agent to run `mcp__connector__azdo_get_work_item` before any
  write and report the item's **`type`**, **`state`**, which of `description` / `repro_steps` /
  `acceptance_criteria` are **already populated**, and its `relations` — plus
  `azdo_get_work_item_comments` for the Discussion, since a reply there can supersede what the
  fields still say. Before decomposing, `azdo_list_child_work_items` so it extends an existing
  hierarchy instead of duplicating it.
- **Pick the mode explicitly** and say so in the first line:
  - **classify** — is this a **Bug/Defect** or a **Backlog Item**? (default when the request
    describes a problem rather than naming a mode)
  - **decompose** — an approved spec / Feature id → Epic → Feature → Backlog Item → Task
  - **groom** — dedupe, re-prioritize, close stale (proposals first, writes only on confirmation)
  - **status** — move an item to the state matching the SDD stage that just completed
- **Classification is decided against a rule, not against tone.** Deviation from an approved
  `BR`/`VR` → **Bug**. No rule covering it → **Backlog Item** (new scope). Rule satisfied but the
  requester wants different behaviour → **Backlog Item** (change request). Rule ambiguous or
  contradictory → **neither yet**: post the question to Discussion and route to
  manage-specs-agent. **A spec gap is never a Bug.** Wrong configuration or wrong source data
  is **not** a TpdTemplate Bug either — the code applied what it was given.
- **Ground it through the spec provider, not the tree** — dispatch **manage-specs-agent** in
  **Provide** mode with the symptom, route or error string as the subject, and quote the returned
  `BR`/`VR` verbatim. Self-route the **Spec Map** (`docs/TpdTemplate.Specs/Features/README.md`) only
  if that call is unavailable, and disclose it in the report.
- **Which area to update:** a field is **replaced**, Discussion is **appended**. A **Bug**'s content
  goes in `repro_steps` (+ environment in `system_info`), never `description` — the ADO Bug form
  doesn't show Description. A **Backlog Item**'s goes in `description` + `acceptance_criteria`.
  Questions, findings, evidence and stage notes go to **`comment`**. Never overwrite a non-empty
  field a human wrote — have the agent quote it back and ask first. All four are **HTML rich text**
  (`<div>`, `<br/>`, `<b>`, `<ol>/<li>`); bare `\n` doesn't render.
- **Status:** never let the agent guess a state name — the legal values and transitions come from
  the project's process template and the item's *current* state. It should read the state, map the SDD
  stage to an intent, and **ask once** if the target word is new for that work-item type. Require
  `state` and `comment` in the **same** `azdo_update_work_item` call so the move and its reason
  share one revision, and require the result reported as `<from> → <to>`. An `Error 400: …` means
  the transition was illegal and nothing was written — re-read, don't retry blindly.
- **Acceptance Criteria are copied verbatim** from the slice's `VR` list and Scenario Matrix rows.
  A paraphrase is how a spec and its tests drift apart.
- **Confirm with me before creating any work item, and before the first status transition.** Present
  the plan — every item with its type, title, parent and the `BR`/`VR` it traces to — and wait.
- End with the agent's report: mode & scope, what it read, the **verdict** with the deciding BR/VR,
  the field plan, the hierarchy tree with ids, the transitions as `<from> → <to>`, how it was
  grounded, and any question left open in Discussion.
