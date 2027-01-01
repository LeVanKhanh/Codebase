# Feature: Place an order

## Spec Links
- **Source Feature:** `feature-shop-time-zone`
- **Existing Test Cases:** none (template example)
- **Depends on:** [`product-price-schedule-specs.md`](../Products/product-price-schedule-specs.md) (the price in force) · [`product-add-specs.md`](../Products/product-add-specs.md) (stock and first price) · [`customer-register-specs.md`](../Customers/customer-register-specs.md) (who may order) · [`site-settings-change-specs.md`](../Settings/site-settings-change-specs.md) (the day of the shop) · currency reference data and live exchange rates (Frankfurter)
- **Citation prefix:** `PLACE:` · **Scenario-id prefixes:** `OPL_CUS_ORD`, `OPL_ANY_ORD`
- **Last synced:** 2027-01-01
- **Provenance:** every rule below is `[inferred-from-code]`: written from the example implementation, not from a PO decision. Exception, from `feature-shop-time-zone`: that the day and the year of an order are those at the shop (BR4, BR7).

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| none (template example) | Place an order | A customer orders products in stock, in the currency they choose, and gets an order number and a confirmation | Active | 2026-12-26 |
| `feature-shop-time-zone` | The day of the shop | An order gets the price and the year of the day it is at the shop | Active | 2027-01-01 |

## Persona
- **Customer**: a signed-in user who registered as a customer. Places orders for themselves only.
- **Signed-in user without a customer record**: is asked to register first.

**Goal:** Turn a basket into a durable order whose stock is reserved and whose price can no longer change.

## Business Rules (PO input)
- **BR1:** Only a registered customer can place an order, and only for themselves. The customer is found from the signed-in identity, never from the request.
- **BR2:** The quantity requested for a product is the sum of all lines on that product, and it cannot exceed the stock. Ordering exactly the remaining stock is allowed.
- **BR3:** Placing an order takes the ordered quantities out of stock in the same transaction. A refused order saves nothing and publishes nothing.
- **BR4:** Each line is a snapshot: the product name and the price in force on the day of the order, a day of the shop (`SETTINGS:BR9`). Later changes of the product, of a price or of the time zone of the shop do not alter it.
- **BR5:** An order has one currency, chosen by the customer. A price in another currency is converted with the latest rate and rounded to 2 decimals (half away from zero) per unit, before it is multiplied by the quantity.
- **BR6:** When every product is already priced in the order currency, neither the currency list nor the exchange rate provider is consulted.
- **BR7:** A new order is `Pending` and gets the number `ORD-<year>-<order id on 6 digits>`. The year is that of the day of the order, as in BR4, and the number never changes.
- **BR8:** Once the order is saved, the customer receives a confirmation e-mail, sent in the background. A failure to send it never undoes the order.
- **BR9:** Two concurrent orders cannot oversell a product: the second one to save is refused.

## Target (Dev input)
- **API:** `POST /api/v1/orders` → 201 with a `Location` header. Policy: any authenticated user (fallback policy).
- **Handler:** `OrderPlace.Handler`

## Code Files (Dev input Context)
- **Handler + validator:** `src/TpdTemplate.Application/Features/Orders/Commands/OrderPlace.cs`
- **Business validator:** `src/TpdTemplate.Application/Features/Orders/Validators/ValidateStockAvailability.cs`
- **Notification:** `src/TpdTemplate.Application/Features/Orders/Notifications/OrderPlaced.cs`
- **Errors:** `src/TpdTemplate.Application/Features/Orders/Common/OrderErrors.cs`
- **Diagnostic:** `src/TpdTemplate.Application/Common/Exceptions/ValidationDiagnosticCatalog.cs`
- **Controller:** `src/TpdTemplate.Api/Controllers/OrdersController.cs`
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Orders/OrderPlace.feature` · `tests/TpdTemplate.Application.Tests/Steps/Orders/OrderPlaceSteps.cs`

## Domain Dependencies
### Order
- Description: aggregate root. Computes the total, assigns the number, owns its lines.
- Code file: `src/TpdTemplate.Domain/Orders/Order.cs` (lines: `src/TpdTemplate.Domain/Orders/OrderLine.cs`)

### Product
- Description: holds the stock and the dated prices. `ReserveStock` and `PriceAt` enforce the invariants.
- Code file: `src/TpdTemplate.Domain/Products/Product.cs`

### Customer
- Description: links the signed-in identity to a customer.
- Code file: `src/TpdTemplate.Domain/Customers/Customer.cs`

### Money
- Description: amount and currency; rounding, conversion and addition.
- Code file: `src/TpdTemplate.Domain/ValueObjects/Money.cs`

## External Systems (Dev input)
### Exchange rate provider (Frankfurter)
- Description: latest rate between two currencies, through `IExternalServiceProvider.ExchangeRate`. Rates are cached for 10 minutes; during an outage the last known rate is served for up to 12 hours.
- Code file: `src/TpdTemplate.Application/Abstractions/ExternalServices/IExchangeRateService.cs`

### Currency reference data
- Description: the currencies the provider supports, through `IStorageServiceProvider.Currency`. Cached for 1 day.
- Code file: `src/TpdTemplate.Application/Abstractions/Storage/IStorageService.cs`

## Inputs (Dev input)
- **Currency:** string, required, three letters, any case - Currency of the order
- **Lines:** list, required, at least one - What is ordered

### Line
- **ProductId:** int, required - An existing product that is not deleted
- **Quantity:** int, 1 to 10000 - Units requested on this line

## Output (Dev input)
- **OrderId:** int - Identifier of the order
- **Number:** string - Human-readable reference (BR7)
- **Total:** decimal - Total in the order currency
- **Currency:** string - Upper-case currency code

## Validation Rules (Dev input)
The rules run in this order; the first stage that fails ends the request.

### Field Validation (422, reported by property)
- **VR1:** `Currency` is three ASCII letters. Message: "Currency must be a three-letter ISO 4217 code."
- **VR2:** `Lines` is not empty. Message: "Lines must be provided."
- **VR3:** `Quantity` of each line is between 1 and 10000. Message: "Quantity must be between 1 and 10000."

### Business Validation
- **VR4:** The caller is a registered customer. 422 `CUSTOMER_NOT_REGISTERED`: "Register as a customer first."
- **VR5:** Every product exists and is not deleted. 404 `PRODUCT_NOT_FOUND`: "Product {ids} does not exist."
- **VR6:** The stock covers the requested quantity of every product. 422 `ORDER_STOCK_INSUFFICIENT`: "Not enough stock for: {SKUs}." The diagnostic lists every short product with its requested and available quantity.
- **VR7:** When a conversion is needed, the order currency is known to the provider. 422 `ORDER_CURRENCY_NOT_SUPPORTED`: "Currency {code} is not supported."

### Integration and Concurrency
- **VR8:** When a conversion is needed, the provider answers. Otherwise 502 `EXTERNAL_SERVICE_FAILED`.
- **VR9:** The products did not change between read and save. Otherwise 409 `CONCURRENCY_CONFLICT`: "The data was changed by someone else. Reload it and try again."

## Scenario Matrix (Tester input)

Every scenario starts from this background; the sentences are those of the `.feature` file.

```gherkin
Given the products
  | Sku  | Stock | Price  | Currency |
  | BOOK | 10    | 20.00  | EUR      |
  | KEYB | 3     | 100.00 | EUR      |
```

### Happy Path Scenarios

#### OPL_CUS_ORD_HP_001: Place an order in the currency of the products
Validates: BR3, BR4, BR6, BR7
```gherkin
Given Alice is a registered customer
When the customer orders in "EUR"
  | Sku  | Quantity |
  | BOOK | 2        |
  | KEYB | 1        |
Then it succeeds
And the order total is 140.00 "EUR"
And the order number is "ORD-2026-000001"
And the stock of "BOOK" is 8
And the stock of "KEYB" is 2
And the exchange rate provider is not called
```

#### OPL_CUS_ORD_HP_002: The price is converted with the live rate for another currency
Validates: BR5
```gherkin
Given Alice is a registered customer
And the rate from "EUR" to "USD" is 1.10
When the customer orders in "usd"
  | Sku  | Quantity |
  | BOOK | 2        |
Then it succeeds
And the order total is 44.00 "USD"
```

### Notification Scenarios

#### OPL_CUS_ORD_NT_001: The customer receives a confirmation after the order is saved
Validates: BR8
```gherkin
Given Alice is a registered customer
When the customer orders in "EUR"
  | Sku  | Quantity |
  | BOOK | 1        |
And the background notifications are processed
Then an e-mail "Order ORD-2026-000001" is sent to "alice@example.com"
```

### Business Rule Scenarios

#### OPL_CUS_ORD_BR_001: The stock is the limit
Validates: BR2, BR3, VR6
```gherkin
Given Alice is a registered customer
When the customer orders in "EUR"
  | Sku  | Quantity   |
  | KEYB | <Quantity> |
Then the outcome is "<Outcome>"
And the stock of "KEYB" is <Stock>
Examples:
  | Quantity | Outcome                  | Stock |
  | 3        | success                  | 0     |
  | 4        | ORDER_STOCK_INSUFFICIENT | 3     |
```

#### OPL_CUS_ORD_BR_002: A stock refusal carries the numbers of every short product
Validates: VR6
```gherkin
Given Alice is a registered customer
When the customer orders in "EUR"
  | Sku  | Quantity |
  | BOOK | 11       |
  | KEYB | 4        |
Then it is refused with "ORDER_STOCK_INSUFFICIENT"
And the diagnostic lists
  | Sku  | Requested | Available |
  | BOOK | 11        | 10        |
  | KEYB | 4         | 3         |
```

#### OPL_CUS_ORD_BR_003: Two lines on the same product count together
Validates: BR2, VR6
```gherkin
Given Alice is a registered customer
When the customer orders in "EUR"
  | Sku  | Quantity |
  | KEYB | 2        |
  | KEYB | 2        |
Then it is refused with "ORDER_STOCK_INSUFFICIENT"
```

#### OPL_CUS_ORD_BR_004: The day of an order is the day at the shop
Validates: BR4, BR7, SETTINGS:BR9
```gherkin
Given the time zone of the shop is "<Time zone>"
And the price of "BOOK" is scheduled to 25.00 "EUR" from "2027-01-01"
And Alice is a registered customer
And it is "<Moment>" in UTC
When the customer orders in "EUR"
  | Sku  | Quantity |
  | BOOK | 1        |
Then the order number is "<Number>"
And the order total is <Total> "EUR"
Examples:
  | Time zone        | Moment           | Number          | Total |
  | Asia/Ho_Chi_Minh | 2026-12-31 16:59 | ORD-2026-000001 | 20.00 |
  | Asia/Ho_Chi_Minh | 2026-12-31 17:00 | ORD-2027-000001 | 25.00 |
  | America/New_York | 2027-01-01 04:59 | ORD-2026-000001 | 20.00 |
  | America/New_York | 2027-01-01 05:00 | ORD-2027-000001 | 25.00 |
```

#### OPL_CUS_ORD_BR_005: A new time zone leaves an order as it is
Validates: BR4, BR7, SETTINGS:BR10
```gherkin
Given the price of "BOOK" is scheduled to 25.00 "EUR" from "2027-01-01"
And Alice is a registered customer
And it is "2026-12-31 17:30" in UTC
And the customer has ordered 1 "BOOK"
When the time zone of the shop is changed to "America/New_York"
Then the number of the order is still "ORD-2027-000001"
And the total of the order is still 25.00 "EUR"
```

### Permission Scenarios

#### OPL_ANY_ORD_PM_001: Someone who is not registered cannot order
Validates: BR1, VR4
```gherkin
Given Bob is signed in
When the customer orders in "EUR"
  | Sku  | Quantity |
  | BOOK | 1        |
Then it is refused with "CUSTOMER_NOT_REGISTERED"
```

### Field Validation Scenarios

#### OPL_CUS_ORD_FV_001: An order without lines is invalid
Validates: VR2
```gherkin
Given Alice is a registered customer
When the customer orders nothing in "EUR"
Then validation fails on "Lines" with "Lines must be provided."
```

#### OPL_CUS_ORD_FV_002: Field validation
Validates: VR1, VR3
```gherkin
Given Alice is a registered customer
When the customer orders in "<Currency>"
  | Sku  | Quantity   |
  | BOOK | <Quantity> |
Then validation fails on "<Property>" with "<Message>"
Examples:
  | Currency | Quantity | Property          | Message                                            |
  | EURO     | 1        | Currency          | Currency must be a three-letter ISO 4217 code.     |
  | EUR      | 0        | Lines[0].Quantity | Quantity must be between 1 and 10000.              |
  | EUR      | 10001    | Lines[0].Quantity | Quantity must be between 1 and 10000.              |
```

### Integration Scenarios

#### OPL_CUS_ORD_IN_001: A currency the provider does not know is refused
Validates: VR7
```gherkin
Given Alice is a registered customer
When the customer orders in "XXX"
  | Sku  | Quantity |
  | BOOK | 1        |
Then it is refused with "ORDER_CURRENCY_NOT_SUPPORTED"
```

#### OPL_CUS_ORD_IN_002: When the rate provider is down nothing is saved
Validates: BR3, VR8
```gherkin
Given Alice is a registered customer
And the exchange rate provider is down
When the customer orders in "USD"
  | Sku  | Quantity |
  | BOOK | 1        |
Then it is refused with "EXTERNAL_SERVICE_FAILED"
And the stock of "BOOK" is 10
And no notification is published
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR9, VR9 | No scenario places two orders at once. The mechanism is pinned on the product aggregate by `PRD_ANY_PRD_BR_001` in [`product-maintenance-specs.md`](../Products/product-maintenance-specs.md). |
| VR5 | No scenario orders an unknown or deleted product. |
| BR4 (partly) | No scenario orders while several price versions exist, nor re-reads an order after a price or name change. |
| BR5 (partly) | No scenario has a rate that forces rounding, or products in different currencies. |
| BR8 (partly) | No scenario makes the e-mail fail. |

## Edge Cases

### Boundary Conditions
- The 10000 limit applies per line, not per product: two lines of 6000 on one product pass VR3 and are then judged against the stock.
- The price in force and the year in the number go by the same moment, that of `PlacedDate`: an order that is placed around midnight never has the price of one day and the year of another.
- A request without `Lines` or `Currency` is refused earlier, with a framework 400 and no `errorCode`.

### System Integration Points
- When no conversion is needed, the order currency is only checked for its shape. A product priced in a non-existent code can therefore be ordered in that same code.
- The rate and the currency list are read before the transaction, so no lock is held during an HTTP call.
- The notification queue is in memory: a confirmation still queued when the process stops abruptly is lost. The e-mail sender shipped with the template only logs.

### Concurrency
- If stock is given back between loading the products and checking the stock, the domain guard can refuse with `PRODUCT_STOCK_INSUFFICIENT` (422, no diagnostic) instead of VR6. Retrying succeeds.
