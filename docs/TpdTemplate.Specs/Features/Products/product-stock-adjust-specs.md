# Feature: Adjust the stock of a product

## Spec Links
- **Source Feature:** `feature-adjust-product-stock`
- **Depends on:** [`order-place-specs.md`](../Orders/order-place-specs.md) and [`order-change-status-specs.md`](../Orders/order-change-status-specs.md) (must stay consistent: orders and cancellations move the same stock) · [`product-add-specs.md`](product-add-specs.md) (the first stock, never negative) · [`product-maintenance-specs.md`](product-maintenance-specs.md) (a deleted product is hidden; stock changes are recorded) · [`user-current-specs.md`](../Users/user-current-specs.md) (who sees the action in the web client)
- **Citation prefix:** `STOCK:` · **Scenario-id prefix:** `PSA_ADM_STK`
- **Last synced:** 2026-12-26

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-adjust-product-stock` | Adjust the stock | An administrator corrects the stock of a product in the web client, without undoing what was sold in the meantime | Active | 2026-12-26 |

## Persona
- **Administrator**: adds units to the stock of a product, or takes units away.

**Goal:** Keep the stock true when goods arrive, break or were counted wrong, without losing an order placed at the same time.

The stock is the number of units that can still be ordered, not the number on the shelf: units of an order that was not handed over yet are already taken out of it.

## Business Rules (PO input)
- **BR1:** Only an administrator can adjust the stock of a product.
- **BR2:** An adjustment adds units to the stock or takes units away. It never sets a new total, so units ordered or given back in the meantime still count.
- **BR3:** The stock never goes below 0. Taking away more units than there are is refused and changes nothing; taking away exactly what is left is allowed.
- **BR4:** One adjustment moves at least 1 and at most 10000 units, up or down.
- **BR5:** Every adjustment is recorded in the change history: old stock, new stock, who and when. No reason is asked.
- **BR6:** A deleted product cannot be adjusted.
- **BR7:** In the web client, only an administrator sees the action, in the product list.
- **BR8:** The web client sends an adjustment once: the action is locked until the answer arrives, and is never repeated by itself. Then the new stock is shown.
- **BR9:** Adding units never brings the stock above 1000000000. That leaves room for the units that cancelled orders give back.

## Target (Dev input)
- **API:** `POST /api/v1/products/{id}/stock-adjustments` → 200. Policy: `Policies.Admin`.
- **Handler:** `ProductStockAdjust.Handler`

## Code Files (Dev input Context)
- **Handler + validator:** `src/TpdTemplate.Application/Features/Products/Commands/ProductStockAdjust.cs`
- **Errors:** `src/TpdTemplate.Application/Features/Products/Common/ProductErrors.cs`
- **Diagnostic:** `src/TpdTemplate.Application/Common/Exceptions/ValidationDiagnosticCatalog.cs`
- **Controller:** `src/TpdTemplate.Api/Controllers/ProductsController.cs`
- **Web client:** `src/TpdTemplate.Client/src/features/products/`
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Products/ProductStockAdjust.feature` · `tests/TpdTemplate.Application.Tests/Steps/Products/ProductStockAdjustSteps.cs`

## Domain Dependencies
### Product
- Description: aggregate root. Holds the stock, keeps it between its limits, and changes its version with every movement.
- Code file: `src/TpdTemplate.Domain/Products/Product.cs`

## External Systems (Dev input)
None.

## Inputs (Dev input)
- **id:** int, required (route) - The product
- **Quantity:** int, required, -10000 to 10000, not 0 - Units to add, or to take away when negative

## Output (Dev input)
- **StockQuantity:** int - The stock after the adjustment

## Validation Rules (Dev input)
The rules run in this order; the first stage that fails ends the request.

### Field Validation (422, reported by property)
- **VR1:** `Quantity` is between -10000 and 10000, and not 0. Message: "Quantity must be between -10000 and 10000, and not 0."

### Business Validation
- **VR2:** The product exists and is not deleted. 404 `PRODUCT_NOT_FOUND`: "Product {id} does not exist."
- **VR3:** The stock covers the units taken away. 422 `PRODUCT_ADJUSTMENT_EXCEEDS_STOCK`: "Only {stock} unit(s) of {SKU} are in stock." The diagnostic gives the product, its SKU, the requested adjustment and the stock.
- **VR4:** When units are added, the new stock is at most 1000000000. 422 `PRODUCT_STOCK_TOO_HIGH`: "The stock of {SKU} would become too high."

### Concurrency
- **VR5:** The product did not change between read and save. Otherwise 409 `CONCURRENCY_CONFLICT`: "The data was changed by someone else. Reload it and try again."

## Scenario Matrix (Tester input)

Every scenario starts from this background.

```gherkin
Given the products
  | Sku  | Stock | Price  | Currency |
  | BOOK | 10    | 20.00  | EUR      |
  | KEYB | 3     | 100.00 | EUR      |
```

### Happy Path Scenarios

#### PSA_ADM_STK_HP_001: Units are added or taken away, and the change is recorded
Validates: BR2, BR5
```gherkin
Given Root is signed in as administrator
When the stock of "BOOK" is adjusted by <Quantity>
Then it succeeds
And the adjustment reports a stock of <Stock>
And the stock of "BOOK" is <Stock>
And the history of product "BOOK" shows "Stock" going from "10" to "<Stock>" by "Test|Root"
Examples:
  | Quantity | Stock |
  | 5        | 15    |
  | -4       | 6     |
```

### Business Rule Scenarios

#### PSA_ADM_STK_BR_001: The stock never goes below zero
Validates: BR3, VR3
```gherkin
Given Root is signed in as administrator
When the stock of "KEYB" is adjusted by <Quantity>
Then the outcome is "<Outcome>"
And the stock of "KEYB" is <Stock>
Examples:
  | Quantity | Outcome                          | Stock |
  | -2       | success                          | 1     |
  | -3       | success                          | 0     |
  | -4       | PRODUCT_ADJUSTMENT_EXCEEDS_STOCK | 3     |
```

#### PSA_ADM_STK_BR_002: Units sold in the meantime stay sold
Validates: BR2
```gherkin
Given Alice is a registered customer
And the customer has ordered 3 "BOOK"
And Root is signed in as administrator
When the stock of "BOOK" is adjusted by 5
Then it succeeds
And the stock of "BOOK" is 12
```

#### PSA_ADM_STK_BR_003: The refusal carries the numbers
Validates: VR3
```gherkin
Given Root is signed in as administrator
When the stock of "KEYB" is adjusted by -4
Then it is refused with "PRODUCT_ADJUSTMENT_EXCEEDS_STOCK"
And the diagnostic shows an adjustment of -4 on "KEYB" with 3 in stock
```

#### PSA_ADM_STK_BR_004: An adjustment and another change at the same moment do not overwrite each other
Validates: VR5
```gherkin
Given Root is signed in as administrator
When the stock of "BOOK" is adjusted by 5 while someone else is changing the same product
Then the one who saves last is refused with "CONCURRENCY_CONFLICT"
And the stock of "BOOK" is 15
```

### Limits

#### PSA_ADM_STK_EC_001: The largest adjustment is accepted, up and down
Validates: BR4, VR1
```gherkin
Given Root is signed in as administrator
And the stock of "BOOK" has been adjusted by 10000
When the stock of "BOOK" is adjusted by -10000
Then it succeeds
And the stock of "BOOK" is 10
```

#### PSA_ADM_STK_EC_002: The stock has a highest value
Validates: BR9, VR4
```gherkin
Given Root is signed in as administrator
And the products
  | Sku  | Stock     | Price | Currency |
  | MANY | 999999999 | 1.00  | EUR      |
When the stock of "MANY" is adjusted by <Quantity>
Then the outcome is "<Outcome>"
And the stock of "MANY" is <Stock>
Examples:
  | Quantity | Outcome                | Stock      |
  | 1        | success                | 1000000000 |
  | 2        | PRODUCT_STOCK_TOO_HIGH | 999999999  |
```

#### PSA_ADM_STK_EC_003: Units can be taken away from a stock above the highest value
Validates: BR4, BR9, VR4
```gherkin
Given Root is signed in as administrator
And the products
  | Sku  | Stock      | Price | Currency |
  | HUGE | 1000000005 | 1.00  | EUR      |
When the stock of "HUGE" is adjusted by -1
Then it succeeds
And the stock of "HUGE" is 1000000004
```

### Field Validation Scenarios

#### PSA_ADM_STK_FV_001: Nothing, or too much at once
Validates: BR4, VR1
```gherkin
Given Root is signed in as administrator
When the stock of "BOOK" is adjusted by <Quantity>
Then validation fails on "Quantity" with "Quantity must be between -10000 and 10000, and not 0."
And the stock of "BOOK" is 10
Examples:
  | Quantity    |
  | 0           |
  | 10001       |
  | -10001      |
  | -2147483648 |
```

### Not Found Scenarios

#### PSA_ADM_STK_NF_001: An unknown product cannot be adjusted
Validates: VR2
```gherkin
Given Root is signed in as administrator
When the stock of an unknown product is adjusted
Then the resource is not found
```

#### PSA_ADM_STK_NF_002: A deleted product cannot be adjusted
Validates: BR6, VR2
```gherkin
Given Root is signed in as administrator
And the product "BOOK" is deleted
When the stock of "BOOK" is adjusted by 5
Then the resource is not found
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR1 | The policy sits on the endpoint, so a scenario cannot reach it: `AuthenticationTests` and `ErrorMappingTests` (`tests/TpdTemplate.Api.Tests`) prove it. |
| BR7, BR8 | Behaviour of the web client: `ProductsPage.test.ts` (`src/TpdTemplate.Client/src/features/products`) proves it. |

## Edge Cases
- A product can be added with a stock above 1000000000 (`ADD:BR5` sets no upper limit). Units can still be taken away from it, not added.
- After a 409 nothing was saved: the administrator can send the same adjustment again.
- The API does not recognise a repeated request. When the connection fails before the answer arrives, the adjustment may have been saved: the web client says so and shows the current stock, and the administrator decides.
- Units of a pending or confirmed order are already out of the stock. An administrator who counts the shelf must leave them out.
