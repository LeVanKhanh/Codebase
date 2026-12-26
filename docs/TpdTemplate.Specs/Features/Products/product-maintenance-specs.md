# Feature: Maintain and browse the catalogue

## Spec Links
- **Source Feature:** none (template example)
- **Existing Test Cases:** none (template example)
- **Depends on:** [`product-add-specs.md`](product-add-specs.md) (must stay consistent: same rules on name and category, and a deleted product keeps its SKU) · [`product-price-schedule-specs.md`](product-price-schedule-specs.md) (the price in force) · [`order-place-specs.md`](../Orders/order-place-specs.md) (a pending order blocks a deletion)
- **Citation prefix:** `MAINT:` · **Scenario-id prefixes:** `PUP_` (`ProductUpdate`), `PDL_` (`ProductDelete`), `PLS_` (`GetProductsPaged`), `CAD_` (`CategoryAdd`), `PRD_` (any change of a product)
- **Last synced:** 2026-12-26
- **Provenance:** every rule below is `[inferred-from-code]`: written from the example implementation, not from a PO decision.

> This spec groups six small handlers because they share one `.feature`. For a real product, split it
> into one slice per write (see the layout note in the [Spec Map](../README.md#known-gaps)).

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| none (template example) | Maintain the catalogue | An administrator renames, reclassifies and removes products and adds categories; everyone signed in browses the result | Active | 2026-12-26 |

## Persona
- **Administrator**: updates and deletes products, adds categories.
- **Any signed-in user**: browses products and categories.

**Goal:** Keep the catalogue correct without breaking orders in progress.

## Business Rules (PO input)
- **BR1:** Only an administrator can update or delete a product or add a category. Any signed-in user can read.
- **BR2:** An update changes the name and the category only. The SKU never changes; prices and stock have their own paths.
- **BR3:** Deleting a product hides it from every read and from new orders. Its SKU stays reserved, and existing orders keep their lines.
- **BR4:** A product in a `Pending` order cannot be deleted. `Confirmed` and `Cancelled` orders do not block it.
- **BR5:** The product detail shows the category name, the stock and every price version by effective date, future ones included.
- **BR6:** The catalogue shows the price in force today (UTC). It can be searched by a part of the name or of the SKU and filtered by category.
- **BR7:** The catalogue is sorted by name unless `Sku` or `StockQuantity` is asked for, ascending unless `Descending` is set.
- **BR8:** Lists are paged: `Page` starts at 1, `Limit` defaults to 10 and is kept between 1 and 50. Out-of-range values are corrected, not refused. A page past the end is empty.
- **BR9:** A category name is trimmed and unique.
- **BR10:** The categories are listed all at once, by name.
- **BR11:** Two people changing the same product do not overwrite each other: the second one to save is refused.
- **BR12:** Changes to the name, category, stock and deletion of a product are recorded in the change history.

## Target (Dev input)

| API | Handler | Policy |
|---|---|---|
| `PUT /api/v1/products/{id}` → 204 | `ProductUpdate.Handler` | `Policies.Admin` |
| `DELETE /api/v1/products/{id}` → 204 | `ProductDelete.Handler` | `Policies.Admin` |
| `GET /api/v1/products/{id}` | `GetProductById.Handler` | any authenticated user |
| `GET /api/v1/products` | `GetProductsPaged.Handler` | any authenticated user |
| `POST /api/v1/categories` → 201 | `CategoryAdd.Handler` | `Policies.Admin` |
| `GET /api/v1/categories` | `GetCategories.Handler` | any authenticated user |

## Code Files (Dev input Context)
- **Product handlers:** `src/TpdTemplate.Application/Features/Products/Commands/ProductUpdate.cs` · `src/TpdTemplate.Application/Features/Products/Commands/ProductDelete.cs` · `src/TpdTemplate.Application/Features/Products/Queries/GetProductById.cs` · `src/TpdTemplate.Application/Features/Products/Queries/GetProductsPaged.cs`
- **Category handlers:** `src/TpdTemplate.Application/Features/Categories/Commands/CategoryAdd.cs` · `src/TpdTemplate.Application/Features/Categories/Queries/GetCategories.cs`
- **Base validator:** `src/TpdTemplate.Application/Features/Products/Validators/ProductBaseValidator.cs` (shared with `ProductAdd`)
- **Errors:** `src/TpdTemplate.Application/Features/Products/Common/ProductErrors.cs` · `src/TpdTemplate.Application/Features/Categories/Common/CategoryErrors.cs` · `src/TpdTemplate.Application/Common/Errors/CommonErrors.cs`
- **Controllers:** `src/TpdTemplate.Api/Controllers/ProductsController.cs` · `src/TpdTemplate.Api/Controllers/CategoriesController.cs`
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Products/ProductMaintenance.feature` · `tests/TpdTemplate.Application.Tests/Steps/Products/ProductMaintenanceSteps.cs`

## Domain Dependencies
### Product
- Description: aggregate root. `Disable` is the soft delete; `Version` is the concurrency token renewed by every change.
- Code file: `src/TpdTemplate.Domain/Products/Product.cs` (token: `src/TpdTemplate.Domain/Primitives/AggregateRoot.cs`)

### Category
- Description: aggregate root with a unique name.
- Code file: `src/TpdTemplate.Domain/Categories/Category.cs`

### Order
- Description: read by the deletion guard (BR4).
- Code file: `src/TpdTemplate.Domain/Orders/Order.cs`

## External Systems (Dev input)
None.

## Inputs (Dev input)

### ProductUpdate
- **id:** int, required (route) - The product
- **Name:** string, required, at most 128 characters - New name; trimmed when stored
- **CategoryId:** int, required - An existing category

### ProductDelete, GetProductById
- **id:** int, required (route) - The product

### GetProductsPaged
- **Search:** string, optional - Part of the name or of the SKU
- **CategoryId:** int, optional - Keeps only this category
- **OrderBy:** string, optional, `Name`, `Sku` or `StockQuantity`, any case - Sort column
- **Descending:** bool, optional, default false - Sort direction
- **Page:** int, optional, default 1 - Page number
- **Limit:** int, optional, default 10, at most 50 - Page size

### CategoryAdd
- **Name:** string, required, at most 64 characters - Unique name
- **Description:** string, optional, at most 200 characters - Free text

## Output (Dev input)
- **ProductUpdate, ProductDelete:** no body
- **GetProductById:** `ProductId`, `Sku`, `Name`, `CategoryId`, `CategoryName`, `StockQuantity`, `Prices` (list of `Amount`, `Currency`, `EffectiveFrom`)
- **GetProductsPaged:** `CurrentPage`, `TotalItems`, `TotalPages`, `Items` (list of `ProductId`, `Sku`, `Name`, `StockQuantity`, `Price`, `Currency`)
- **CategoryAdd:** `CategoryId`
- **GetCategories:** list of `CategoryId`, `Name`, `Description`

## Validation Rules (Dev input)

### Product Validation
- **VR1:** `Name` is provided. 422 on `Name`: "Name must be provided."
- **VR2:** `Name` is at most 128 characters. 422 on `Name`: "Name must be at most 128 characters long."
- **VR3:** The category exists. 422 on `CategoryId`: "Category {id} does not exist."
- **VR4:** The product exists and is not deleted. 404 `PRODUCT_NOT_FOUND`: "Product {id} does not exist."
- **VR5:** The product is in no pending order when it is deleted. 422 `PRODUCT_HAS_PENDING_ORDERS`: "Product {id} is part of a pending order and cannot be deleted."
- **VR6:** The sort column is one of the three allowed. 422 on `OrderBy`: "Cannot sort by '{column}'."

### Category Validation
- **VR7:** `Name` is provided. 422 on `Name`: "Name must be provided."
- **VR8:** `Name` is at most 64 characters. 422 on `Name`: "Name must be at most 64 characters long."
- **VR9:** No category has this name. 422 on `Name`: "A category named '{name}' already exists."
- **VR10:** `Description` is at most 200 characters. 422 on `Description`: "Description must be at most 200 characters long."

### Concurrency
- **VR11:** The data did not change between read and save, and nobody added the same category in the meantime. Otherwise 409 `CONCURRENCY_CONFLICT`: "The data was changed by someone else. Reload it and try again."

## Scenario Matrix (Tester input)

Every scenario starts from this background; the sentences are those of the `.feature` file.

```gherkin
Given the products
  | Sku  | Stock | Price | Currency |
  | BOOK | 10    | 20.00 | EUR      |
  | KEYB | 3     | 99.00 | EUR      |
```

### Update a product

#### PUP_ADM_PRD_HP_001: Rename a product
Validates: BR2, BR5
```gherkin
Given Root is signed in as administrator
When the product "BOOK" is renamed to "DDD"
Then it succeeds
And the product "BOOK" is named "DDD" in category "Books"
```

#### PUP_ADM_PRD_NF_001: An unknown product cannot be renamed
Validates: VR4
```gherkin
When an unknown product is renamed
Then the resource is not found
```

### Delete a product

#### PDL_ADM_PRD_HP_001: A deleted product disappears from the catalogue
Validates: BR3
```gherkin
When the product "BOOK" is deleted
Then it succeeds
And the catalogue sorted by "sku" shows "KEYB"
```

#### PDL_ADM_PRD_BR_001: A product in a pending order cannot be deleted
Validates: BR4, VR5
```gherkin
Given Alice is a registered customer
And the customer has ordered 1 "BOOK"
When the product "BOOK" is deleted
Then it is refused with "PRODUCT_HAS_PENDING_ORDERS"
```

### Browse the catalogue

#### PLS_ANY_PRD_HP_001: The catalogue is sorted on request
Validates: BR7
```gherkin
Then the catalogue sorted by "stockQuantity" shows "KEYB, BOOK"
```

#### PLS_ANY_PRD_FV_001: Only listed columns are sortable
Validates: BR7, VR6
```gherkin
When the catalogue is sorted by "CreatedBy"
Then validation fails on "OrderBy" with "Cannot sort by 'CreatedBy'."
```

### Categories

#### CAD_ADM_CAT_BR_001: Category names are unique
Validates: BR9, VR9
```gherkin
When the category " Books " is added
Then validation fails on "Name" with "A category named 'Books' already exists."
```

### Concurrency

#### PRD_ANY_PRD_BR_001: Two people changing the same product do not overwrite each other
Validates: BR11, VR11
```gherkin
When two people change the stock of "BOOK" at the same time
Then it is refused with "CONCURRENCY_CONFLICT"
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR1 | The policies sit on the endpoints, so a scenario cannot reach them. `AuthenticationTests` (`tests/TpdTemplate.Api.Tests`) proves the one on `POST /api/v1/categories`; update and delete have no test. |
| BR6 | No scenario here searches or filters by category. The price in force is pinned by `PPS_ADM_PRC_HP_001` in [`product-price-schedule-specs.md`](product-price-schedule-specs.md). |
| BR8 | Not exercised on the catalogue. The shared paging is pinned by `OLS_CUS_ORD_BR_001` in [`order-queries-specs.md`](../Orders/order-queries-specs.md). |
| BR10 | No scenario lists the categories. |
| BR12 (partly) | The stock is pinned by `PSA_ADM_STK_HP_001` in [`product-stock-adjust-specs.md`](product-stock-adjust-specs.md). No scenario reads the history of a name, a category or a deletion; the mechanism is also pinned on orders by `OCS_ADM_ORD_HP_001` in [`order-change-status-specs.md`](../Orders/order-change-status-specs.md). |
| VR1, VR2, VR3 | No scenario updates with an invalid name or category. VR3 is pinned for `ProductAdd` by `PAD_ADM_PRD_FV_002`. |
| VR7, VR8, VR10 | No scenario adds a category with a missing or too long text; none adds a valid one either (only the API tests do). |
| BR2 (partly) | No scenario moves a product to another category. |
| BR4 (partly) | A deletion with a `Confirmed` order is pinned by `OCS_CUS_ORD_BR_001` in [`order-change-status-specs.md`](../Orders/order-change-status-specs.md); with a `Cancelled` order, by none. |
| BR5 (partly) | Only the name and the category name of the detail are checked, not the price versions. |

## Edge Cases

### Boundary Conditions
- Deleting a product twice answers 404 the second time: a deleted product is not found.
- The length of a name is checked before trimming.
- Sorting on equal values falls back to the product id, so pages do not overlap.
- Whether the search and the uniqueness of a category name ignore case depends on the collation of the database.

### System Integration Points
- A deleted product still gets its stock back when an order is cancelled (`STATUS:BR5`).
- An order placed while a product is being deleted cannot slip through: both change the product, so one of them is refused with VR11.
- There is no endpoint to rename or delete a category, or to restore a product. The stock has its own path: [`product-stock-adjust-specs.md`](product-stock-adjust-specs.md).
