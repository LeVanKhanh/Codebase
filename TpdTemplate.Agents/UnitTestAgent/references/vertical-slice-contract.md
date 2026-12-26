# The vertical-slice contract

**Read this before naming any file.** It is the shape of every deliverable unit-test-agent produces.
`SKILL.md` carries the summary; this file carries the reasoning, the naming table and the sharing
boundary.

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

## The two rules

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

## Naming

| Handler | `.feature` | Steps |
|---|---|---|
| `OrderPlace` | `OrderPlace.feature` | `OrderPlaceSteps.cs` |
| `OrdersChangeStatus` | `OrdersChangeStatus.feature` | `OrdersChangeStatusSteps.cs` |
| `GetProductById` | `GetProductById.feature` | `GetProductByIdSteps.cs` |

**The file is named after the handler type, exactly** — not after the spec slice, not after the route.
Given a failing scenario you know the handler, and given a handler you know where its scenarios are
without grepping. Queries get the same treatment as commands: a query handler is an action.

## What is shared, and what is not

**Shared — `tests/TpdTemplate.Application.Tests/Support/`:** `ScenarioContextBase` (the test host: real DI
container, real mediator pipeline, a private in-memory SQLite database per scenario), the fakes for the
outside seams, and neutral builders for reference data. Nothing there may carry the state of one
particular scenario.

**Never shared between two slices:** the steps class and any state it holds. Duplicating a `Given` that
seeds a product in both `OrderPlaceSteps` and `ProductUpdateSteps` is correct and intended: it is what
makes a change to one action's baseline unable to break the other's scenarios. If the duplication is only
construction noise, extract a builder into `Support/` — not a shared steps class.
