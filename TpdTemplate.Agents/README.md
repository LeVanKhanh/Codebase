# TpdTemplate.Agents — SDD Agent Suite

A set of cooperating agents for **Spec-Driven Development (SDD)** of the **TpdTemplate** product.
This folder holds the **agent specifications** (design docs) plus the one runnable piece of
infrastructure they share — the **`connector`** MCP server.

Each agent is one folder with a **`responsibility.md`** — the design doc: role, mission,
responsibilities, I/O, up/downstream. The **operational** agents (OrchestratorAgent, ManageSpecsAgent,
ManageBacklogAgent, DevelopmentAgent, UnitTestAgent, CodeReviewAgent, TestingAgent,
ObservabilityAgent, DevOpsPipelineAgent, UsersSupportAgent) additionally have a **`SKILL.md`** — the *how*: their complete
operating manual (workflow, tool catalog, decision tables, golden rules).

**`SKILL.md` is a router, not the whole manual.** It carries what every run of that agent needs — the
identity, the workflow spine, the gates that can stop a run, the golden rules and the tool catalog —
and delegates the detail of each step or mode to a **`references/`** file beside it, pointed to from
the step that needs it. The agent opens a reference when it reaches that step, so a run pays only for
the branch it actually takes: a spec-only orchestration never loads Phase 2, and a Provide-mode spec
request never loads the ingest flows. When editing, put a rule in `SKILL.md` if skipping it would
break *any* run, and in `references/` if it only matters once a particular branch is taken.

Their runnable registrations live under
[`.claude/agents/`](../.claude/agents/) — frontmatter + tool grants only, delegating to `SKILL.md` so
the two can't drift — except the orchestrator, whose entry point is the
[`/tpd-orchestrate`](../.claude/commands/tpd-orchestrate.md) command (see *Runtime
status*).
ConnectorAgent additionally holds the MCP server itself.

## SDD lifecycle

```
 ManageSpecs → ManageBacklog → Development → CodeReview → Testing → DevOpsPipeline → UsersSupport
        │            │          + UnitTest      │           │            │              │
        └────────────┴─────────────┴────────────┴───────────┴────────────┴──────────────┘
                         OrchestratorAgent  (plans, sequences, gates each step)
                         ConnectorAgent     (shared gateway to all external systems)
                                    ▲                                          │
                                    └──── Observability + UsersSupport file a ──┘
                                          Defect, which re-enters at intake
```

The orchestrator dispatches all seven of those (**ManageSpecs · ManageBacklog · Development ·
UnitTest · CodeReview · Testing · DevOpsPipeline**) as its eight phases, behind five human gates:

```
0 Intake → 1 Spec [GATE A] → 1A Decompose* → 1B Provide → 1C Board → 2 Develop [GATE B]
        → 3 Review [GATE C] → 4 Coverage → 5 Build [GATE D] → 6 Deploy [GATE E]
        → 7 Board → 8 Run record
                              * only when the Feature has no Backlog Items yet
```

**ObservabilityAgent and UsersSupportAgent are the loop's feedback arm, not phases** — one is
time-based (the release window opens after a run ends), the other user-triggered. What they file is a
**Defect**, and a Defect re-enters at Phase 0, where ManageBacklogAgent classifies it into the Feature
or Backlog Item that anchors the next run. That is the loop closing.

## Scope boundary — what this suite does not own

The lifecycle above is complete **for the TpdTemplate API**. Two things a user-visible feature may need
fall outside it:

- **The frontend has no implementer here.** The suite covers the four .NET projects — `TpdTemplate.Api`,
  `.Application`, `.Domain`, `.Infrastructure` — and not the web client, `src/TpdTemplate.Client`. testing-agent can
  *drive* a deployed UI in its optional browser workflow, but no agent can change one: a UI defect is a
  finding routed to whoever owns that UI. The orchestrator names the UI half at Phase 0 and carries it in
  the run record. **A green run is not a released feature when a screen has to change too.**
- **No agent owns the browser tests.** They are the Playwright tests in `src/TpdTemplate.Client/e2e`. A journey
  testing-agent designs is run live in the browser pane, or handed over as a named candidate for that suite.
  Give the suite an owner before relying on it: unit-test-agent's conventions are Reqnroll and C#.

## Agent catalog

| Agent | Role | Doc |
|---|---|---|
| **OrchestratorAgent** ★ | Coordinates the whole lifecycle; sequences & gates every step — Feature/Backlog Item (or a classified Defect) → spec → **GATE A** → code + tests → **GATE B** → review → **GATE C** → coverage → build → **GATE D** → deploy → **GATE E** → the board's Status. Dispatches seven specialists; writes nothing itself | [responsibility](OrchestratorAgent/responsibility.md) · [**SKILL**](OrchestratorAgent/SKILL.md) (+ [`references/`](OrchestratorAgent/references/)) · [runnable command](../.claude/commands/tpd-orchestrate.md) |
| **ManageSpecsAgent** ★ | **The spec provider** — serves Spec Bundles to every other agent (`provide`, read-only). Also: multi-source requirements → structured, testable specs in `docs/TpdTemplate.Specs`; `refine` audits; owns the Spec Map + dependency graph | [responsibility](ManageSpecsAgent/responsibility.md) · [**SKILL**](ManageSpecsAgent/SKILL.md) · [runnable agent](../.claude/agents/manage-specs-agent.md) |
| **ManageBacklogAgent** ★ | **Owns the board's shape and its truth** — classifies **Bug vs Backlog Item** against the governing BR/VR, routes content to the right area (Description / Repro Steps / Acceptance Criteria / **Discussion**), decomposes an approved spec into Epic/Feature/Backlog Item/Task, grooms, and **moves Status at each SDD stage** | [responsibility](ManageBacklogAgent/responsibility.md) · [**SKILL**](ManageBacklogAgent/SKILL.md) · [runnable agent](../.claude/agents/manage-backlog-agent.md) |
| **DevelopmentAgent** ★ | Backlog Item + approved spec → code on a feature branch, built to `docs/TpdTemplate.Architecture`. **Writes no tests** | [responsibility](DevelopmentAgent/responsibility.md) · [**SKILL**](DevelopmentAgent/SKILL.md) · [runnable agent](../.claude/agents/development-agent.md) |
| **UnitTestAgent** ★ | Spec slice + compiling code → Reqnroll `.feature` + step definitions, one slice per handler. **Owns `tests/**` and the whole test convention** (vertical-slice contract, step-ID grammar, triage); **never edits `src/`** | [responsibility](UnitTestAgent/responsibility.md) · [**SKILL**](UnitTestAgent/SKILL.md) · [runnable agent](../.claude/agents/unit-test-agent.md) |
| **CodeReviewAgent** ★ | **The quality gate** — reviews a diff (working tree / branch / range / PR) for **spec fidelity** against the BR/VR, correctness, security, performance, the `TpdTemplate.Architecture` conventions and whether tests ship with it; returns **Approve / Request changes**. **Changes no code** | [responsibility](CodeReviewAgent/responsibility.md) · [**SKILL**](CodeReviewAgent/SKILL.md) · [runnable agent](../.claude/agents/code-review-agent.md) |
| **TestingAgent** ★ | Designs test coverage into the spec's Scenario Matrix + ADO Test Plans / backlog-item release-readiness against the live API / browser-driven E2E. **Authors no test code** — hands Reqnroll candidates to UnitTestAgent | [responsibility](TestingAgent/responsibility.md) · [**SKILL**](TestingAgent/SKILL.md) · [runnable agent](../.claude/agents/testing-agent.md) |
| **DevOpsPipelineAgent** ★ | Build, test, deploy via Azure Pipelines — PR-build verdicts, red-build triage to **one** named owner, main build/deploy, promotion & rollback across DEV/STAGING/PROD, the build half of **GATE D**. **Never edits `src/` or `tests/`** | [responsibility](DevOpsPipelineAgent/responsibility.md) · [**SKILL**](DevOpsPipelineAgent/SKILL.md) · [runnable agent](../.claude/agents/devops-pipeline-agent.md) |
| **ObservabilityAgent** ★ | Catches issues in Azure: App Insights sweeps, symptom triage, release watch, telemetry blind-spot audits | [responsibility](ObservabilityAgent/responsibility.md) · [**SKILL**](ObservabilityAgent/SKILL.md) · [runnable agent](../.claude/agents/observability-agent.md) · [KQL library](ObservabilityAgent/Queries/) |
| **UsersSupportAgent** ★ | Analyse & root-cause TpdTemplate tickets, propose closing actions; feedback loop | [responsibility](UsersSupportAgent/responsibility.md) · [**SKILL**](UsersSupportAgent/SKILL.md) · [runnable agent](../.claude/agents/users-support-agent.md) |
| **ConnectorAgent** | Shared MCP server wrapping all external systems | [responsibility](ConnectorAgent/responsibility.md) · [SETUP](ConnectorAgent/SETUP.md) |

★ = operational (a runnable Claude Code subagent, or the orchestrator command).

| Agent | Command |
|---|---|
| orchestrator-agent | `/tpd-orchestrate <feature-id \| backlog-item-id>` |
| manage-specs-agent | `/tpd-specs <feature-id>` · `/tpd-specs refine [scope]` |
| manage-backlog-agent | `/tpd-backlog <work-item-id \| feature-id \| problem> [classify\|decompose\|groom\|status <target>]` |
| development-agent | `/tpd-develop <backlog-item-id>` |
| code-review-agent | `/tpd-review [branch \| range \| PR <id>]` (no argument = the current change) |
| testing-agent | `/tpd-testing <spec \| work-item-id \| "E2E <feature>">` |
| unit-test-agent | `/tpd-unit-test <use case \| work-item-id>` |
| users-support-agent | `/tpd-support <ticket-id \| question>` |
| observability-agent | `/tpd-observability <symptom \| "what's broken in prod"\| release watch>` |
| devops-pipeline-agent | `/tpd-devops <branch \| PR id \| backlog-item-id \| "deploy main" \| "what's on STAGING?" \| "rollback PROD">` |

## Agent ↔ MCP tool map

External access goes through a **single self-contained MCP server, `connector`**
([ConnectorAgent/connector_server.py](ConnectorAgent/connector_server.py)) — owned in this repo.
Agents call its tools as `mcp__connector__<tool>`.

| Agent | `connector` tools used |
|---|---|
| OrchestratorAgent ★ | `azdo_get_work_item`, `azdo_list_child_work_items`, `azdo_get_work_item_comments`, `azdo_list_pull_requests`, `azdo_get_pull_request` — **read-only**, for intake and gate checks; every write goes through the agent it dispatches |
| ManageSpecsAgent ★ | `azdo_get_work_item`, `azdo_list_child_work_items`, `azdo_get_work_item_comments`, `azdo_download_attachment`, `azdo_read_email_attachment`, `azdo_get_wiki_page`, `azdo_update_work_item` (comment field only) |
| ManageBacklogAgent ★ | `azdo_get_work_item`, `azdo_list_child_work_items`, `azdo_get_work_item_comments`, `azdo_create_backlog_item`, `azdo_update_work_item` (**incl. `state`/`reason`** — the only agent granted status transitions), `azdo_get_test_cases` |
| DevelopmentAgent ★ | `azdo_get_work_item`, `azdo_list_child_work_items`, `azdo_get_work_item_comments`, `azdo_update_work_item` (comment only); `app_api_get` (reference data) |
| UnitTestAgent ★ | `azdo_get_work_item`, `azdo_list_child_work_items`, `azdo_get_work_item_comments`, `azdo_update_work_item` (comment only) |
| CodeReviewAgent ★ | `azdo_get_work_item`, `azdo_list_child_work_items`, `azdo_get_work_item_comments`, `azdo_update_work_item` (comment only, on request); **`azdo_list_pull_requests`, `azdo_get_pull_request`, `azdo_get_pull_request_threads`** (reads) and **`azdo_create_pull_request_thread`** (the one write — a comment, never a vote). The diff itself still comes from read-only `git` |
| TestingAgent ★ | `azdo_get_test_cases`, `azdo_get_work_item`, `azdo_list_child_work_items`, `azdo_get_work_item_comments`, `azdo_create_backlog_item`, `azdo_update_work_item` (comment only); `app_token_status`, `app_api_get`; Browser-pane tools (E2E only) |
| DevOpsPipelineAgent ★ | `azdo_list_pipelines`, `azdo_get_pipeline_runs`, `azdo_get_pipeline_run`, `azdo_get_run_logs`, `azdo_queue_pipeline_run` (**the only write in the pipelines set — always requires an explicit `branch`**); `azdo_get_work_item`, `azdo_list_child_work_items`, `azdo_get_work_item_comments`, `azdo_update_work_item` (comment only); `azdo_list_pull_requests`, `azdo_get_pull_request` (**reads only** — it needs a PR's merge status, never to comment on one) |
| ObservabilityAgent ★ | `app_token_status`, `app_api_get`, `azdo_get_work_item`, `azdo_list_child_work_items`, `azdo_get_work_item_comments`, `azdo_create_backlog_item`; **Application Insights via `az rest`** (not the connector); Browser-pane tools for the Azure Portal (read-only) |
| UsersSupportAgent ★ | `azdo_get_work_item`, `azdo_list_child_work_items`, `azdo_get_work_item_comments`, `azdo_create_backlog_item`, `azdo_get_test_cases`; `app_token_status`, `app_api_get`; `teams_post_message` |
| ConnectorAgent | **is** the `connector` server (infrastructure, not an LLM agent) |

> **Server:** `TpdTemplate.Agents/ConnectorAgent/connector_server.py` (Python; deps in
> `requirements.txt`, isolated `./.venv`), registered as `connector` in the repo-root `.mcp.json`.
> Azure DevOps authenticates with your `az login` session; `AZDO_ORG`, `AZDO_PROJECT` and `AZDO_REPO` must
> be set — they have no defaults. The deployed app is reached through `APP_BASE_URL` with the bearer in
> `APP_API_TOKEN`. Setup: [ConnectorAgent/SETUP.md](ConnectorAgent/SETUP.md).

### Known limits
- **A PR's diff *content* is not available over the API.** The PR tools give metadata, reviewer votes,
  threads and — with `include_changes` — the changed-file paths, never file contents. code-review-agent
  reads the diff with `git diff origin/<target>...origin/<source>` and uses the file list to cross-check
  its range.
- **There is no PR approve/reject/complete tool, by design.** `azdo_create_pull_request_thread` posts a
  comment; it casts no vote. Approval and merge are humans' decisions, which keeps GATE C and GATE D honest.
- **Pipeline approvals are not exposed.** devops-pipeline-agent reports a stage as waiting and names no
  approver; who it waits on is read in the Azure DevOps UI.
- **The PR tools address one repository** — the one in `AZDO_REPO`.
- **Tokens expire.** A 401 from Azure DevOps usually means `az login` has lapsed; a 401 from
  `app_api_get` means `APP_API_TOKEN` needs replacing. `app_token_status` reports its validity.

## Architecture knowledge (DevelopmentAgent grounding)

| File | Contents |
|---|---|
| [`docs/TpdTemplate.Architecture/ArchitectureDesign/README.md`](../docs/TpdTemplate.Architecture/ArchitectureDesign/README.md) | **The code map + decision tree** — layer responsibilities, the vertical-slice tree, *"I need to add… → where it goes"*, and the tree selecting which technical document rules a change. Entry point for every implementation. |
| [`ArchitectureDesign/`](../docs/TpdTemplate.Architecture/ArchitectureDesign/) | The technical designs — authorization, caching, data access, domain, exceptions, external services, import/export, notifications, observability, storage, testing. |
| [`CodeFlow/`](../docs/TpdTemplate.Architecture/CodeFlow/README.md) | How each kind of use case is written, step by step — controller action, handler, creation, update, deletion, reads, validation, dated data. |
| [`ExternalServices/`](../docs/TpdTemplate.Architecture/ExternalServices/README.md) | The external systems the application calls, and how to add one. |

Two conventions development-agent enforces that no compiler catches: a **new endpoint must state its
authorization policy** (authenticated user by default, `Policies.Admin` when restricted), and a **new 422
that quotes a number must carry a `ValidationDiagnostic`** — the payload users-support-agent root-causes
tickets from.

## Spec knowledge (ManageSpecsAgent grounding)

| File | Contents |
|---|---|
| [`docs/TpdTemplate.Specs/Features/README.md`](../docs/TpdTemplate.Specs/Features/README.md) | **Spec Map** — the routing index *and* the **feature dependency graph** (which specs ripple when a shared object changes). Maintained by manage-specs-agent; edges derived from each spec's `Spec Links.Depends on`. |
| [`docs/TpdTemplate.Specs/Templates/feature-template-specs.md`](../docs/TpdTemplate.Specs/Templates/feature-template-specs.md) | The spec skeleton every feature folder is filled from — including the `## Spec Links` block (source Feature · backlog items · existing test cases · depends-on · last synced) and the append-only `## User Stories History`. |
| [`docs/TpdTemplate.Specs/Templates/spec-refine-checklist.md`](../docs/TpdTemplate.Specs/Templates/spec-refine-checklist.md) | The **refine** checklist — from structural completeness to missing specs, with severity ranked by downstream damage, and the findings-report format. |

## Support knowledge (UsersSupportAgent grounding)

| File | Contents |
|---|---|
| [`docs/TpdTemplate.Specs/Features/README.md`](../docs/TpdTemplate.Specs/Features/README.md) | **Spec Map** — feature → spec → key BR/VR → API/handler → `.feature` test → symptoms; the features with **no spec**. |
| [`docs/TpdTemplate.Specs/Support/ticket-analysis-playbook.md`](../docs/TpdTemplate.Specs/Support/ticket-analysis-playbook.md) | Intake facts, triage tree, real-time data matrix, **validation-diagnostic decoder**, symptom patterns, root-cause taxonomy, confidence rule, working-as-designed traps. |
| [`docs/TpdTemplate.Specs/Support/ticket-closing-actions.md`](../docs/TpdTemplate.Specs/Support/ticket-closing-actions.md) | Investigation report template, **closing actions per root cause** (owner · artifact · close-when · do-not-close-if), reply shells + per-pattern bodies, support cross-check, ADO Bug template, escalation routing. |

### The Scenario Matrix — one format, one author

`## Scenario Matrix (Tester input)` is the section unit-test-agent turns into a `.feature` file. The
canonical entry, as in the [template](../docs/TpdTemplate.Specs/Templates/feature-template-specs.md):

````
#### OPL_CUS_ORD_HP_001: Customer places an order within available stock
Validates: BR3, VR7
```gherkin
Given ...
When ...
Then ...
```
````

- the **stable id** (`<action>_<persona>_<subject>_<class>_<seq>`) is reused **verbatim** by
  unit-test-agent, as the tag of the scenario;
- the **`Validates:` line** is the link the whole traceability chain runs on — without it nobody can
  compute "which rules have no case", so a scenario with no `Validates:` is not coverage of a rule;
- the steps stay **declarative**: the real `.feature` grammar is stricter and is authored once,
  downstream.

**Authoring is sequential, not shared.** manage-specs-agent writes the matrix during ingest, so the PO
approves it with the spec at GATE A. testing-agent then **audits and extends** it: it may add a row for
an uncovered rule and sharpen one that cannot be executed, but it may **not silently drop a row that
traces to a `BR`/`VR`** — that is a finding for manage-specs-agent, because the PO approved it.

`eng/verify-agents.py` counts scenarios with no `Validates:` line, so a new untraceable one is reported.

Keep the Spec Map current whenever a spec is added or renamed — manage-specs-agent routes through it
rather than globbing `Features/`, and it routes it **on everyone else's behalf**: the other agents ask it
for a Spec Bundle (its *MODE 4 — PROVIDE*) instead of reading the tree themselves. Self-routing the map
is their disclosed fallback, not the normal path.

## Naming conventions
- **Folder:** `PascalCase` + `Agent` suffix (e.g. `UsersSupportAgent`).
- **Agent `name`** (the `name:` in a `SKILL.md` / runnable agent frontmatter): `kebab-case`
  (e.g. `users-support-agent`).
- Reference other agents by that `name`, not the folder name.

## Runtime status
These are **specifications**, except the **ConnectorAgent** (a real MCP server) and the agents wired
to run — Claude Code subagents, plus the orchestrator that drives them:

| Agent | Registration | Manual | Command | Orchestrated as |
|---|---|---|---|---|
| **orchestrator-agent** | *(none — runs in the main session, see below)* | `OrchestratorAgent/SKILL.md` (+ `references/`) | `/tpd-orchestrate` | *is* the conductor |
| **manage-specs-agent** | `.claude/agents/manage-specs-agent.md` | `ManageSpecsAgent/SKILL.md` | `/tpd-specs` | Phase 1, Phase 1B |
| **manage-backlog-agent** | `.claude/agents/manage-backlog-agent.md` | `ManageBacklogAgent/SKILL.md` | `/tpd-backlog` | Phase 0 (classify a Defect), Phase 1A (decompose), Phases 1C & 7 (Status) |
| **development-agent** | `.claude/agents/development-agent.md` | `DevelopmentAgent/SKILL.md` | `/tpd-develop` | Phase 2a |
| **unit-test-agent** | `.claude/agents/unit-test-agent.md` | `UnitTestAgent/SKILL.md` | `/tpd-unit-test` | Phase 2b, + Phase 4's gap dispatches |
| **code-review-agent** | `.claude/agents/code-review-agent.md` | `CodeReviewAgent/SKILL.md` | `/tpd-review` | Phase 3 → **GATE C** |
| **testing-agent** | `.claude/agents/testing-agent.md` | `TestingAgent/SKILL.md` (+ `references/`) | `/tpd-testing` | Phase 4 |
| **observability-agent** | `.claude/agents/observability-agent.md` | `ObservabilityAgent/SKILL.md` | `/tpd-observability` | *not a phase* — the release watch opens after a run ends |
| **users-support-agent** | `.claude/agents/users-support-agent.md` | `UsersSupportAgent/SKILL.md` | `/tpd-support` | *not a phase* — user-triggered; what it files returns as a Defect at Phase 0 |
| **devops-pipeline-agent** | `.claude/agents/devops-pipeline-agent.md` | `DevOpsPipelineAgent/SKILL.md` (+ `references/`) | `/tpd-devops` | Phase 5 → **GATE D**, Phase 6 → **GATE E** |

Every agent in the suite is registered and runnable; `.claude/agents/` holds these registrations plus
`SETUP.md`, and the orchestrator is deliberately not among them, as explained below.

> **The orchestrator deliberately has no `.claude/agents/*.md` registration.** A Claude Code subagent
> cannot spawn another subagent, so an orchestrator registered as one could not dispatch
> manage-specs-agent or development-agent — it would silently do their work itself, which is exactly
> the failure it exists to prevent.
>
> `/tpd-orchestrate` therefore runs **in the main session**, where the Agent tool is available, and reads
> `OrchestratorAgent/SKILL.md` as its manual.
>
> **That same limit is why the spec-provider ladder has three tiers.** The consumer agents carry an `Agent`
> grant so they *can* call manage-specs-agent in Provide mode where nesting is supported. Where it is
> refused, tier 1 (the orchestrator pastes the bundle into the dispatch) is the path that runs, and tier 3
> (self-route the Spec Map, and say so) is the honest fallback for a direct `/tpd-develop`. A refused tier-2
> call is not an error to report; an undisclosed tier-3 read is.

**One run, end to end:** `/tpd-orchestrate <feature-id | backlog-item-id>` intakes the work item
(and anchors on a Feature or Backlog Item — no anchor, no traceability; a **Defect** is classified into
one of those by manage-backlog-agent first), dispatches **manage-specs-agent**, waits at **GATE A** for
the spec PR to be merged (approval state `Approved`, computed from git), has **manage-backlog-agent** decompose
that spec into Backlog Items if the Feature has none (**1A** — on the requester's go-ahead, and the one
sanctioned way a run's scope grows after intake), calls manage-specs-agent once more in **Provide** mode
for the Spec Bundle it pastes verbatim into every downstream dispatch (**Phase 1B**), moves the item's
Status to *ready* via manage-backlog-agent again (**1C** — the only agent granted `state`), then per
Backlog Item dispatches **development-agent** (`src/`) and **unit-test-agent**
(`tests/`), carrying every message across the seam between them, and verifies **GATE B** — build and
tests green — on its own run.

Then **code-review-agent** judges the branch
against the same bundle (**GATE C** — `Approve`, and the orchestrator never reviews it itself),
**testing-agent** audits the Scenario Matrix and names every coverage gap (each Reqnroll-shaped one
becoming a `/tpd-unit-test` dispatch), **devops-pipeline-agent** returns the PR-pipeline verdict
that no local build can stand in for (**GATE D** — pipeline green *and* the requester's
PR call), then the main deploy and each promotion (**GATE E** — the requester's call, per
environment), and **manage-backlog-agent** moves the Status to *done*. Every run ends in a record with a
row per phase and per gate, and rows are marked `Not run` rather than dropped. Run the specialists
directly with `/tpd-specs`, `/tpd-develop`, `/tpd-review`, `/tpd-devops` … when
you only want one phase.

Together they close the loop: users-support-agent turns a ticket into a *missing spec* or *drift*
finding and files a Defect, observability-agent does the same from production telemetry, Phase 0
classifies that Defect into an anchor, manage-specs-agent turns the finding into an actual spec, and
development-agent turns the approved spec into code — refusing to start when no approved spec covers the
item, which is what keeps the loop honest. `TpdTemplate.Agents.csproj` is a documentation-only project (no
compiled code).

## Verifying the suite — `eng/verify-agents.py`

The manuals that drive these agents drift like code does, so they are checked like code:

```bash
python eng/verify-agents.py --verbose
```

Stdlib-only, read-only, exit 1 on a finding. Each check is documented at the top of the script:

| Check | Catches |
|---|---|
| `links` | a relative markdown link pointing at nothing (template paths with `<placeholders>` skipped) |
| `registry` | a `SKILL.md` with no `.claude/agents` registration or vice versa, a name/filename mismatch, a missing `responsibility.md` — and an agent listed as a *deliberate* exception that has since been registered |
| `server` | a `connector` tool declared but not dispatched, dispatched but not declared, or dispatched with no handler |
| `tools` | an `mcp__connector__*` grant or mention naming a tool `connector_server.py` does not implement |
| `commands` | a slash command that neither names a registered subagent nor points at a real manual — i.e. one carrying its own workflow |
| `naming` | folder `PascalCase`+`Agent`, `name:` kebab-case, and the two agreeing |
| `phrases` | a claim that an agent cannot be run, about an agent that *is* registered |
| `specs` | a Scenario Matrix scenario with no `Validates:` line |
| `specmap` | a spec missing from the Spec Map, or a Map link to a deleted file |
| `counts` | a document quoting a stale number of `.feature` files |

`orchestrator-agent`'s missing registration is encoded as an intentional exception in
`NO_REGISTRATION`, with its reason — and the check inverts too: if it ever *gains* a registration,
that is reported, because the reason it has none would no longer hold.

CI: [`.azuredevops/agents-verify.yaml`](../.azuredevops/agents-verify.yaml), kept standalone so a docs
check never risks the product build. Creating the pipeline definition and attaching it as a branch policy
are **manual, one-time steps**, described in the file's header comment.

## To make another agent runnable

Follow the same two-file split:

1. write its **`SKILL.md`** in the agent's folder — frontmatter (`name`, `description`) + the full
   operating manual, using its `responsibility.md` as the design brief;
2. add a thin **`.claude/agents/<name>.md`** — frontmatter (`name`, `description`, `tools:` grants for
   the `connector` tools it needs) that points at that `SKILL.md` and holds no instructions of its own.

Keeping the instructions in exactly one place is deliberate: two copies of a workflow drift, and the
harness file is the one that must stay short. See [`.claude/agents/SETUP.md`](../.claude/agents/SETUP.md)
and [ConnectorAgent/SETUP.md](ConnectorAgent/SETUP.md).
