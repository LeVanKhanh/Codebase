---
description: Implement an Azure DevOps Backlog Item (or Feature) against its approved TpdTemplate spec and the TpdTemplate.Architecture conventions — via the development-agent
argument-hint: [Backlog Item id | Feature id] [optional extra context or constraints]
---

Use the **development-agent** subagent to implement the following TpdTemplate work item.

Request: $ARGUMENTS

Guidance:
- **Always implement within the scope of the id I gave you.** Resolve its `work_item_type` first and
  tell me the scope you resolved before writing code:
  - a **Backlog Item** id (User Story, Bug, Defect, Task) → **that item only** — not its siblings, not
    the rest of its parent Feature, however related they look;
  - a **Feature** id → the items under that Feature; enumerate them and **confirm the set with me
    first**, because that is many items and many commits;
  - anything else → ask me.
  A sibling item that must change for this one to work is a **dependency to report**, not scope to
  absorb.
- **Follow the six steps in its SKILL.md** — Intake → Ground → Design → Shape → Build → Deliver. The
  order matters: grounding in the spec and the architecture happens *before* any code is written.
- **Restate the acceptance criteria first.** They are the definition of done, and I want to see them
  echoed back before implementation starts. If the item has none, ask me rather than inventing them.
- **Get the spec from the provider, not from the tree.** manage-specs-agent owns
  `docs/TpdTemplate.Specs` and serves it: if my request carries a `## Spec Bundle`, that is your
  canonical input; otherwise dispatch **manage-specs-agent** in **Provide** mode (subject: this item
  and the behaviour it asks for · purpose: implement · `depth: full`). Only if neither works, route
  the Spec Map (`docs/TpdTemplate.Specs/Features/README.md`) and its dependency graph yourself — and
  **tell me you did**. Either way, say which tier fed you before you write code.
- **The spec gate is hard.** One item can touch more than one spec — a bundle names the ripple set,
  and self-routed you check the graph yourself. If no spec covers the behaviour, or its approval state
  isn't `Approved` (merged to `main` — spec files carry no status line), **stop and tell me** to run `/tpd-specs <feature-id>` first. The only
  exception is a defect fix on shipping behaviour with a thin spec — proceed, but list every BR/VR
  inferred from the code so the gap can be closed.
- **Design from `docs/TpdTemplate.Architecture`, not from memory.** Run the README's decision tree and
  open every document it selects; read code only to confirm a member exists or for a shape no
  document covers.
- **Non-negotiables** (flag any you cannot satisfy instead of working around them):
  - dependencies point inward — Application never references Infrastructure; ports live in
    `Application/Abstractions` (`IUnitOfWork`, `IExternalServiceProvider`, `IStorageServiceProvider`);
  - one use case, one file — nested DTOs and mapping, no `Dto/` or `Mapper/` folders;
  - every refusal has an `ErrorType`, and a 422 that quotes a number carries a `ValidationDiagnostic`,
    catalog entry included;
  - **a new endpoint states its policy** — authenticated by default, `Policies.Admin`, or anonymous with
    a reason; surface route + verb + policy explicitly;
  - **a schema change ships its EF migration** in the same change.
- **You don't write the tests.** Every unit test, `.feature` and step definition is authored by
  **unit-test-agent** (`/tpd-unit-test`), which owns the whole test convention and cannot edit
  `src/`. What I want from you instead: a use case that is *testable* (dependencies behind ports,
  every refusal carrying an `ErrorType`, and its `ValidationDiagnostic` catalog entry when it quotes a
  number), and an explicit list of **which BR/VR only a scenario through the mediator can pin** — a
  refusal from a nested `Validator` is invisible to a direct handler call. If I hand you an *"Implement UT"* / *"Refactor UT"* request, hand it back.
- **Fix what its tests find; never ask for one to be weakened.** A production-side failure comes to you
  root-caused to a file, method, line and mechanism. Fix the code — loosening an assertion or bending an
  expected value defeats the point of a separate test author.
- **Run `dotnet build` and `dotnet test` before reporting.** You run them to see the state of the suite,
  not to author it. Report failures with the real output — never describe a change as done on a red build.
- **You and unit-test-agent never talk directly.** Tell *me* what you need and what you changed; I own the
  handshake.
- **Stay in scope.** Anything else you notice goes in the summary as a separate finding, not in the
  diff.
- **Confirm with me before pushing a branch or opening the PR.** The PR merge is the approval gate.
- End with a summary: what was built, which spec BR/VR it satisfies, test results with real numbers,
  any migration / configuration step I still owe, spec drift found for manage-specs-agent,
  out-of-scope findings, and the PR link once opened.
