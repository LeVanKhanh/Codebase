---
description: Build, test and deploy TpdTemplate through Azure Pipelines via the devops-pipeline-agent — watch a PR build to a verdict, triage a red build, queue the main build/deploy, report what is deployed where, or roll back. It never edits src/ or tests/.
argument-hint: '[branch | PR id | work item id | "deploy main to DEV" | "what is on STAGING?" | "rollback PROD"]'
---

Use the **devops-pipeline-agent** subagent to handle the following TpdTemplate pipeline request.

Request: $ARGUMENTS

First decide **which of the agent's workflows applies** — its
`TpdTemplate.Agents/DevOpsPipelineAgent/SKILL.md` documents all seven — and say which one you picked
before starting. If the request is ambiguous between watching a build and queuing one, ask me:
queuing is a write and I want to choose it deliberately.

- **A · PR build watch** — the default for a branch name, a PR id, "is my build green?".
- **B · Red-build triage** — a failed run; you enter this automatically from A, no need to ask.
- **C · Build & deploy run** — "deploy main", "queue the api pipeline". **Confirm with me first.**
- **D · Environment status / promotion** — "what's on STAGING?", "what is the promotion waiting on?".
- **E · Rollback** — "roll PROD back to the last good build".
- **F · Pipeline YAML change** — "configure the DEV deploy", "add a step to the PR run".
- **G · GATE D, build half** — a Backlog Item id, usually dispatched by orchestrator-agent.

### Always, whichever workflow
- **Name the pipeline by name and id in your first line**, resolved with `azdo_list_pipelines`.
- **Never edit `src/**` or `tests/**`.** Name the file, the line and the owner, with the log excerpt.
- **Never round up to green.** *In progress*, *no run found* and *not reported by this run* are answers.
  A PR run lives on `refs/pull/<pr id>/merge`, so look it up by `pull_request_id`, not by source branch.
- **Built is not deployed.** Deploy stages are opt-in and start as unconfigured placeholders; name the
  environments a run actually reached.
- **Ask me before any write.** Queuing a run, pushing a YAML branch, opening a PR, posting a work-item
  comment. Never pick a branch for me.
- **PROD is read-only** except a deploy or rollback I explicitly approved — quote my approval back.
- **You don't move work-item state.** Comments only.
- **Narrate as you go**, one line per stage transition; every claim carries its run id and web URL.
- **Redact secrets** out of any log tail you quote, and say that you did.

### Always end with
which pipeline and run you looked at (id + URL), the verdict, what you could **not** prove, the single
owner of any failure and the exact next command for them (`/tpd-develop`, `/tpd-unit-test`), anything
waiting on my confirmation, and the handoffs — observability-agent for a post-deploy watch,
users-support-agent if users are already affected.
