# Feature: Change the status of orders

## Spec Links
- **Source Feature (Azure DevOps):** none (template example)
- **Backlog items:** none (template example)
- **Existing Test Cases:** none (template example)
- **Depends on:** [`order-place-specs.md`](order-place-specs.md) (must stay consistent: cancelling gives back exactly the stock that placing took)
- **Citation prefix:** `STATUS:` · **Scenario-id prefixes:** `OCS_ADM_ORD`, `OCS_CUS_ORD`
- **Last synced:** 2026-12-26
- **Provenance:** every rule below is `[inferred-from-code]`: written from the example implementation, not from a PO decision.

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| none (template example) | Confirm or cancel orders | An administrator confirms orders in one go; a customer or an administrator cancels, and the stock comes back | Active | 2026-12-26 |

## Persona
- **Administrator**: confirms and cancels any order, several at once.
- **Customer**: cancels their own orders.

**Goal:** Move orders through their life cycle without a half-applied batch and without losing stock.

## Business Rules (PO input)
- **BR1:** Allowed transitions: `Pending` → `Confirmed`, `Pending` → `Cancelled`, `Confirmed` → `Cancelled`. `Cancelled` is final, and nothing returns to `Pending`.
- **BR2:** A batch is all or nothing: one order that is missing, not visible to the caller or not eligible refuses the whole request, and no order changes.
- **BR3:** Only an administrator can confirm.
- **BR4:** A customer can cancel their own orders; an administrator can cancel any. Someone else's order is reported as not found, so that its existence does not leak.
- **BR5:** Cancelling gives the quantity of every line back to the stock in the same save, even when the product was deleted since.
- **BR6:** Every status change is recorded in the change history: field, old value, new value, who and when.

## Target (Dev input)
- **API:** `PATCH /api/v1/orders/status` → 204. Policy: any authenticated user (fallback policy); the handler enforces BR3 and BR4 per target status.
- **Handler:** `OrdersChangeStatus.Handler`

## Code Files (Dev input Context)
- **Handler + validator:** `src/TpdTemplate.Application/Features/Orders/Commands/OrdersChangeStatus.cs`
- **Domain event handler:** `src/TpdTemplate.Application/Features/Orders/DomainEventHandlers/RestockOnOrderCancelled.cs`
- **Errors:** `src/TpdTemplate.Application/Features/Orders/Common/OrderErrors.cs`
- **Change history:** `src/TpdTemplate.Infrastructure/DataAccessor/AuditSaveChangesInterceptor.cs`
- **Controller:** `src/TpdTemplate.Api/Controllers/OrdersController.cs`
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Orders/OrdersChangeStatus.feature` · `tests/TpdTemplate.Application.Tests/Steps/Orders/OrdersChangeStatusSteps.cs`

## Domain Dependencies
### Order
- Description: owns the transition table (`CanChangeTo`) and raises `OrderCancelledDomainEvent`.
- Code file: `src/TpdTemplate.Domain/Orders/Order.cs` (event: `src/TpdTemplate.Domain/Orders/OrderCancelledDomainEvent.cs`)

### Product
- Description: receives the stock back through `Restock`.
- Code file: `src/TpdTemplate.Domain/Products/Product.cs`

### OrderStatus
- Description: `Pending` = 1, `Confirmed` = 2, `Cancelled` = 3.
- Code file: `src/TpdTemplate.Domain/Enums/OrderStatus.cs`

## External Systems (Dev input)
None.

## Inputs (Dev input)
- **OrderIds:** list of int, required, at least one; duplicates are ignored - Orders to change
- **Status:** `OrderStatus`, required, `Confirmed` or `Cancelled` - Target status

## Output (Dev input)
No body (204).

## Validation Rules (Dev input)
The rules run in this order; the first stage that fails ends the request.

### Field Validation (422, reported by property)
- **VR1:** `OrderIds` is not empty. Message: "OrderIds must be provided."
- **VR2:** `Status` is `Confirmed` or `Cancelled`. Message: "An order can only be changed to Confirmed or Cancelled."

### Business Validation
- **VR3:** The caller is an administrator when the target is `Confirmed`. 403 `ORDER_CONFIRM_FORBIDDEN`: "Only an administrator can confirm an order."
- **VR4:** Every order exists and is visible to the caller. 404 `ORDER_NOT_FOUND`: "Order(s) {ids} not found, or you may not access them."
- **VR5:** Every order can make the transition. 422 `ORDER_NOT_ELIGIBLE`: "Order(s) {numbers} cannot be changed to {status}."

### Concurrency
- **VR6:** The orders and their products did not change between read and save. Otherwise 409 `CONCURRENCY_CONFLICT`: "The data was changed by someone else. Reload it and try again."

## Scenario Matrix (Tester input)

Every scenario starts from this background; the sentences are those of the `.feature` file.

```gherkin
Given the products
  | Sku  | Stock | Price | Currency |
  | BOOK | 10    | 20.00 | EUR      |
And Alice is a registered customer
And the customer has ordered 4 "BOOK"
```

### Happy Path Scenarios

#### OCS_ADM_ORD_HP_001: An administrator confirms an order
Validates: BR1, BR3, BR6
```gherkin
Given Root is signed in as administrator
When order 1 is changed to "Confirmed"
Then it succeeds
And order 1 is "Confirmed"
And the stock of "BOOK" is 6
And the history of order 1 shows "Status" going from "Pending" to "Confirmed" by "Test|Root"
```

#### OCS_CUS_ORD_HP_002: Cancelling gives the stock back in the same save
Validates: BR1, BR4, BR5
```gherkin
When order 1 is changed to "Cancelled"
Then it succeeds
And order 1 is "Cancelled"
And the stock of "BOOK" is 10
```

### Business Rule Scenarios

#### OCS_CUS_ORD_BR_001: The stock is given back even when the product was deleted since
Validates: BR1, BR5
```gherkin
Given Root is signed in as administrator
And order 1 is changed to "Confirmed"
And the product "BOOK" is deleted
When order 1 is changed to "Cancelled"
Then it succeeds
And the stock of "BOOK" is 10
```

#### OCS_CUS_ORD_BR_002: The batch is all or nothing
Validates: BR1, BR2, VR5
```gherkin
Given the customer has ordered 1 "BOOK"
And order 1 is changed to "Cancelled"
When orders 1 and 2 are changed to "Cancelled"
Then it is refused with "ORDER_NOT_ELIGIBLE"
And order 2 is "Pending"
And the stock of "BOOK" is 9
```

### Permission Scenarios

#### OCS_CUS_ORD_PM_001: A customer cannot confirm
Validates: BR3, VR3
```gherkin
When order 1 is changed to "Confirmed"
Then it is refused with "ORDER_CONFIRM_FORBIDDEN"
And order 1 is "Pending"
```

#### OCS_CUS_ORD_PM_002: Someone else's order is not found
Validates: BR4, VR4
```gherkin
Given Bob is a registered customer
When order 1 is changed to "Cancelled"
Then it is refused with "ORDER_NOT_FOUND"
And order 1 is "Pending"
```

### Field Validation Scenarios

#### OCS_CUS_ORD_FV_001: An order cannot go back to pending
Validates: BR1, VR2
```gherkin
When order 1 is changed to "Pending"
Then validation fails on "Status" with "An order can only be changed to Confirmed or Cancelled."
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| VR1 | No scenario sends an empty list of orders. |
| VR6 | No scenario changes one order twice at the same time. |
| BR1 (partly) | No scenario confirms an order that is already `Confirmed`, or one that is `Cancelled`. The first is refused over HTTP in `ErrorMappingTests` (`tests/TpdTemplate.Api.Tests`). |
| BR2 (partly) | The batch scenario mixes in an ineligible order; none mixes in an unknown order or someone else's. |
| BR4 (partly) | No scenario has a customer cancel their own `Confirmed` order: `OCS_CUS_ORD_BR_001` runs as an administrator. |

## Edge Cases

### Boundary Conditions
- The same id twice in `OrderIds` counts once.
- An unknown status name is refused with a framework 400 and no `errorCode`; a number outside the enum reaches VR2.
- A customer who asks to confirm gets VR3 even when the order does not exist: the permission is checked first.

### System Integration Points
- No notification is sent on confirmation or cancellation.
- The change history is only stored: no endpoint exposes it.

### Concurrency
- Cancelling an order and placing another on the same product at the same time can refuse one of them with VR6. Reloading and retrying is the expected answer.
