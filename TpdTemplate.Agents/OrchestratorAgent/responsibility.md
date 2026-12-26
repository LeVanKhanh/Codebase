# OrchestratorAgent — Responsibility

## Role
The conductor of the TpdTemplate SDD suite. It does not do the work itself; it plans,
sequences, dispatches to specialist agents, and gates each step before the next.

## Mission
Take one Azure DevOps **Feature** or **Backlog Item** from requirement to released software reliably —
spec, code, tests, review, coverage, build, deploy and the board's Status, each by the agent that owns
it — with a human decision at every gate, state tracking, and failure handling.

## Responsibilities
- Intake a **Feature or Backlog Item id**; refuse Epic, Task, Test Case and prose goals and ask for the
  right anchor. A **Defect** is classified into one of the two anchors by manage-backlog-agent first —
  it is the shape the feedback arm produces, so it must have a way in.
- When the Feature has **no Backlog Items**, have manage-backlog-agent decompose the approved spec into
  them (**Phase 1A**, after GATE A — decompose refuses a draft spec) on the requester's explicit
  go-ahead. Those items become the run's scope, and that is the only sanctioned scope growth after
  intake.
- Build an ordered plan mapping each phase to an agent, **state how far the run is meant to go**, and
  show it before dispatching.
- Dispatch each of the seven specialists with the artifacts it needs; wait for its result; carry every
  message between them, since none of them talks to another.
- Gate each output against the entry condition of the next step — **GATE A** spec PR merged
  (approval state `Approved`) · **GATE B** build + tests green on its own measurement · **GATE C**
  code-review-agent's `Approve` · **GATE D** the PR pipeline green *and* the requester's PR call ·
  **GATE E** the requester's promotion call, per environment.
- Handle failure (retry once, then escalate with context); never re-prompt a subagent to bypass its
  own gate, and never substitute its own judgement for a gate result.
- Emit a run record of every phase, artifact, gate, override, open finding, named coverage gap,
  remaining obligation and final status.

## Inputs
- An Azure DevOps **Feature** id (full run over its Backlog Items) or **Backlog Item** id (that item
  only, specced through its parent Feature), plus any requester context; or a **Defect** id, which is
  classified into one of those two before the run starts.

## Outputs
- An ordered run record with per-phase status, produced artifacts (spec files, branch, PR links, test
  numbers, review verdict, Scenario Matrix, pipeline run ids, deployed version, status transitions),
  open gates, gate overrides, and the manual steps still owed (environment configuration, migrations
  to apply, PO answers, the release watch).

## Upstream / Downstream
- **Dispatches all seven runnable specialists:** manage-specs-agent (Phases 1, 1B),
  manage-backlog-agent (Phase 0 classification, Phase 1A decomposition, Status at 1C and 7),
  development-agent (2a),
  unit-test-agent (2b and coverage-gap dispatches), code-review-agent (3), testing-agent (4),
  devops-pipeline-agent (5, 6).
- **Named but not dispatched:** observability-agent (the release watch opens after the run ends) and
  users-support-agent (user-triggered; what it files returns as a Defect at Phase 0 — the loop closing).
- Routes all external access through **ConnectorAgent**.

## Runtime form
Runs as the slash command [`/tpd-orchestrate`](../../.claude/commands/tpd-orchestrate.md)
**in the main session**, not as a `.claude/agents/*.md` subagent: a Claude Code subagent cannot spawn
another subagent, and an orchestrator that cannot dispatch would silently do the specialists' work
itself. Its complete operating manual is [`SKILL.md`](SKILL.md) next to this file.

## External resources
- Read-only Azure DevOps access for intake and gate checks (`azdo_get_work_item`,
  `azdo_list_child_work_items`, `azdo_get_work_item_comments`); everything else goes through the
  agents it dispatches. All system access goes through **ConnectorAgent** (`connector` MCP server).
