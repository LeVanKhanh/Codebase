# PHASE 2 — Develop (two agents, and you own the seam between them)

**Read this once GATE A is open and code work begins.** A spec-only orchestration never reaches this
phase, which is why it lives here rather than in `SKILL.md`.

Phase 2 runs as **two dispatches per Backlog Item** — development-agent owns `src/**`, unit-test-agent
owns `tests/**`, and **neither talks to the other**. You are the only channel between them, and that
handshake is this phase's real work: skip it and unit-test-agent silently blocks on a missing
`ErrorType` while development-agent reports the item done.

Once GATE A is open, Phase 2 runs as **two dispatches per Backlog Item**, because code and tests are
owned by different agents:

| | Agent | Owns | Manual |
|---|---|---|---|
| **2a — code** | development-agent | `src/**` — use case, validators, refusals, controller, notifications | [`../../DevelopmentAgent/SKILL.md`](../../DevelopmentAgent/SKILL.md) |
| **2b — tests** | unit-test-agent | `tests/**` — one `.feature` + `Steps.cs` per handler, and the conventions for all of it | [`../../UnitTestAgent/SKILL.md`](../../UnitTestAgent/SKILL.md) |

**One dispatch per Backlog Item per track**, in dependency order (an item that creates a use case before
the item that extends it). Do not batch several items into one dispatch: the branch, the PR and the
acceptance criteria are per item.

### 2a — the code dispatch

> Implement Azure DevOps Backlog Item `<item-id>` (Feature `<feature-id>`).
> `<the Spec Bundle from Phase 1B, pasted verbatim — the whole `## Spec Bundle` block>`
> `<any provenance caveat or PO answer from Phase 1>`.
> You do **not** author the tests — unit-test-agent does, and I dispatch it. Make the use case testable
> and tell me which BR/VR only a Reqnroll scenario can pin. Confirm with the requester before pushing a
> branch or opening the PR.

**What you must capture from its result:**

- the **branch** and the **PR link**;
- the **`dotnet build`** result with real output — a red build blocks 2b entirely;
- the **contract surface** — the `Command` shape, the nested `Result`, the `Handler` signature, the
  `Validator` name, and every `ErrorType` + diagnostic added.
  **You pass this to 2b verbatim**; anything you leave out, the test author guesses wrong;
- **which BR/VR only a scenario can pin** (a refusal raised by a nested `Validator`) — 2b needs this to
  choose each rule's scenario shape;
- **the handler list, one per action** — 2b produces one `.feature`/`Steps.cs` pair per handler, so an
  action you merged into an existing handler silently removes a slice;
- **the authorization policy of every new endpoint** — the default (any authenticated user) or
  `[Authorize(Policy = Policies.Admin)]`, stated explicitly, so the reviewer can judge it against the spec;
- **⚠ EF migration** and **⚠ new configuration or secrets** — a migration has to be applied and a setting
  provided in every environment; a run record that omits them ships code that fails on first use;
- **spec drift** it found → feeds back to manage-specs-agent;
- **out-of-scope findings**.

### 2b — the test dispatch

Dispatch only once 2a's **build is green** — verify the output yourself, do not infer it from a summary. A
test pointed at a type that does not compile is a red *build*, and `dotnet test` then runs **zero** tests
across every feature file.

> **Measure the gate now; never reuse an earlier measurement.** Run `dotnet build` *at the moment you
> decide*, on the tree as it stands. A baseline you took before Phase 2 — or before a restore, a package
> cache fill, a network change or a partial 2a — is **evidence about a tree that no longer exists**.
> Carrying a stale red forward blocks a track that could have run; carrying a stale green forward is
> worse. Both are the same error: reporting a measurement as if it were a state.

> Author the tests for Azure DevOps Backlog Item `<item-id>` (Feature `<feature-id>`).
> `<the same Spec Bundle from Phase 1B, pasted verbatim — its Scenario Matrix section is the id list
> you would otherwise have to restate>`
> The contract is frozen and compiling:
> `<contract surface from 2a, verbatim>`. `<which BR/VR only a scenario can pin>`.
> Work from the spec, not from the implementation. Report anything you need from `src/` to me — do not
> contact development-agent.

**What you must capture from its result:**

- the **`dotnet test`** numbers, real output — this is what GATE B is judged on;
- the **BR/VR each test pins**, and any **left uncovered with its reason**;
- every **request to `src/`** — a missing `ErrorType`, diagnostic entry or constructor overload. **These
  are yours to relay to 2a**;
- **production-side failures it root-caused** — file, method, line, mechanism. It leaves these red by
  design and cannot fix them; they go to development-agent;
- **spec drift**, and the **defect list** if it ran a Refactor mode.

### The code ↔ test handshake — your job, not theirs

Each of these crosses the seam, and each one is a message you carry:

| Event | What you do |
|---|---|
| **2a's build goes green** | dispatch 2b, with the contract surface verbatim |
| **2b needs something from `src/`** (an `ErrorType`, a diagnostic entry, an overload) | relay it to development-agent as its own small dispatch, get a green build, then tell 2b to resume. **Never let 2b work around it** — a message-text assertion or a loosened check is the cost |
| **2a changes a signature after 2b started** | **stop-and-resync.** Pause both, let 2a land it, verify the build, then re-brief 2b with the new shape. Announce it — silent signature drift wastes both tracks |
| **2b root-causes a production defect** | route it to development-agent with the root cause intact. **Never ask 2b to make it green** — that is the one move that makes an independent test author worthless |
| **2a dies mid-run, or returns nothing usable** | **Do not treat "no report" as "no progress".** Inventory the tree yourself (`git status --porcelain`, and the spec's `Code Files` list), then re-measure the build. Partial work plus a green build can still open 2b for the handlers that exist — a missing *controller* does not block 2b, which dispatches through the mediator, not HTTP. Reconstruct the contract surface from what landed, say in the 2b dispatch that 2a never reported, and name what is still missing |
| **Both tracks report done** | run the final verification yourself (below) before GATE B |

Two things you must not do: **never ask unit-test-agent to edit `src/`** (it will refuse, correctly), and
**never ask development-agent to write a test** (it will hand it back). If a task seems to need both, it
needs two dispatches and you sequence them.

### Final verification before GATE B

Neither track may declare the item done on its own half. Confirm the whole thing yourself:

```bash
dotnet build TpdTemplate.sln
```

```bash
dotnet test TpdTemplate.sln
```

That runs both suites: `tests/TpdTemplate.Application.Tests` (the Reqnroll scenarios) and
`tests/TpdTemplate.Api.Tests` (JWT checks, status mapping, layering). The layering tests failing is a
development-agent finding, never a test to relax.

**Red build or red tests ⇒ the item is not done**, whatever either summary said. Triage which side owns
each failure — production-side to development-agent, test-side to unit-test-agent — and dispatch the fix
to the agent that owns that file. Never split the difference by weakening a test.

### When to run 2b at all, and when to run it alone

| Situation | How |
|---|---|
| A **new use case** | 2a then 2b, sequentially. 2b cannot start before the types compile — that is a C# fact, not a preference |
| A **large** item where the requester wants code and tests overlapping | 2a to a **frozen contract** (handler body `throw new NotImplementedException()`, build green), then 2a's body ∥ 2b, then final verification. Red on `NotImplementedException` is 2b's expected state, not a finding. The contract phase is most of the work on a greenfield item, so expect a modest gain |
| **"Implement UT" / "Refactor UT for `<UseCase>`" / "Refactor `<Name>.feature`"** on already-shipped code | **2b alone**, no 2a, no contract phase — the types already compile. Dispatch unit-test-agent directly (`/tpd-unit-test`), in parallel with anything else running |

**If either agent refuses on its spec gate** ("no approved spec covers this"), that is your Phase 1 or
GATE A being wrong, not a defect in the agent. Stop, report which of the two failed, and re-run Phase 1 —
never re-prompt it to bypass its own gate.

### GATE B — the code gate

- **Red build or red tests ⇒ the item is not done.** Report the real output. Do not move to the next
  item as if it passed.
- **Judge it on your own verification run, not on either agent's summary.** Neither track sees the whole
  item: development-agent does not author the tests, and unit-test-agent cannot fix the code.
- **A red test that unit-test-agent root-caused to production code is a blocked item, not a failed test.**
  It stays red until development-agent fixes the code. Never close the gate by weakening it.
- The **push and the PR are the requester's call** — development-agent asks; you relay, you do not
  answer on their behalf.
- Only after GATE B for item *N* do you dispatch item *N+1*, unless the items are genuinely
  independent and the requester agreed to run them together.
- **GATE B is the *local* measurement, and it is not the last gate.** devops-pipeline-agent calls its
  own pipeline verdict "the build half of GATE B"; that verdict belongs to **GATE D** in Phase 5.
  A green tree here is what makes a review worth dispatching — it is not evidence about any pipeline.

### When GATE B closes

**The item is not done. It is reviewable.** Dispatch manage-backlog-agent with the intent
**fixed, awaiting test**, then move to Phase 3 —
[`phase-3-7-review-and-release.md`](phase-3-7-review-and-release.md): review (GATE C), coverage, build
(GATE D), deploy (GATE E), and the Status moved to **done**. A run that reports `Completed` here, with
the change unreviewed and the board untouched, has skipped five of its phases.

