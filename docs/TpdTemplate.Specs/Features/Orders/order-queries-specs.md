# Feature: Read and export orders

## Spec Links
- **Source Feature:** `feature-shop-time-zone`
- **Existing Test Cases:** none (template example)
- **Depends on:** [`order-place-specs.md`](order-place-specs.md) (the lines and prices shown are its snapshot) · [`customer-register-specs.md`](../Customers/customer-register-specs.md) (whose orders are "mine") · [`site-settings-change-specs.md`](../Settings/site-settings-change-specs.md) (the day of the shop)
- **Citation prefix:** `QUERY:` · **Scenario-id prefixes:** `OGT_` (`GetOrderById`), `OLS_` (`GetMyOrdersPaged`), `OEX_` (`ExportOrders`)
- **Last synced:** 2027-01-01
- **Provenance:** every rule below is `[inferred-from-code]`: written from the example implementation, not from a PO decision. Exception, from `feature-shop-time-zone`: that the export goes by the clock at the shop (BR7, BR8).

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| none (template example) | Follow and export orders | A customer finds their orders and reads the details; an administrator reads any order and exports a period to a spreadsheet | Active | 2026-12-26 |
| `feature-shop-time-zone` | The day of the shop | The export of a day has the orders of that day at the shop, with the time it was there | Active | 2027-01-01 |

## Persona
- **Customer**: lists and reads their own orders.
- **Administrator**: reads any order by id and exports the orders of a period.

**Goal:** Show each person the orders they may see, and give administrators a file to work with.

## Business Rules (PO input)
- **BR1:** A customer reads their own orders; an administrator reads any. Someone else's order is reported as not found, so that its existence does not leak.
- **BR2:** The detail shows the lines as they were sold: product name, quantity and unit price in the order currency.
- **BR3:** "My orders" lists only the orders of the signed-in person, administrators included. Someone who is not a customer gets an empty list, not an error.
- **BR4:** "My orders" is always newest first and can be filtered by status. The sorting parameters are ignored.
- **BR5:** Lists are paged: `Page` starts at 1, `Limit` defaults to 10 and is kept between 1 and 50. Out-of-range values are corrected, not refused. A page past the end is empty.
- **BR6:** Only an administrator can export.
- **BR7:** The export contains the orders of every customer, in every status, placed between two dates, both included. They are days of the shop (`SETTINGS:BR9`), by the time zone it has when somebody exports.
- **BR8:** The file is named `orders_<from>_<to>.xlsx` (dates as `yyyyMMdd`) and has one sheet, `Orders`, with a header row and the columns Number, Placed, Status, Customer, Total, Currency. Placed is the date and the time it was at the shop.

## Target (Dev input)

| API | Handler | Policy |
|---|---|---|
| `GET /api/v1/orders/{id}` | `GetOrderById.Handler` | any authenticated user; the handler enforces BR1 |
| `GET /api/v1/orders` | `GetMyOrdersPaged.Handler` | any authenticated user |
| `GET /api/v1/orders/export` | `ExportOrders.Handler` | `Policies.Admin` |

## Code Files (Dev input Context)
- **Handlers:** `src/TpdTemplate.Application/Features/Orders/Queries/GetOrderById.cs` · `src/TpdTemplate.Application/Features/Orders/Queries/GetMyOrdersPaged.cs` · `src/TpdTemplate.Application/Features/Orders/Queries/ExportOrders.cs`
- **Paging:** `src/TpdTemplate.Application/Common/Paging/Paging.cs`
- **Spreadsheet port:** `src/TpdTemplate.Application/Abstractions/Spreadsheets/ISpreadsheetWriter.cs`
- **Errors:** `src/TpdTemplate.Application/Features/Orders/Common/OrderErrors.cs`
- **Controller:** `src/TpdTemplate.Api/Controllers/OrdersController.cs`
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Orders/OrderQueries.feature` · `tests/TpdTemplate.Application.Tests/Steps/Orders/OrderQueriesSteps.cs`

## Domain Dependencies
### Order
- Description: the aggregate being read, with its lines and total.
- Code file: `src/TpdTemplate.Domain/Orders/Order.cs`

### Customer
- Description: decides which orders belong to the caller, and gives the name in the export.
- Code file: `src/TpdTemplate.Domain/Customers/Customer.cs`

## External Systems (Dev input)
None. The `.xlsx` file is written in process.

## Inputs (Dev input)

### GetOrderById
- **id:** int, required (route) - The order

### GetMyOrdersPaged
- **Status:** `OrderStatus`, optional - Keeps only this status
- **Page:** int, optional, default 1 - Page number
- **Limit:** int, optional, default 10, at most 50 - Page size

### ExportOrders
- **from:** date, required - First day, included
- **to:** date, required - Last day, included

## Output (Dev input)

### GetOrderById
- **OrderId, Number, Status, PlacedDate, Total, Currency:** the order
- **Lines:** list of `ProductId`, `ProductName`, `Quantity`, `UnitPrice`

### GetMyOrdersPaged
- **CurrentPage, TotalItems, TotalPages:** int - Position in the list
- **Items:** list of `OrderId`, `Number`, `Status`, `PlacedDate`, `Total`, `Currency`

### ExportOrders
- An `.xlsx` file (BR8)

## Validation Rules (Dev input)
- **VR1:** The order exists and is visible to the caller. 404 `ORDER_NOT_FOUND`: "Order(s) {id} not found, or you may not access them."
- **VR2:** `To` is not before `From`, and the period is at most 366 days, both ends included. 422 on `To`: "'To' must not be before 'From', and the period cannot exceed 366 days."
- **VR3:** `From` is provided. 422 on `From`: "From must be provided."

## Scenario Matrix (Tester input)

Every scenario starts from this background; the sentences are those of the `.feature` file.

```gherkin
Given the products
  | Sku  | Stock | Price | Currency |
  | BOOK | 10    | 20.00 | EUR      |
And Alice is a registered customer
And the customer has ordered 1 "BOOK"
And the customer has ordered 2 "BOOK"
```

### Read one order

#### OGT_CUS_ORD_HP_001: Read my order with its lines
Validates: BR1, BR2
```gherkin
When order 2 is requested
Then it succeeds
And the order shows 2 x "Product BOOK" for 40.00 "EUR"
```

#### OGT_CUS_ORD_PM_001: Someone else's order is not found
Validates: BR1, VR1
```gherkin
Given Bob is a registered customer
When order 1 is requested
Then the resource is not found
```

#### OGT_ADM_ORD_PM_002: An administrator reads any order
Validates: BR1
```gherkin
Given Root is signed in as administrator
When order 1 is requested
Then it succeeds
```

### List my orders

#### OLS_CUS_ORD_HP_001: List my orders, newest first
Validates: BR3, BR4, BR5
```gherkin
When page 1 of my orders is requested with 1 per page
Then the page shows order 2 out of 2
```

#### OLS_CUS_ORD_PM_001: Other customers' orders are not listed
Validates: BR3
```gherkin
Given Bob is a registered customer
When page 1 of my orders is requested with 10 per page
Then the page is empty
```

#### OLS_CUS_ORD_BR_001: A page far beyond the end is empty
Validates: BR5
```gherkin
When page 2147483647 of my orders is requested with 50 per page
Then it succeeds
And the page is empty
```

### Export

#### OEX_ADM_ORD_HP_001: Export the orders of a period
Validates: BR7, BR8
```gherkin
Given Root is signed in as administrator
When the orders from "2026-03-10" to "2026-03-10" are exported
Then the file "orders_20260310_20260310.xlsx" has 2 order rows
When the orders from "2026-03-11" to "2026-03-12" are exported
Then the file "orders_20260311_20260312.xlsx" has 0 order rows
```

#### OEX_ADM_ORD_BR_001: A day of the export is a day of the shop
Validates: BR7, SETTINGS:BR9
```gherkin
Given the time zone of the shop is "<Time zone>"
And it is "<Moment>" in UTC
And the customer has ordered 1 "BOOK"
When the orders from "2026-03-29" to "2026-03-29" are exported
Then the file "orders_20260329_20260329.xlsx" has <Rows> order rows
Examples:
  | Time zone        | Moment           | Rows |
  | Asia/Ho_Chi_Minh | 2026-03-28 16:59 | 0    |
  | Asia/Ho_Chi_Minh | 2026-03-28 17:00 | 1    |
  | Asia/Ho_Chi_Minh | 2026-03-29 16:59 | 1    |
  | Asia/Ho_Chi_Minh | 2026-03-29 17:00 | 0    |
  | Asia/Beirut      | 2026-03-28 21:59 | 0    |
  | Asia/Beirut      | 2026-03-28 22:00 | 1    |
  | Asia/Beirut      | 2026-03-29 20:59 | 1    |
  | Asia/Beirut      | 2026-03-29 21:00 | 0    |
```
On 29 March 2026 the clocks in Beirut go from 23:59 to 1:00: that day has no 0:00, and 23 hours.

#### OEX_ADM_ORD_BR_002: The time in the file is the time at the shop
Validates: BR8
```gherkin
Given the time zone of the shop is "Asia/Ho_Chi_Minh"
And it is "2026-03-28 17:30" in UTC
And the customer has ordered 1 "BOOK"
When the orders from "2026-03-29" to "2026-03-29" are exported
Then the file says that the order was placed on "2026-03-29 00:30"
```

#### OEX_ADM_ORD_FV_001: The period of an export
Validates: VR2, VR3
```gherkin
When the orders from "<From>" to "<To>" are requested as a file
Then validation fails on "<Property>" with "<Message>"

Examples:
  | From       | To         | Property | Message                                                                  |
  | 0001-01-01 | 0001-01-01 | From     | From must be provided.                                                   |
  | 2026-03-11 | 2026-03-10 | To       | 'To' must not be before 'From', and the period cannot exceed 366 days.   |
  | 2026-01-01 | 2027-01-02 | To       | 'To' must not be before 'From', and the period cannot exceed 366 days.   |
```

#### OEX_ADM_ORD_EC_001: The last representable day can be exported
Validates: BR7
```gherkin
Given the time zone of the shop is "<Time zone>"
When the orders from "9999-12-31" to "9999-12-31" are requested as a file
Then it succeeds
Examples:
  | Time zone        |
  | Asia/Ho_Chi_Minh |
  | America/New_York |
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR6 | The policy sits on the endpoint, so a scenario cannot reach it: `AuthenticationTests` (`tests/TpdTemplate.Api.Tests`) proves it. |
| BR3 (partly) | No scenario lists the orders of someone who is not a customer, or of an administrator. |
| BR4 (partly) | No scenario filters by status. |
| BR5 (partly) | No scenario uses the default page size or corrects an out-of-range value. |
| BR8 (partly) | The scenario checks the file name, the sheet and the number of rows, not the columns. |

## Edge Cases

### Boundary Conditions
- The API sends `PlacedDate` in UTC. The site shows it in the time zone of the user (`FOLLOW:BR6`); the export has the time at the shop (BR8), so the two can differ for an administrator who is elsewhere.
- An export from a date to the same date covers one full day of the shop. Where the clocks change on that day, it has 23 or 25 hours.
- After a change of the time zone of the shop, the same two dates can give other orders than before.
- An omitted `from` reads as 0001-01-01, which VR3 refuses; an omitted `to` is then before `from`, which VR2 refuses.
- A page number far beyond the end does not overflow: the page is empty and the totals stay correct.
- The number of a listed order can only be null while its placement is not committed yet, so callers never see it null.

### Performance Considerations
- The export loads the whole period in memory; VR2 is what bounds it.
