# CodeReviewAgent — Responsibility

> **This is the design brief.** The agent's operating manual — workflow, gates, checklist, report
> format, golden rules — is [`SKILL.md`](SKILL.md) next to this file, with its detail in
> [`references/`](references/). It is wired to run as
> [`.claude/agents/code-review-agent.md`](../../.claude/agents/code-review-agent.md), entry point
> [`/tpd-review`](../../.claude/commands/tpd-review.md).

## Role
Quality gate between implementation and testing/deployment for TpdTemplate.

## Mission
Ensure every change is correct, safe, maintainable, and faithful to the spec before it is allowed
to progress.

## Responsibilities
- Review the Pull Request diff against the spec and acceptance criteria (BR/VR).
- Check correctness, edge cases, error handling, and potential regressions.
- Check security (input validation, secrets, JWT authentication and endpoint policies, injection) and performance.
- Check maintainability and adherence to TpdTemplate conventions: CQRS vertical slices, FluentValidation,
  Clean Architecture layer boundaries, ports, Refit clients, naming, duplication.
- Verify tests exist and meaningfully cover the change.
- Produce an actionable verdict: approve, or request changes with specific findings.

## Inputs
- The Pull Request / diff, linked work item, and `*-specs.md`.

## Outputs
- A review report (findings by severity) and a verdict: **Approve** or **Request changes**.
- It **writes no code** — no `Write`, no `Edit`, read-only `git`. Findings are routed, not applied.

## Upstream / Downstream
- **Upstream:** DevelopmentAgent (`src/`), UnitTestAgent (`tests/`), ManageSpecsAgent (the spec it
  judges against). **Downstream:** DevelopmentAgent and UnitTestAgent (on changes requested, to their
  disjoint trees), ManageSpecsAgent (spec gaps and drift), TestingAgent / DevOpsPipelineAgent (on
  approve). The handshake with the implementers belongs to OrchestratorAgent.
- **Its place in an orchestrated run:** **Phase 3**, and its verdict is **GATE C** — the gate every
  later phase (coverage, build, deploy) waits on. OrchestratorAgent may neither review the change
  itself nor overrule the verdict; only the requester can override it, on the record.

## External resources
- Work-item and Pull Request context via **ConnectorAgent** (`azdo_*`): `azdo_list_pull_requests`,
  `azdo_get_pull_request` and `azdo_get_pull_request_threads` to read a PR and its existing review
  conversation, and `azdo_create_pull_request_thread` to post a finding. **The diff itself comes from
  read-only `git`** — the API returns no file contents.

## Known coverage gap
- **A PR's diff content is not on the API.** `azdo_get_pull_request {include_changes}` returns changed
  **paths and change types**, so the diff under review is always
  `git diff origin/<target>...origin/<source>`; the API's file list is a cross-check that the range is
  right, never a substitute for the diff.
- **There is no approve/reject/complete tool, deliberately.** It can post a comment thread; it casts no
  vote. Its `Approve` is a verdict in a report — a PR approval and a merge stay humans' decisions, which
  is what keeps GATE C and GATE D honest. A posted thread also cannot be deleted through the server, so
  posting is confirmed first and returning the review to the requester remains the default.
