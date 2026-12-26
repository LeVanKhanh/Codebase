# Test conventions

`profile:test-conventions`. How a backend test is written. **Read this, then the pair to copy:
[`OrderPlace.feature`](../../../tests/TpdTemplate.Application.Tests/Features/Orders/OrderPlace.feature) and
[`OrderPlaceSteps.cs`](../../../tests/TpdTemplate.Application.Tests/Steps/Orders/OrderPlaceSteps.cs), with the shared sentences in
[`CommonSteps.cs`](../../../tests/TpdTemplate.Application.Tests/Steps/CommonSteps.cs).** For most changes that is all.

The web client has [its own tests](../../../src/TpdTemplate.Client/README.md).

## 1. Where a test goes

| I prove… | Write | Where |
|---|---|---|
| a rule of the spec (BR, VR), or who may see or change a row | a scenario | `tests/TpdTemplate.Application.Tests` |
| a token, a policy, a route, a status code, a response body | xUnit over `ApiFactory` | `tests/TpdTemplate.Api.Tests` |
| an infrastructure class, or a calculation that no rule names | plain xUnit | `tests/TpdTemplate.Api.Tests` |
| layering | a rule in `ArchitectureTests`. Never relax one to pass | same |

**A BR or VR is never pinned by a `[Fact]`.** A method of an aggregate is tested through the handler that calls it. If no scenario can reach a rule, report the gap
instead of writing a floating test.

**One use case = one spec slice = one `.feature` = one steps class**, all named after the handler: `Features/<F>/OrderPlace.feature`, `Steps/<F>/OrderPlaceSteps.cs`.
`ProductMaintenance` and `OrderQueries` group several small use cases that share one spec; do not take them as the model for a new one.

## 2. Which scenarios

| The rule is… | Write | Class |
|---|---|---|
| the normal outcome | one scenario per distinct outcome: the result **and** the stored state | `HP` |
| a calculation or a limit | an outline with a row below, at and above the limit | `EC` |
| an input refusal | an outline with a row per field | `FV` |
| a permission or ownership | one per refusal, and the allowed counterpart | `PM` |
| a business refusal | one per case: the code and its diagnostic, next to the nearest allowed case | `BR` |
| a missing target | one: the not-found code | `NF` |
| a notification | sent after success, absent after a refusal | `NT` |
| an external system | one per outcome, including down | `IN` |
| degenerate stored data | one | `EX` |

A side effect (stock, history row, closed price) is a `Then` of the scenario that causes it. A rule with a calculation **and** a refusal needs both.

### Scenario ids

`<ACTION>_<PERSONA>_<SUBJECT>_<CLASS>_<NNN>`, as in `OPL_CUS_ORD_HP_001`: one action code per handler; persona `CUS`, `ADM` or `ANY`; the subject (`ORD`, `PRD`…);
the class above; a number unique within that prefix.

- The id comes from the spec's Scenario Matrix and is the scenario's tag, unchanged. **Never renumber one.** A collision goes back to the spec's author.
- Grep `Features/**` for a tag before you use it. An outline has one id for all its rows.
- Run one with `dotnet test --filter "Category=OPL_CUS_ORD_HP_001"`.

## 3. Rules the sample does not tell you

**Feature file**
- The header names every governing spec, and `# Validates:` above each scenario names its rules. With several specs, prefix them: `GEN:BR8`.
- Sentences use the words of the spec: no type, table, id or JSON. `Background` holds only what every scenario needs.

**Steps**
- `[Scope(Feature = "…")]` equals the `Feature:` title exactly, or every step becomes undefined.
- Look in `CommonSteps` first. Steps and state of another use case are not reusable: repeat the `Given`, or add a neutral builder to `Support/`.
- If two steps clash, reword one to say what differs. Capture values only, and parse numbers with the invariant culture.

**Host** ([`ScenarioContextBase`](../../../tests/TpdTemplate.Application.Tests/Support/ScenarioContextBase.cs))
- Everything is real except the edges in `Fakes.cs`: user, clock, notifications, e-mail, external systems. Never fake `IUnitOfWork` or the handler, and never
  build a second container or open your own connection.
- `Send` in a `Given`, `TrySend` in the `When`. Never `Handler.Handle`: it skips the `Validator`. `Error` is filled by `TrySend` only, so "it succeeds" after a `Send` proves nothing.
- Read state back with `context.Query(...)` or `context.Product(...)`: a tracked object proves a change, not a save.
- SQLite enforces foreign keys and unique indexes, so seeds must be valid. Fix the clock when a date matters.

**Assertions**
- A refusal: its **code**, its typed diagnostic when it quotes numbers, and that **nothing changed** — for a batch, no row at all. Not its text.
  Only the rules of a nested `Validator` have no code: assert the property and its message.
- Expected values come from the spec, never from a run. Do not repeat the rule in LINQ inside a step.
- Every `Then` must be able to fail: remove the rule and see it turn red. "Not null" proves nothing.
- Money is an exact `decimal`, with no tolerance.
- Never change an expected value to get to green: find the cause and report it.

**Build**
- The project is one assembly: a reference to a missing type is a red build, and **no** test runs. If a type or an `ErrorType` is missing, stop and ask for it.
  Exception: a frozen contract, where the type exists and its body throws `NotImplementedException`.
- Never edit generated code.

## 4. Before you run

- [ ] Every BR and VR in scope has a scenario, or is reported as a gap; every scenario cites a real rule and carries its matrix id.
- [ ] Every refusal and permission has its allowed counterpart; every limit is tested on both sides.
- [ ] No two scenarios contradict or repeat each other, and none depends on another.
- [ ] A new port has its fake in `Fakes.cs`; a new policy has its API test.

## 5. What a green run does not prove

SQLite is not the production database: migrations, query translation and speed, locking, isolation, collation and the 409 on a unique index are not proven.
Neither are the real external systems, the background queue or a real sign-in. The list, and where to prove each:
[testing-design §5](../ArchitectureDesign/testing-design.md). Journeys across screens belong to the client's Playwright tests.
