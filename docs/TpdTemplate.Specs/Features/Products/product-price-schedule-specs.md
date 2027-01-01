# Feature: Schedule a product price

## Spec Links
- **Source Feature:** `feature-shop-time-zone`
- **Existing Test Cases:** none (template example)
- **Depends on:** [`product-add-specs.md`](product-add-specs.md) (the first price and the currency of the product) · [`site-settings-change-specs.md`](../Settings/site-settings-change-specs.md) (the day of the shop)
- **Citation prefix:** `PRICE:` · **Scenario-id prefix:** `PPS_ADM_PRC`
- **Last synced:** 2027-01-01
- **Provenance:** every rule below is `[inferred-from-code]`: written from the example implementation, not from a PO decision. Exception, from `feature-shop-time-zone`: that a day is a day of the shop.

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| none (template example) | Schedule a price | An administrator prepares a price change in advance; it applies by itself on its date and past prices stay what they were | Active | 2026-12-26 |
| `feature-shop-time-zone` | The day of the shop | A new price starts at midnight at the shop, not at midnight in Greenwich | Active | 2027-01-01 |

## Persona
- **Administrator**: plans price changes.
- **Any signed-in user**: sees the price in force today.

**Goal:** Change prices on a date, without ever rewriting what was charged before.

## Business Rules (PO input)
- **BR1:** Only an administrator can schedule a price.
- **BR2:** The past and today are read-only: a new price takes effect tomorrow at the earliest. Today and tomorrow are days of the shop (`SETTINGS:BR9`). A price in force is never edited.
- **BR3:** At most one price of a product starts on a given day.
- **BR4:** All prices of a product use the same currency.
- **BR5:** The price in force on a date is the version with the latest effective date that is not after that date. It applies from the start of its effective day until the next version starts.

## Target (Dev input)
- **API:** `POST /api/v1/products/{id}/prices` → 204. Policy: `Policies.Admin`.
- **Handler:** `ProductPriceSchedule.Handler`

## Code Files (Dev input Context)
- **Handler + validator:** `src/TpdTemplate.Application/Features/Products/Commands/ProductPriceSchedule.cs`
- **Errors:** `src/TpdTemplate.Application/Common/Errors/CommonErrors.cs` · `src/TpdTemplate.Application/Features/Products/Common/ProductErrors.cs`; the timeline errors are declared in the aggregate
- **Controller:** `src/TpdTemplate.Api/Controllers/ProductsController.cs`
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Products/ProductPriceSchedule.feature` · `tests/TpdTemplate.Application.Tests/Steps/Products/ProductPriceScheduleSteps.cs`

## Domain Dependencies
### Product
- Description: aggregate root. `SchedulePrice` enforces the timeline rules, `PriceAt` applies BR5.
- Code file: `src/TpdTemplate.Domain/Products/Product.cs`

### ProductPrice
- Description: one dated version of the price.
- Code file: `src/TpdTemplate.Domain/Products/ProductPrice.cs`

## External Systems (Dev input)
None.

## Inputs (Dev input)
- **id:** int, required (route) - The product
- **Price:** decimal, greater than 0 - New price; stored with 2 decimals
- **Currency:** string, required, three letters, any case - Must be the currency of the product
- **EffectiveFrom:** date, required, after today - First day of the new price

## Output (Dev input)
No body (204).

## Validation Rules (Dev input)
The rules run in this order; the first stage that fails ends the request.

### Field Validation (422, reported by property)
- **VR1:** `Price` is greater than 0. Message: "Price must be greater than 0."
- **VR2:** `Currency` is three ASCII letters. Message: "Currency must be a three-letter ISO 4217 code."

### Business Validation
- **VR3:** The product exists and is not deleted. 404 `PRODUCT_NOT_FOUND`: "Product {id} does not exist."
- **VR4:** The effective date is after today. 422 `PRODUCT_PRICE_NOT_FUTURE`: "A new price must take effect after today."
- **VR5:** No price of the product starts on that date. 422 `PRODUCT_PRICE_DUPLICATE`: "A price already takes effect on {yyyy-MM-dd}."
- **VR6:** The currency is the one of the existing prices. 422 `PRODUCT_PRICE_CURRENCY_CHANGED`: "All prices of a product must use the same currency."

### Concurrency
- **VR7:** The product did not change between read and save. Otherwise 409 `CONCURRENCY_CONFLICT`: "The data was changed by someone else. Reload it and try again."

## Scenario Matrix (Tester input)

Every scenario starts from this background; the sentences are those of the `.feature` file.

```gherkin
Given today is "2026-03-10"
And the products
  | Sku  | Stock | Price | Currency |
  | BOOK | 10    | 20.00 | EUR      |
```

### Happy Path Scenarios

#### PPS_ADM_PRC_HP_001: The new price applies from its effective date
Validates: BR5
```gherkin
Given the price of "BOOK" is scheduled to 25.00 "EUR" from "2026-04-01"
When today becomes "<Today>"
Then the catalogue shows "BOOK" at <Price>
Examples:
  | Today      | Price |
  | 2026-03-31 | 20.00 |
  | 2026-04-01 | 25.00 |
```

#### PPS_ADM_PRC_HP_002: A new price starts at midnight at the shop
Validates: BR5, SETTINGS:BR9, MAINT:BR6
```gherkin
Given the time zone of the shop is "<Time zone>"
And the price of "BOOK" is scheduled to 25.00 "EUR" from "<Day>"
When it is "<Moment>" in UTC
Then the catalogue shows "BOOK" at <Price>
Examples:
  | Time zone        | Day        | Moment           | Price |
  | Asia/Ho_Chi_Minh | 2026-04-01 | 2026-03-31 16:59 | 20.00 |
  | Asia/Ho_Chi_Minh | 2026-04-01 | 2026-03-31 17:00 | 25.00 |
  | America/New_York | 2026-04-01 | 2026-04-01 03:59 | 20.00 |
  | America/New_York | 2026-04-01 | 2026-04-01 04:00 | 25.00 |
  | Asia/Beirut      | 2026-03-29 | 2026-03-28 21:59 | 20.00 |
  | Asia/Beirut      | 2026-03-29 | 2026-03-28 22:00 | 25.00 |
```
On 29 March 2026 the clocks in Beirut go from 23:59 to 1:00: that day has no 0:00.

### Business Rule Scenarios

#### PPS_ADM_PRC_FV_001: A price that rounds to nothing is refused
Validates: VR1
```gherkin
When the price of "BOOK" is scheduled to 0.001 "EUR" from "2026-04-01"
Then validation fails on "Price" with "Price must be greater than 0."
```

#### PPS_ADM_PRC_BR_001: The past is read-only
Validates: BR2, VR4
```gherkin
When the price of "BOOK" is scheduled to 25.00 "EUR" from "<EffectiveFrom>"
Then the outcome is "<Outcome>"
Examples:
  | EffectiveFrom | Outcome                  |
  | 2026-03-09    | PRODUCT_PRICE_NOT_FUTURE |
  | 2026-03-10    | PRODUCT_PRICE_NOT_FUTURE |
  | 2026-03-11    | success                  |
```

#### PPS_ADM_PRC_BR_002: Only one price can start on a given day
Validates: BR3, VR5
```gherkin
Given the price of "BOOK" is scheduled to 25.00 "EUR" from "2026-04-01"
When the price of "BOOK" is scheduled to 30.00 "EUR" from "2026-04-01"
Then it is refused with "PRODUCT_PRICE_DUPLICATE"
```

#### PPS_ADM_PRC_BR_003: The currency of a product cannot change
Validates: BR4, VR6
```gherkin
When the price of "BOOK" is scheduled to 25.00 "USD" from "2026-04-01"
Then it is refused with "PRODUCT_PRICE_CURRENCY_CHANGED"
```

#### PPS_ADM_PRC_BR_004: Tomorrow is the tomorrow of the shop
Validates: BR2, VR4, SETTINGS:BR9
```gherkin
Given the time zone of the shop is "<Time zone>"
And it is "2026-03-10 18:00" in UTC
When the price of "BOOK" is scheduled to 25.00 "EUR" from "<EffectiveFrom>"
Then the outcome is "<Outcome>"
Examples:
  | Time zone        | EffectiveFrom | Outcome                  |
  | Asia/Ho_Chi_Minh | 2026-03-11    | PRODUCT_PRICE_NOT_FUTURE |
  | Asia/Ho_Chi_Minh | 2026-03-12    | success                  |
  | America/New_York | 2026-03-10    | PRODUCT_PRICE_NOT_FUTURE |
  | America/New_York | 2026-03-11    | success                  |
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR1 | The policy sits on the endpoint, so a scenario cannot reach it: `AuthenticationTests` (`tests/TpdTemplate.Api.Tests`) proves it. |
| VR2 | No scenario schedules a malformed currency. |
| VR3 | No scenario schedules a price for an unknown or deleted product. |
| VR7 | No scenario schedules two prices at the same time. The mechanism is pinned on the product aggregate by `PRD_ANY_PRD_BR_001` in [`product-maintenance-specs.md`](product-maintenance-specs.md). |

## Edge Cases

### Boundary Conditions
- "Today" is the day at the shop. For an administrator in another time zone it can be another day than their own.
- When an administrator changes the time zone of the shop, a price can start earlier or later than planned (`SETTINGS:BR10`).
- A price is rounded to 2 decimals before it is compared with 0, so 0.001 is refused.
- A scheduled price cannot be changed or withdrawn: there is no endpoint for it, and VR5 blocks a second price on the same day. Schedule another one from the next day.

### Related Feature Scenarios
- Orders already placed keep the price they were placed at (`PLACE:BR4` in [`order-place-specs.md`](../Orders/order-place-specs.md)).
