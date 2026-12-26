# STEP 4 — Design the slice set

**Read this when you reach STEP 4 in `SKILL.md`** — before writing any Gherkin. It carries the
"Refactor UT" audit contract, what to read first, the scenario shapes, the test host, the assertion
rules, the pre-flight checklist and the `src/`-request protocol.

## Contents

| Section | Read it when |
|---|---|
| Trigger phrase: "Implement UT" / "Refactor UT" | deciding how much of an existing slice to rewrite |
| 4.0 — Read before you write anything | at the start of every slice |
| 4.1 — Choose the scenario shape for each rule | turning a BR/VR into scenarios |
| 4.2 — The test host and the slice's own state | settling a slice's test infrastructure |
| 4.3 — The assertion rules | authoring any Given/When/Then (also applies in STEP 5) |
| 4.4 — Verify the test set before you run it | the pre-flight checklist, before `dotnet test` |
| Anti-patterns | reviewing your own slice |
| 4.5 — When a test needs something from `src/` | a type, member or diagnostic is missing |

### Trigger phrase: "Implement UT" / "Refactor UT for `<UseCase>`"

*"Implement UT"* means: build the slice(s) for the use case named in the request, running 4.0 → STEP 7 in
order.

*"Refactor UT"* means a **full audit-then-rewrite pass, not a patch**:

1. **Look into the current expectation first.** Read the existing `.feature` and its steps class in full,
   then re-verify them against the spec slice's *current* BR/VR as if authoring fresh. Do not assume an
   existing test is correct because it is green. Check: does every scenario cite a real rule; does the
   step dispatch the **real** handler through the mediator or has it drifted into re-implementing the
   rule; do the titles match what their `Then` steps assert; was any expected value bent to match a wrong
   output; is every scenario tagged with its id; is anything stale, contradictory, duplicated or a no-op.
2. **Report every defect as an explicit finding before writing replacement code** — wrong assumption,
   no-op assertion (a step that cannot fail), title contradicting its assertion, message-text assertion
   where a code/diagnostic assertion belongs, faked SUT, missing BR/VR citation, a missing scenario tag,
   an unscoped steps class, state shared across two handlers.
3. **Adjust the whole slice, not a patch.** Rewrite the `.feature` and its steps together as a unit. Carry
   over the scenarios that are still correct, fix or merge the ones that are not, and bring the slice up
   to the vertical-slice contract even if the request named only one defect.
4. **A feature-wide `.feature` in scope gets split.** If the handler shares a `.feature` with other
   handlers, the refactor *is* the split: one pair per handler, scenarios distributed by owning handler,
   ids carried over verbatim.
5. Continue with STEP 6–STEP 7 (run, triage, root-cause, report) as usual.

### 4.0 — Read before you write anything

- **STEPS 2 and 3 are done**: the spec is resolved and `Approved` — or carries a declared
  `spec-gate: override` — the code under test exists, and the solution build is **green**. Under an
  override the tests are written exactly the same way, but they pin **provisional** rules, so name which.
- **Read [testing-design](../../../docs/TpdTemplate.Architecture/ArchitectureDesign/testing-design.md)**:
  it says which layer proves what, and what each one cannot prove.
- **Read a reference pair together**: `Features/Orders/OrderPlace.feature` and
  `Steps/Orders/OrderPlaceSteps.cs` under `tests/TpdTemplate.Application.Tests/`. Match their header,
  tagging, scoping and step style.
- **Read `Support/` before faking anything**: `ScenarioContextBase` and the existing fakes and builders.
  **If one exists, use it**; if a new outside seam needs a fake, add it there so the next slice finds it.
- If the request names a **backlog item or Defect**, read its description *and* its Discussion thread
  (`azdo_get_work_item`, `azdo_get_work_item_comments`) — either can carry an edge case or a PO reply
  the spec has not absorbed yet.

### 4.1 — Choose the scenario shape for each rule

Every use-case rule is pinned by a scenario in the owning handler's `.feature`, dispatched through the
real mediator, because that is the only path on which the nested `Validator`s, domain events and change
history actually run. What you choose per rule is the **scenario shape**:

| The rule is… | Shape in the `.feature` | Class code |
|---|---|---|
| the nominal outcome of the action | one `Scenario` per distinct outcome; assert the persisted state and the returned result | `HP` |
| a calculation or boundary (order total, the price in force on a date, stock exactly equal to the quantity) | one `Scenario Outline` with an `Examples` row per boundary value, driven **through the handler** | `EC` |
| an input refusal (required, max length, quantity ≤ 0) | `Scenario Outline` over the field set, one `Examples` row per field | `FV` |
| an ownership or role refusal | one `Scenario` per refusal reason, plus the allowed counterpart | `PM` |
| a business-rule refusal (insufficient stock, `Cancelled` → `Confirmed`) | one `Scenario` per refused case, asserting `ErrorType` + typed diagnostic | `BR` |
| a target that does not exist | one `Scenario` asserting the 404 error code | `NF` |
| a post-commit notification | one `Scenario`: sent after success, absent after a refusal | `NT` |
| an external service, up and down | one `Scenario` per outcome, through the fake provider | `IN` |
| degenerate stored data (a product with no price in force) | one `Scenario` | `EX` |
| a side effect (stock restored, notification queued, history row written, previous price closed) | a `Then` step on the scenario that causes it — not a scenario of its own | — |

A rule with both a computed value **and** a pipeline refusal owes **both** — an `Examples` row for the
computation and a scenario for the refusal. Neither substitutes for the other.

**A domain method is not its own slice.** The rule "a new price closes the previous version" lives on the
`Product` aggregate; it is covered through the handler that calls it — in `ProductPriceSchedule.feature`.

> **When the pipeline genuinely cannot reach a rule**, that is **not** licence to write a floating test. It
> is a **gap for the report** (and often a `src/` request, see 4.5): name the rule, name why no scenario
> can reach it, and leave it uncovered. A rule about the HTTP edge — a 401, a policy, a status code — is
> reachable, just not here: it belongs in `tests/TpdTemplate.Api.Tests`.

### 4.2 — The test host and the slice's own state

`ScenarioContextBase` (`tests/TpdTemplate.Application.Tests/Support`) builds the real DI container, the
real validators and the real mediator over an **in-memory SQLite** database, fresh for each scenario. Read
the class for its exact members before using them, then hold to these rules:

- **Do not bypass or re-create it.** No second container, no shared database file, no static state — a
  fresh database per scenario is what makes scenarios independent for free.
- **The connection owns the database.** In-memory SQLite lives as long as its open connection; the host
  opens and disposes it. Never open your own.
- **SQLite is relational, so seeds must be valid.** Foreign keys and unique indexes are enforced: an
  `OrderLine` needs its `Product`, which needs its `Category`. A constraint failure in a `Given` is a
  test-side bug.
- **Rows a scenario needs are seeded in its `Given`s**, or in the `Background` when every scenario in the
  file needs them. The host carries nothing specific to one use case.
- **Read back through a clean change tracker.** An assertion on an entity still tracked from the act phase
  proves the object was mutated, not that it was saved.
- **The caller is set through the fake `ICurrentUser`** — customer or admin. A slice whose scenarios span
  personas sets it per scenario, in a `Given`.
- **The clock is the fake `IDateTimeProvider`.** Fix it in a `Given`; never depend on today.
- **State shared between the steps of one scenario** — the request being built, the result, the captured
  exception — belongs to this slice's steps class alone. Reqnroll creates it per scenario and disposes it.

### 4.3 — The assertion rules — they apply in every step you write

- **Dispatch the real production class through the real pipeline.** The `When` builds the real command and
  sends it through the mediator so the nested validators run. **A direct `Handler.Handle(...)` call
  bypasses validation entirely.** Faking the SUT itself, or re-implementing its rule in LINQ inside a
  step, tests the test, not the product. **If the handler, command, property or `ErrorType` you need does
  not exist, stop — do not write the reference anyway**: an unresolved reference is a red *build*, and
  `dotnet test` then runs zero tests across the assembly. The one exception is a **frozen-contract run**
  where the type exists and its body throws `NotImplementedException`.
- **Fake only the outside seams** — `IExternalServiceProvider`, `INotificationService`, `ICurrentUser`,
  `IDateTimeProvider`. **`IUnitOfWork` is always the real one**; state comes from rows seeded in the
  `Given`s, never from a stubbed repository.
- **Refusals assert the type and the payload, not the prose.** Capture the exception in the `When`, then
  assert its class (`ValidatorException`, `NotFoundException`, `ForbiddenException`, `DomainException`…),
  its `ErrorType`, and — where it quotes numbers — the typed `ValidationDiagnostic` data
  (`ORDER_STOCK_INSUFFICIENT`: which product, requested, available). A wording change must not turn a rule
  red, and a message assertion cannot tell two refusals with the same prose apart. If there is no
  `ErrorType` to assert on, that is a `src/` request (4.5).
- **A refusal also asserts that nothing changed.** For an all-or-nothing batch such as
  `OrdersChangeStatus`, one invalid id must leave **every** order in its original status.
- **Side effects are asserted, never assumed.** Assert the history row in the database and the
  notification on the fake that captured it. A `Then` whose title names a side effect and whose body
  asserts nothing about it is a defect.
- **Every `Then` must be able to fail.** Assert the persisted row *and* the returned result where both
  matter. A not-null check on a step that claims a status transition is a no-op.
- **Dates are deterministic.** Fix the clock and say in the step text what the date means ("the day before
  the new price starts"), so the Gherkin reads correctly too.
- **Money is `decimal`.** Use `m` literals and exact equality; a tolerance on a `decimal` is only a place
  for a wrong result to hide.

### 4.4 — Verify the test set before you run it

Do not run until every planned test passes this checklist, and **report the result before running**:

- [ ] **One slice per handler** — every handler in scope has its own `.feature` + steps class named after
      it, and no `.feature` covers two handlers.
- [ ] **Matches the spec** — every scenario cites a real BR/VR from its spec slice; no invented rule.
- [ ] **Full coverage** — every BR/VR in scope, and every guard/branch in the SUT, has at least one
      scenario. List any uncovered rule as an explicit gap.
- [ ] **Positive/negative pairing** — every refusal and every permission rule has both cases.
- [ ] **Boundaries present** — below, at and above: stock equal to the quantity, the first day a price is
      in force, a page past the end.
- [ ] **No conflicts, no duplication** — no two tests assert contradictory outcomes for the same input,
      and none restates another with no new signal.
- [ ] **Concrete deterministic data** — literal SKUs, `decimal` amounts, a fixed clock.
- [ ] **Real production class under test** — dispatched through the real mediator, SUT not faked.
- [ ] **SUT exists** — grepped in `src/`, build green.
- [ ] **Tagged and scoped** — every scenario carries its Matrix id as a tag, and the steps class carries
      `[Scope(Feature = "…")]` matching the `Feature:` title exactly.
- [ ] **`Support/` used** — an existing fake or builder instead of an ad-hoc one.
- [ ] **Independent** — no scenario relies on state another left behind.
- [ ] **Refusal assertions** are on `ErrorType` + typed diagnostic, not message text.
- [ ] **No no-op assertion** — confirmed by reasoning about what would break each one.

### Anti-patterns

| Don't | Do |
|---|---|
| pin a business rule with a `[Fact]` | author a scenario in the handler's `.feature` |
| cover several handlers in one `.feature` | one `.feature` per handler |
| share a steps class or its state between two slices | duplicate the seed, or extract a builder to `Support/` |
| test a domain method in isolation | drive it through its handler, as an `Examples` table |
| fake the class under test, or `IUnitOfWork` | fake the outside seams; dispatch the real handler over SQLite |
| re-implement the rule in LINQ inside a step | assert what the real handler produced |
| assert on an error **message** | assert `ErrorType` + typed diagnostic |
| read the wall clock | fix the fake `IDateTimeProvider` |
| change an expected value to match a failing run | root-cause it and report it |
| conclude a query is correct in production because SQLite passed | SQLite is not the production database — see STEP 6 |

---

### 4.5 — When a test needs something from `src/`

A missing `ErrorType`, a missing `ValidationDiagnosticCatalog` entry, a seam that is not behind a port —
each is **a request, not an edit, and not a workaround**:

1. **Stop before writing around it.** Do not reference a type that does not exist. Do not assert on message
   text because the error code is missing. Do not loosen the assertion to something the current code
   happens to satisfy.
2. **Name exactly what is needed**: the file, the type, the member, and the `BR`/`VR` that requires it.
3. **Report it to the requester or the orchestrator**, who routes it to development-agent. You do not
   negotiate it with development-agent yourself.

**A workaround outlives the memory of why it was there** — the message-text assertion becomes the precedent
the next author copies.
