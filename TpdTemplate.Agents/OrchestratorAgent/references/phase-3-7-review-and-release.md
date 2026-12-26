# PHASES 3–7 — Review, coverage, build, deploy, board close

**Read this once GATE B is closed for an item** — the build and the tests are green on your own run and
the item is ready to be judged by someone other than the two agents that built it. A spec-only run and a
run stopped at GATE A or GATE B never reach these phases, which is why their detail lives here rather
than in `SKILL.md`.

Five dispatches, four of them to agents Phase 2 never touches:

| | Phase | Agent | Owns | Manual |
|---|---|---|---|---|
| **3** | Review | code-review-agent | the **verdict** on the diff — spec fidelity, correctness, security, conventions, tests | [`../../CodeReviewAgent/SKILL.md`](../../CodeReviewAgent/SKILL.md) |
| **4** | Coverage | testing-agent | *which* scenarios must exist (Scenario Matrix, ADO Test Plans) and release-readiness against the live API | [`../../TestingAgent/SKILL.md`](../../TestingAgent/SKILL.md) |
| **5** | Build | devops-pipeline-agent | the **PR validation run** — the build half of GATE B/D, with run id and log evidence | [`../../DevOpsPipelineAgent/SKILL.md`](../../DevOpsPipelineAgent/SKILL.md) |
| **6** | Deploy | devops-pipeline-agent | main build/deploy, and what each environment is waiting on | same |
| **7** | Board | manage-backlog-agent | the item's **Status** — the only agent granted `state`/`reason` | [`../../ManageBacklogAgent/SKILL.md`](../../ManageBacklogAgent/SKILL.md) |

**None of these agents talks to another.** Same rule as Phase 2's seam, and now four ways to drop a
message instead of one: a review finding reaches development-agent only if you carry it, a coverage gap
reaches unit-test-agent only if you carry it, and a red pipeline reaches whichever of the two owns it
only if you triage the handover.

---

## PHASE 3 — REVIEW (code-review-agent) → GATE C

**A change that nothing reviewed is not done, whatever Phase 2 reported.** development-agent wrote the
code and unit-test-agent wrote the tests from the same spec; neither is a second pair of eyes on the
other, and neither is a second pair of eyes on itself. Phase 3 is the first step in the run whose output
is a *judgement* rather than an artifact.

**Dispatch it on the branch, not on the working tree**, once the item's branch exists. A working-tree
review (`no argument`) mixes in anything else uncommitted and is the wrong target in an orchestrated run.

> Review Azure DevOps Backlog Item `<item-id>` (Feature `<feature-id>`) on branch `<branch>`.
> `<the Spec Bundle from Phase 1B, pasted verbatim — the whole `## Spec Bundle` block>`
> `<any provenance caveat, PO answer, or `spec-gate: override` from Phase 1 — verbatim>`
> Build and tests are green on my own run as of `<timestamp>`: `<the real dotnet build / dotnet test
> output lines>`. The tests were authored by unit-test-agent from this same bundle, so judge whether
> they actually pin the BR/VR — do not assume coverage from their existence.
> Return the verdict and the findings. **Change nothing** — I route every finding to the agent that owns
> the file.

**What you must capture from its result:**

- the **verdict** — `Approve` or `Request changes` — and the counts by severity;
- every **blocker** and **major**, each with its file, line and the `BR`/`VR` or architecture document
  it violates. **These are yours to route**, one dispatch per owning agent;
- **which findings are `src/`** (development-agent) and **which are `tests/`** (unit-test-agent) — the
  reviewer names the file, you name the owner;
- **minors / nits** — they do not block, and they still belong in the run record so they are not
  rediscovered next sprint;
- **coverage claims it could not check** — a rule it believes untested. That is Phase 4's input, not a
  finding you can close here;
- **spec drift** it found → feeds back to manage-specs-agent.

### GATE C — the review gate

- **`Request changes` stops the item.** It does not "stop the run" — you route the findings, get the
  fix, **re-verify the build and tests yourself**, and dispatch a **re-review of the same branch**
  naming what changed. Then GATE C is judged again on the new verdict.
- **You never overrule the verdict, and you never soften a finding to move on.** If the requester
  decides to ship over a blocker, that is their override: state the blocker in one sentence, record it
  verbatim in the run record, and proceed as instructed.
- **You never review the change yourself.** You have read the whole run and you are the least
  independent reader in it. If code-review-agent cannot be dispatched, say so and leave GATE C
  **not evaluated** — an unreviewed change reported as unreviewed is honest; an orchestrator's opinion
  presented as a review is not.
- **A re-review after a fix is a new dispatch, not a re-read of the old report.** The old report
  described a tree that no longer exists.

---

## PHASE 4 — COVERAGE (testing-agent)

Two of its three workflows apply to an orchestrated item, and they run in this order:

| | Workflow | Dispatch when | Produces |
|---|---|---|---|
| **4a** | **A — test design** | always | the spec's `## Scenario Matrix (Tester input)`, ADO Test Plan/Suite, and the **named gap list** |
| **4b** | **B — release-readiness** | the item is heading for a deploy | a verdict on the item against the **live** TpdTemplate API |
| — | **C — E2E UI** | only on the requester's explicit ask (`E2E <feature>`) | a browser-driven run against a deployed environment — **not** part of a default run |

> **Why Phase 4 is an audit, and why that is the right order here.** The Scenario Matrix is **spec
> content, authored at Phase 1 by manage-specs-agent** — every slice carries one, and it is part of
> what the PO approves at GATE A. So it reaches 2b inside the Phase 1B Spec Bundle: **unit-test-agent
> already has a brief**, and Phase 4 is not supplying one late. testing-agent's job here is to **audit
> that matrix against the BR/VR and against what 2b actually authored**, extend it where a rule has no
> row, and name every gap.
>
> That makes the ordering deliberate rather than a compromise: coverage is designed *with* the spec, and
> audited *after* the code, by a different agent than the one that wrote the tests. What Phase 4 must
> never do is silently *replace* the approved matrix — a row tracing to a `BR`/`VR` cannot be dropped
> without being reported as a gap, because the PO approved that row at GATE A.
>
> **If a slice genuinely has no matrix**, that is a Phase 1 defect, not something Phase 4 papers over:
> say so, and route it to manage-specs-agent. A spec with no matrix is unfinished by that agent's own
> rule.

**4a — the design dispatch:**

> Design the test coverage for Azure DevOps Backlog Item `<item-id>` (Feature `<feature-id>`) —
> Workflow A.
> `<the Spec Bundle from Phase 1B, pasted verbatim>`
> unit-test-agent has already authored Reqnroll coverage for this item from this same bundle:
> `<the BR/VR it reported as pinned, and the ones it reported left uncovered with its reasons —
> verbatim>`. Audit that against the BR/VR, write the Scenario Matrix, and **name every gap**.
> Authoring `.feature` code is not yours — hand me the candidates and I dispatch unit-test-agent.

**What you must capture:** the Scenario Matrix path, the Test Plan/Suite ids, **every named gap**, and
which gaps it hands back as Reqnroll candidates.

**Route the gaps, do not file them.** Each Reqnroll candidate is a `/tpd-unit-test` dispatch you
own — and if it is a gap only a live-system or E2E run can cover, say so and leave it named. A gap list
that ends in the run record and nowhere else is the failure mode this phase exists to prevent.

**4b — the readiness dispatch** is Workflow B on the item id, and it needs a deployed environment to
measure against; if nothing is deployed yet it runs after Phase 6, not before. Its verdict is evidence for
the requester's promotion call at GATE E — it is not itself a gate.

---

## PHASE 5 — BUILD (devops-pipeline-agent) → the build half of GATE B/D

Your own `dotnet build` proves the tree compiles on your machine. It does **not** prove the PR
validation pipeline ([`tpdtemplate-api-pullrequest.yaml`](../../../.azuredevops/tpdtemplate-api-pullrequest.yaml))
is green, and it says nothing about a static-analysis quality gate if that pipeline runs one.

Dispatch **Workflow G** — the service that exists for exactly this call:

> Build-gate service for Azure DevOps Backlog Item `<item-id>` — Workflow G. This closes the build
> half of my **GATE D**; my GATE B was the local build below, which is not yours to supply.
> Branch `<branch>`, PR `<pr-id, if one is open>`. code-review-agent returned `<verdict>` on this
> branch at `<timestamp>`. Local build and tests are green on my own run: `<real output>`.
> Return the run id, the URL, the stage results, the quality-gate status (or "none configured"), and a plain
> **gate satisfied / not satisfied**.

**What you must capture:** the **run id and web URL**, the per-stage result, the **quality-gate
status**, and the verdict sentence. If it reports *in progress* or *no run found*, that is neither green
nor red — carry that word, do not resolve it into one.

**Its verdict is the build half only.** The other half of GATE B/D is the requester's own call on the
PR, and devops-pipeline-agent says so itself. Never report "GATE satisfied" off a green pipeline alone.

**A red run gets one owner, and the handover is yours.** It triages to a single name —
development-agent for a compile error or a quality-gate finding, unit-test-agent for a failing scenario,
itself only for a genuine pipeline/template misconfiguration. Relay it with the log evidence intact,
get the fix, and **re-dispatch Workflow A/G for a new run**. A previous run's result never describes a
tree that has been fixed since.

**Never queue anything without the requester's confirmation in the same conversation**, and never
without an explicit branch — that is the agent's own rule and it binds your dispatch too. One
confirmation covers one run.

---

## PHASE 6 — DEPLOY (devops-pipeline-agent) → GATE E per environment

Only after the item is merged. Two workflows:

- **C — build & deploy**: queue the pipeline behind
  [`tpdtemplate-api.yaml`](../../../.azuredevops/tpdtemplate-api.yaml) on `main` (the agent resolves its
  id with `azdo_list_pipelines`). Requires the requester's explicit confirmation, quoted back.
- **D — environment status**: what is on DEV / STAGING / PROD, and what a promotion is waiting on.
  Note the known limit honestly: **approvals are not exposed to the connector**, so a stage waiting on an
  approver is reported as *waiting*, with no name attached. Do not name an approver the agent cannot see.

> Deploy Azure DevOps Backlog Item `<item-id>`: `<queue the main build/deploy on main | report
> what is on <env> and what the promotion is waiting on>`.
> The requester confirmed this run in these words: "`<their confirmation, verbatim>`".

**GATE E — the promotion gate.** One per environment, and **each one is the requester's call, never
yours.** PROD is read-only to devops-pipeline-agent except a deploy or rollback a human explicitly
approved. Capture the run id, the version that landed, and the environment — a deploy with no version
recorded is a deploy nobody can roll back.

**Rollback** (Workflow E) is the same shape and the same rule: the requester decides, you relay, the
agent drives it to the last known-good run.

---

## PHASE 7 — BOARD (manage-backlog-agent)

**manage-backlog-agent is the only agent in the suite granted `state`/`reason` writes.** If it is never
dispatched, an orchestrated run leaves the board exactly where it found it — the code ships and the item
still reads `New`. That is the single most visible way a run lies about itself.

Dispatch it at each stage transition, not once at the end:

| After | Intent to pass it |
|---|---|
| GATE A opens (spec approved) | **ready** |
| Phase 2a starts | **in progress** |
| GATE B closes (build + tests green) | **fixed, awaiting test** |
| Phase 4b / GATE E — verified and released | **done** |

> Set the status of Azure DevOps Backlog Item `<item-id>` — intent: **`<ready | in progress | fixed,
> awaiting test | done>`**.
> What just happened: `<the phase, the agent, and the evidence — spec approval state and PR, or the real build
> and test output, or the review verdict and the deployed run id>`.

**Pass the intent, never a state name.** The legal words come from the project's process template and the
item's current state — that agent reads them and maps them, and it is explicitly forbidden from guessing.
An orchestrator that hands it `Resolved` has made exactly the guess the split prevents.

**Capture the transition as `<from> → <to>`** as it reports it, and put it in the run record. If it
reports a rejected transition, that is a board-workflow fact, not a failure of the phase — record the
current state and what it asked.

**Its other modes belong to earlier phases, not here.** `classify` on a Defect is Phase 0 intake;
`decompose` is **Phase 1A**, and only when the Feature had no items; `groom` is never part of a single
item's run at all.

---

## What genuinely remains manual

Everything above is a dispatch. These two are not, and they belong in the run record every time:

| Step | Agent | Why it is not in the flow |
|---|---|---|
| Watch the release window | observability-agent | It is time-based, not run-based — the window opens after the deploy this run ends with. `/tpd-observability release watch` |
| Post-release tickets | users-support-agent | Triggered by a user, not by a run. `/tpd-support <ticket-id>` |

And the obligations no agent can discharge for the requester: **environment configuration and secrets**,
**applying the EF migration** to each environment, and **unanswered PO questions**.
