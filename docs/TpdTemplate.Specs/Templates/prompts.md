# Prompts — driving a slice from spec to test

Ready-made requests for working on one slice by hand. The slash commands (`/tpd-specs`, `/tpd-develop`,
`/tpd-unit-test`) run the same steps through the agents; prefer them for a whole Backlog Item.

Replace the names in the examples. One slice is always the same chain:
`order-place-specs.md` → `OrderPlace.cs` → `OrderPlace.feature` → `OrderPlaceSteps.cs`.

## Create a spec
- Based on the template [`feature-template-specs.md`](feature-template-specs.md) and the logic in `OrderPlace.cs`, create
  `Features/Orders/order-place-specs.md`. Mark every rule read from the code `[inferred-from-code]`. Do not invent
  work-item ids or permissions. Add its row and its edges to the [Spec Map](../Features/README.md).

## Update a spec
- I added rule BR7 to `order-change-status-specs.md`. Update its Validation Rules and Scenario Matrix to match. Append new
  numbers and ids, never renumber.

## Create a feature file
- Use the Scenario Matrix of `order-change-status-specs.md`, and the style of `OrderPlace.feature`, to create
  `OrdersChangeStatus.feature`. Reuse the scenario ids verbatim as tags.

## Update a feature file
- `product-add-specs.md` changed. Update `ProductAdd.feature` to match, and list the rules that still have no scenario.

## Create the steps
- Use `OrdersChangeStatus.feature`, and the style of `OrderPlaceSteps.cs`, to create `OrdersChangeStatusSteps.cs`. Send the
  real command through the mediator; fake only the outside seams in `Support/`.

## Update the steps
- `OrdersChangeStatus.feature` changed. Update `OrdersChangeStatusSteps.cs` and move sentences that several features use to
  `CommonSteps.cs`.

## Fix a failing scenario
- This scenario fails. Find out whether the spec, the test or the code is wrong before you change anything, then fix that one.
  Paste the scenario id and the complete output, for example:

  ```
  OCS_CUS_ORD_BR_002: The batch is all or nothing
  Then it is refused with "ORDER_NOT_ELIGIBLE" -> error: Expected actual to be "ORDER_NOT_ELIGIBLE", but found <null>.
  ```

## Change a business rule, end to end
1. Edit the rule in the spec, or append a new one: "**BR7:** An order can only be cancelled within 14 days."
2. Ask to update the Validation Rules and the Scenario Matrix from it.
3. Get the spec approved ([approval state](../Features/README.md#approval-state--read-from-git-not-from-the-file)).
4. Ask to update the feature file, then the steps. The new scenarios now fail: that is expected.
5. Ask to change the handler until they pass, without touching the scenarios.

## Cover a read
- Create the scenarios of `GetProductsPaged` from `product-maintenance-specs.md`: search, category filter, sorting and its
  fallback, paging bounds, the price in force today. State what each scenario validates.

## Cover a notification
- For `OrderPlaced`, check with the fake `IEmailSender` the recipient, the subject and the amount, and that nothing is published
  when the order is refused.

## Run one scenario or one feature
```bash
dotnet test tests/TpdTemplate.Application.Tests/TpdTemplate.Application.Tests.csproj --filter "Category=OPL_CUS_ORD_HP_001"
```
```bash
dotnet test tests/TpdTemplate.Application.Tests/TpdTemplate.Application.Tests.csproj --filter "FullyQualifiedName~OrderPlace"
```
