# Test conventions

`profile:test-conventions`. How a TpdTemplate backend test is written. Reqnroll on xUnit; package versions are in
`Directory.Packages.props`. Why each layer exists is in [testing-design](../ArchitectureDesign/testing-design.md). A reference pair to
read before writing: `Features/Orders/OrderPlace.feature` and `Steps/Orders/OrderPlaceSteps.cs`.

`tests/TpdTemplate.Application.Tests` is one assembly: a test that names a missing type is a red **build**, and then zero tests run.

The web client's tests (Vitest, Storybook, Playwright) follow [its README](../../../src/TpdTemplate.Client/README.md).

## 1. The vertical slice

One handler is one testable unit, end to end. A slice covers exactly one action, and a change to it
cannot ripple into another action's tests.

```
src/TpdTemplate.Application/Features/Orders/…/OrderPlace.cs               ← the handler (development-agent)
docs/TpdTemplate.Specs/Features/Orders/order-place-specs.md               ← its spec slice (manage-specs-agent)
tests/TpdTemplate.Application.Tests/Features/Orders/OrderPlace.feature    ← its scenarios (you)
tests/TpdTemplate.Application.Tests/Steps/Orders/OrderPlaceSteps.cs       ← its bindings (you)
```

Four artefacts, one action, **1:1:1:1**. `OrdersChangeStatus` gets its own spec, its own
`OrdersChangeStatus.feature` and its own `OrdersChangeStatusSteps.cs`.

### The two rules

1. **A use-case rule is pinned by a `.feature` scenario — there is no standalone-xUnit tier for it.**
   Every BR/VR is a Gherkin scenario in the handler's own `.feature`, dispatched through the real
   mediator. A test that no scenario maps to pins behaviour no spec slice, scenario id or `BR`/`VR`
   citation can be traced to.
   > **What does live in xUnit:** `tests/TpdTemplate.Api.Tests` proves what the mediator cannot see — JWT
   > checks, endpoint policies, exception → status mapping — and holds the architecture (layering) tests.
   > A business rule never goes there.

2. **One `.feature` per handler — never one per feature area.** A single `ManageProducts.feature` covering
   add, update and delete makes one set of steps and one seed serve three commands, so seeding for delete
   leaks into add. Split by handler, always.

### Naming

| Handler | `.feature` | Steps |
|---|---|---|
| `OrderPlace` | `OrderPlace.feature` | `OrderPlaceSteps.cs` |
| `OrdersChangeStatus` | `OrdersChangeStatus.feature` | `OrdersChangeStatusSteps.cs` |
| `GetProductById` | `GetProductById.feature` | `GetProductByIdSteps.cs` |

**The file is named after the handler type, exactly** — not after the spec slice, not after the route.
Given a failing scenario you know the handler, and given a handler you know where its scenarios are
without grepping. Queries get the same treatment as commands: a query handler is an action.

### What is shared, and what is not

**Shared — `tests/TpdTemplate.Application.Tests/Support/`:** `ScenarioContextBase` (the test host: real DI
container, real mediator pipeline, a private in-memory SQLite database per scenario), the fakes for the
outside seams, and neutral builders for reference data. Nothing there may carry the state of one
particular scenario.

**Never shared between two slices:** the steps class and any state it holds. Duplicating a `Given` that
seeds a product in both `OrderPlaceSteps` and `ProductUpdateSteps` is correct and intended: it is what
makes a change to one action's baseline unable to break the other's scenarios. If the duplication is only
construction noise, extract a builder into `Support/` — not a shared steps class.

## 2. Scenario shape, test host and assertions

### 2.1 Choose the scenario shape for each rule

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
> is a **gap for the report** (and often a request to the author of `src/`): name the rule, name why no scenario
> can reach it, and leave it uncovered. A rule about the HTTP edge — a 401, a policy, a status code — is
> reachable, just not here: it belongs in `tests/TpdTemplate.Api.Tests`.

### 2.2 The test host and the slice's own state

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

### 2.3 The assertion rules — they apply in every step you write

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
  `ErrorType` to assert on, that is a request to the author of `src/`.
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

### 2.4 Verify the test set before you run it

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
| conclude a query is correct in production because SQLite passed | SQLite is not the production database — see section 4 |

## 3. The files

### 3.1 Create the feature file

**Location:** `tests/TpdTemplate.Application.Tests/Features/<Feature>/<UseCase>.feature` — the feature
folder mirrors `docs/TpdTemplate.Specs/Features/`, the file is named after the handler type. Only
`.feature` files live there. Reqnroll generates the code-behind at build; never edit generated code.

```gherkin
# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Orders/order-place-specs.md
Feature: Place an order
  As a customer
  I want to place an order for products in stock
  So that they are reserved for me

  Background:
    Given a signed-in customer
    And the product "KB-01" is in stock with 5 units at 40.00

  # ─── Happy path ───────────────────────────────

  # Validates: BR1, BR3
  @OPL_CUS_ORD_HP_001 @happyPath
  Scenario: Placing an order takes the ordered quantity out of stock
    When the customer orders 2 units of "KB-01"
    Then the order is Pending with a total of 80.00
    And the product "KB-01" has 3 units left

  # ─── Business-rule refusals ───────────────────

  # Validates: VR3
  @OPL_CUS_ORD_BR_001 @negative
  Scenario: An order above the available stock is refused
    When the customer orders 6 units of "KB-01"
    Then the order is refused as "ORDER_STOCK_INSUFFICIENT" with 6 requested and 5 available
    And the product "KB-01" has 5 units left
```

The rule ids above are illustrative; yours come from the spec.

- **Plain Gherkin sentences** in the language of the domain — no ids, type names or table names in the
  step text.
- **A `Specs Docs:` header** listing every governing spec file. When a slice cites more than one, declare a
  short citation prefix per spec there (`GEN:BR8, OPL:VR3`), because a bare `BR1` is ambiguous once two
  files can both define one.
- **A `# Validates:` comment above every scenario**, naming the BR/VR ids it pins.
- **A `Background:`** only for setup every scenario in the file shares.
- **Banner comments** grouping happy / refusal / boundary blocks.

#### Scenario ids

**The id comes from the spec slice's Scenario Matrix and is carried verbatim as a tag on the scenario.**

```
<ACTION>_<PERSONA>_<SUBJECT>_<CLASS>_<NNN>
  OPL       CUS       ORD       HP     001
```

| Segment | Meaning |
|---|---|
| `ACTION` | one code per handler — `OPL` = `OrderPlace` |
| `PERSONA` | who acts — `CUS` customer, `ADM` admin |
| `SUBJECT` | what is acted on — `ORD`, `PRD`, `CAT` |
| `CLASS` | `HP` happy path · `FV` field validation · `EC` edge / boundary · `PM` permission and ownership · `BR` business-rule refusal · `NF` not found · `NT` notification · `IN` integration · `EX` degenerate data |
| `NNN` | zero-padded sequence, unique within its prefix and class |

- **Never renumber a Matrix id** — the spec, the Spec Map and the support playbook cite it. If an id
  collides with one already in the suite, that is a finding for manage-specs-agent.
- **Grep `Features/**/*.feature` for the tag** before using it; one tag, one scenario.
- A `Scenario Outline` carries **one id for the outline**; the `Examples` rows do not get their own.
- The tag makes a scenario addressable from a test run: `dotnet test --filter "Category=OPL_CUS_ORD_HP_001"`.

### 3.2 Create the step definitions

**Location:** `tests/TpdTemplate.Application.Tests/Steps/<Feature>/<UseCase>Steps.cs`. One steps class binds
exactly one `.feature`, and **scopes itself to it**:

```csharp
[Binding]
[Scope(Feature = "Place an order")]
public sealed class OrderPlaceSteps // over the ScenarioContextBase test host — see Support/
{
    [When(@"the customer orders (\d+) units of ""(.*)""")]
    public async Task WhenTheCustomerOrders(int quantity, string sku) { … }
}
```

- **The scope is what keeps bindings unambiguous.** Reqnroll bindings are global by default, so two slices
  that both say *"Given a signed-in customer"* would clash without it. The string must equal the
  `Feature:` title **exactly** — rename one without the other and every step in the file becomes undefined.
- **Step-id prefixes are the exception, not the default.** Where a scope cannot separate two steps — the
  same sentence must do different things in two scenarios of one file, or a deliberately unscoped step
  could collide — carry the scenario's short id in the step text, as a literal in both places:
  `Given OPL_001_G1: a product with no price in force` (`G`/`W`/`T` + ordinal). Never capture the id with a
  regex group. First try rewording the step so that it says what is different.
- **Capture values, not structure.** Parameters are quantities, SKUs, amounts, dates. A step whose regex
  matches anything will match the wrong thing. Parse amounts culture-independently.
- **One step, one action or one assertion.** Reuse a step inside its own file freely; a step from another
  slice is not reusable, by design.
- **Call the real production class.** Seed through the host's unit of work in the `Given`s, build the real
  command and dispatch it through the mediator in the `When`, assert the outcome in the `Then`:

```csharp
new OrderPlace.Command { … }   // sent through the mediator, so the validators run
```

- **A refusal is captured in the `When` and asserted in the `Then`.** A `When` that swallows an exception
  no `Then` looks at hides a failure: steps that expect success must fail on a captured exception.
- **If the target type or `ErrorType` does not exist, stop and request it** (report it to the author of `src/`) — never write the
  reference anyway.

### 3.3 API tests

`tests/TpdTemplate.Api.Tests` is xUnit over `WebApplicationFactory`. Add a test there only for what the
mediator cannot see: a request with no, an expired or a wrongly signed token → 401; a non-admin on a
`Policies.Admin` endpoint → 403; an exception type → its status code and response body; route and binding.
The architecture tests in the same project pin the layering — never relax one to make a change pass.

### Reqnroll anti-patterns

| Don't | Do |
|---|---|
| leave a steps class unscoped | `[Scope(Feature = "…")]` with the exact feature title |
| a scenario with no id tag | tag it with its Matrix id |
| put ids in every step sentence | plain Gherkin; a step-id prefix only to break a real ambiguity |
| name the `.feature` after the feature area | name it after the handler type |
| bind two `.feature` files from one steps class | one `.feature` ↔ one steps class |
| edit generated code-behind | edit the `.feature` |
| write UI or SQL vocabulary in a step | the domain's own words |
| assert a refusal on its message text | `ErrorType` + typed diagnostic |
| re-implement the rule in a `Then` step | assert what the real handler produced |

## 4. What a green run does not prove

The scenarios run on in-memory SQLite. It enforces foreign keys and unique indexes. It does **not** prove that a query translates
or performs on the production database, that concurrent requests are isolated, that decimals and dates sort the same way, or that
a notification is delivered. Say so when a rule depends on one of these.

A user journey across screens is not covered by the .NET suites. The client has its own Playwright journeys.
