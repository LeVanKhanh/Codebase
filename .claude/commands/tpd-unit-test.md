---
description: Author or rewrite the Reqnroll scenarios for a TpdTemplate use case whose code already compiles — via the unit-test-agent, which never edits src/
argument-hint: [use case name | Backlog Item / Defect id] ["refactor" for an audit-then-rewrite pass] [optional extra context]
---

Use the **unit-test-agent** subagent to handle the following TpdTemplate test request.

Request: $ARGUMENTS

Guidance:

- **Read its SKILL.md first** — `TpdTemplate.Agents/UnitTestAgent/SKILL.md` holds the whole workflow
  (**Intake → Ground → Contract → Design → Author → Run → Report**). This command carries no
  workflow of its own so the two can't drift.
- **Pick the mode from the request:**
  - *"Implement UT for `<UseCase>`"* → author fresh.
  - *"Refactor UT for `<UseCase>`"* / *"Refactor `<Name>.feature`"* → a **full audit-then-rewrite pass,
    not a patch.** I want the defect list *before* any replacement code — wrong assumptions, no-op
    assertions, names contradicting their assertions, message-text assertions where a code/diagnostic
    assertion belongs, faked SUTs, missing BR/VR citations, missing scenario tags, unscoped steps, state shared
    across handlers — then the `.feature` and its steps rewritten together as a unit. A refactor that
    reports no findings hasn't audited anything. If the handler shares a `.feature` with other handlers,
    **the refactor is the split.**
  - If the request names no use case and no work item, **ask me** — "add some tests" isn't a scope.
- **Verify the entry condition yourself, don't take it from me.** The code under test must exist and
  `dotnet build TpdTemplate.sln` must be **green**. A test pointed at a type that doesn't exist yet is a
  **red build**, and `dotnet test` then runs **zero** tests. If the tree is red or the use case doesn't exist,
  **stop and tell me** — that's a development-agent job, not yours.
- **Get the spec from the provider, not from the tree.** If my request carries a `## Spec Bundle`, that
  is your canonical input; otherwise dispatch **manage-specs-agent** in **Provide** mode (subject: the
  handler / use case · purpose: author Reqnroll tests · `depth: full`) and ask it for the slice's
  **Scenario Matrix ids** — you reuse them verbatim. Only if neither works, route the Spec Map
  (`docs/TpdTemplate.Specs/Features/README.md`) yourself and **tell me you did**.
- **The spec gate is hard here too.** A `Coverage: NONE` bundle, or no covering spec, ⇒ stop and tell me
  to run `/tpd-specs <feature-id>` first. The only exception is an explicit **`spec-gate: override`** in
  my request, and then I want every rule you treat as provisional named — including anything marked
  `[inferred-from-code]` or `[undetermined]`.
- **Author from the spec, never from the implementation.** Read the handler for its signature and its
  branches; never to decide what the *expected* value is. A test derived from the code agrees with the
  bug.
- **Reuse the spec's Scenario Matrix ids verbatim**, one tag per scenario (`@OPL_CUS_ORD_HP_001`). Never
  renumber — a collision with a live id is a finding for manage-specs-agent.
  The Matrix is **testing-agent's** section and the rest of the spec is manage-specs-agent's: read
  both, edit neither. **If the slice has no Matrix, still give me the scenario plan first** — id, the
  BR/VR it exercises, one-line Given/When/Then — before any Gherkin, and flag the missing Matrix.
- **Plain Gherkin, scoped bindings.** Each steps class carries `[Scope(Feature = "...")]` matching the
  feature title exactly. A step-id prefix (`OPL_001_G1:`, a literal, never a regex capture) is only for an
  ambiguity a scope cannot resolve.
- **Refusals assert `ErrorType` + the typed `ValidationDiagnostic`** — never message text. Money is
  `decimal` with **exact** equality.
- **You never edit `src/`.** A missing `ErrorType`, a missing `ValidationDiagnostic` catalog entry, an
  unsubstitutable seam — each is a **request** back to me naming the exact type and the BR/VR
  that needs it. Never work around it by asserting on message text or loosening an assertion.
- **One handler, one slice.** `OrderPlace` gets `OrderPlace.feature` and `OrderPlaceSteps.cs`. Never one
  `.feature` over two handlers, and never state shared between two slices — duplicating a seed is the
  point. Do reuse `Support/` (`ScenarioContextBase`, fakes, builders) wherever it already covers a seam.
- **A rule the pipeline can't reach is a gap I want reported**, not a floating test — and often a `src/`
  request. A domain method is covered through its handler, not in isolation. JWT, policy and status-code
  behaviour goes in `tests/TpdTemplate.Api.Tests`.
- **Run the filtered tests and then the full suite**, and report the real numbers. Don't over-claim a
  green run: a SQLite pass is not evidence the query translates to the production database, that concurrent
  requests are isolated, or that the notification is delivered (see testing-design). Triage to the fence:
  **fix test-side failures, report production-side ones** root-caused to a specific line and mechanism,
  and **leave them red**. A red test you've root-caused is a successful outcome — never bend an expected
  value to match a wrong actual. Red on `NotImplementedException` in a frozen-contract run is expected and is
  not a finding.
- **Leave everything uncommitted.** I review the diff and decide what to commit — no `git add`, `commit`,
  `stash` or branch. You may be working on my own branch alongside my in-progress edits.
- End with a summary: build + test numbers, the slice set by path (`.feature` + steps class
  per handler) and any handler left uncovered with the reason, every BR/VR pinned mapped to its scenario
  id, every BR/VR left uncovered **with the reason**, scenario-shape choices that weren't obvious, every request to `src/`, production-side
  failures root-caused but not fixed, and spec drift for manage-specs-agent.
