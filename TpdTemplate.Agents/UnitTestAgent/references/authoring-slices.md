# STEP 5 — Author the slice: the `.feature` + its step definitions

**Read this when you reach STEP 5 in `SKILL.md`.** It carries the file locations, the header block, the
scenario ids and tags, the binding rules and the Reqnroll anti-patterns. The assertion rules in
[`scenario-design.md`](scenario-design.md) §4.3 apply to every step written here.

## Contents

| Section | Read it when |
|---|---|
| Trigger phrase: "Refactor `<Name>.feature`" | the request names an existing feature file |
| 5.1 — Create the feature file | placing and writing the `.feature` — includes the id grammar |
| 5.2 — Create the step definitions | writing the steps class and its bindings |
| 5.3 — API tests | the rule is about the HTTP edge |
| Reqnroll anti-patterns | reviewing the pair before running |

Run 5.1 → 5.2 **once per handler**, and finish each pair before starting the next. Then verify, run,
triage and report using 4.4 and STEPS 6–7.

### Trigger phrase: "Refactor `<Name>.feature`"

Same contract as *"Refactor UT"* in STEP 4: a **full audit-then-rewrite pass, not a patch**. **Report every
defect as an explicit finding first**, then rewrite the `.feature` and its steps **together as a unit**.

### 5.1 — Create the feature file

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

### 5.2 — Create the step definitions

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
- **If the target type or `ErrorType` does not exist, stop and request it** (4.5) — never write the
  reference anyway.

### 5.3 — API tests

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
