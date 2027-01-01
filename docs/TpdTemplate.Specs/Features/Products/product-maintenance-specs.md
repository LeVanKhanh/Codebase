# Feature: Maintain and browse the catalogue

## Spec Links
- **Source Feature:** `feature-shop-time-zone`
- **Existing Test Cases:** none (template example)
- **Depends on:** [`product-add-specs.md`](product-add-specs.md) (must stay consistent: same rules on name, category, description and picture, and a deleted product keeps its SKU) · [`product-price-schedule-specs.md`](product-price-schedule-specs.md) (the price in force) · [`order-place-specs.md`](../Orders/order-place-specs.md) (a pending order blocks a deletion) · [`site-settings-change-specs.md`](../Settings/site-settings-change-specs.md) (the day of the shop)
- **Citation prefix:** `MAINT:` · **Scenario-id prefixes:** `PUP_` (`ProductUpdate`), `PDL_` (`ProductDelete`), `PLS_` (`GetProductsPaged`), `CAD_` (`CategoryAdd`), `PRD_` (any change of a product)
- **Last synced:** 2027-01-01
- **Provenance:** the rules below are `[inferred-from-code]`: written from the example implementation, not from a PO decision. Exceptions, from `feature-menu-cards`: BR13 to BR16, VR12 to VR14, and what BR1, BR2, BR6 and BR12 say about visitors, descriptions and pictures; from `feature-shop-time-zone`: that today is the day at the shop (BR6, BR14).

> This spec groups six small handlers because they share one `.feature`. For a real product, split it
> into one slice per write (see the layout note in the [Spec Map](../README.md#known-gaps)).

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| none (template example) | Maintain the catalogue | An administrator renames, reclassifies and removes products and adds categories; everyone signed in browses the result | Active | 2026-12-26 |
| `feature-menu-cards` | A menu with pictures | Visitors read the catalogue too; a product has a description and a picture; the search forgives missing accents | Active | 2026-12-30 |
| `feature-shop-time-zone` | The day of the shop | The catalogue shows the price of the day it is at the shop | Active | 2027-01-01 |

## Persona
- **Administrator**: updates and deletes products, adds categories.
- **Anybody**, signed in or not: browses products and categories.
- **Any signed-in user**: also reads the detail of a product.

**Goal:** Keep the catalogue correct without breaking orders in progress.

## Business Rules (PO input)
- **BR1:** Only an administrator can update or delete a product or add a category. Everybody can read the catalogue and the categories, without signing in. Any signed-in user can read the product detail.
- **BR2:** An update replaces the name, the category, the description and the picture, and nothing else: a description or a picture that is left out is removed. The SKU never changes; prices and stock have their own paths.
- **BR3:** Deleting a product hides it from every read and from new orders. Its SKU stays reserved, and existing orders keep their lines.
- **BR4:** A product in a `Pending` order cannot be deleted. `Confirmed` and `Cancelled` orders do not block it.
- **BR5:** The product detail shows the category name, the stock and every price version by effective date, future ones included.
- **BR6:** The catalogue shows the price in force today, the day it is at the shop (`SETTINGS:BR9`). It can be searched by a part of the name, of the description or of the SKU and filtered by category.
- **BR7:** The catalogue is sorted by name unless `Sku` or `StockQuantity` is asked for, ascending unless `Descending` is set.
- **BR8:** Lists are paged: `Page` starts at 1, `Limit` defaults to 10 and is kept between 1 and 50. Out-of-range values are corrected, not refused. A page past the end is empty.
- **BR9:** A category name is trimmed and unique.
- **BR10:** The categories are listed all at once, by name.
- **BR11:** Two people changing the same product do not overwrite each other: the second one to save is refused.
- **BR12:** Changes to the name, category, description, picture, stock and deletion of a product are recorded in the change history.
- **BR13:** The search ignores upper and lower case and Vietnamese accents, in what is typed and in what is found: "ca phe" and "CÀ PHÊ" both find "Cà phê sữa đá". "đ" counts as "d".
- **BR14:** The catalogue says of each product whether it can be ordered now: it has at least one unit in stock and a price in force today. Only an administrator gets the exact stock there.
- **BR15:** A product can have a description, trimmed when stored. An empty one counts as none.
- **BR16:** A product can have one picture. It is the name of a picture file that comes with the site, never an address elsewhere: another company would then learn who looks at the menu. An empty one counts as none.

## Target (Dev input)

| API | Handler | Policy |
|---|---|---|
| `PUT /api/v1/products/{id}` → 204 | `ProductUpdate.Handler` | `Policies.Admin` |
| `DELETE /api/v1/products/{id}` → 204 | `ProductDelete.Handler` | `Policies.Admin` |
| `GET /api/v1/products/{id}` | `GetProductById.Handler` | any authenticated user |
| `GET /api/v1/products` | `GetProductsPaged.Handler` | `[AllowAnonymous]` |
| `POST /api/v1/categories` → 201 | `CategoryAdd.Handler` | `Policies.Admin` |
| `GET /api/v1/categories` | `GetCategories.Handler` | `[AllowAnonymous]` |

## Code Files (Dev input Context)
- **Search without accents:** `src/TpdTemplate.Domain/Primitives/SearchableText.cs`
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
- **Description:** string, optional, at most 200 characters - What is in it; trimmed when stored
- **Picture:** string, optional, at most 64 characters - Name of its picture file

### ProductDelete, GetProductById
- **id:** int, required (route) - The product

### GetProductsPaged
- **Search:** string, optional, at most 100 characters - Part of the name, of the description or of the SKU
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
- **GetProductById:** `ProductId`, `Sku`, `Name`, `Description` (or null), `Picture` (or null), `CategoryId`, `CategoryName`, `StockQuantity`, `Prices` (list of `Amount`, `Currency`, `EffectiveFrom`)
- **GetProductsPaged:** `CurrentPage`, `TotalItems`, `TotalPages`, `Items` (list of `ProductId`, `Sku`, `Name`, `Description` (or null), `Picture` (or null), `CanBeOrdered`, `StockQuantity` (null unless an administrator asks), `Price`, `Currency` (null without a price in force))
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
- **VR12:** `Description` is at most 200 characters. 422 on `Description`: "Description must be at most 200 characters long."
- **VR13:** `Picture` is a file name of at most 64 characters: lower-case letters without accents, digits and hyphens, then `.webp`, `.avif`, `.jpg`, `.jpeg` or `.png`. 422 on `Picture`: "Picture must be a file name such as 'latte.webp', at most 64 characters long."
- **VR14:** `Search` is at most 100 characters. 422 on `Search`: "Search must be at most 100 characters long."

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

#### PUP_ADM_PRD_HP_002: Describe a product, then take the description away
Validates: BR2, BR15, BR16
```gherkin
Given Root is signed in as administrator
When the product "BOOK" gets the description " Printed on paper " and the picture "book.webp"
Then it succeeds
And the product "BOOK" has the description "Printed on paper" and the picture "book.webp"
When the product "BOOK" is updated without a description and a picture
Then the product "BOOK" has no description and no picture
```

#### PUP_ADM_PRD_BR_001: A new description is recorded
Validates: BR12
```gherkin
Given Root is signed in as administrator
When the product "BOOK" gets the description "Printed on paper" and the picture "book.webp"
Then the history of product "BOOK" shows "Description" and "Picture", changed by "Test|Root"
```

#### PUP_ADM_PRD_FV_001: A description or a picture that is not valid
Validates: BR16, VR12, VR13
```gherkin
Given Root is signed in as administrator
When the product "BOOK" is updated with a <Property> of "<Value>"
Then the outcome is "<Outcome>"
Examples:
  | Property    | Value                         | Outcome                                                                        |
  | Description | 200 letters                   | success                                                                        |
  | Description | 201 letters                   | Description must be at most 200 characters long.                               |
  | Picture     | 59 letters and ".webp"        | success                                                                        |
  | Picture     | 60 letters and ".webp"        | Picture must be a file name such as 'latte.webp', at most 64 characters long.  |
  | Picture     | https://example.com/book.webp | Picture must be a file name such as 'latte.webp', at most 64 characters long.  |
  | Picture     | ../book.webp                  | Picture must be a file name such as 'latte.webp', at most 64 characters long.  |
  | Picture     | book.svg                      | Picture must be a file name such as 'latte.webp', at most 64 characters long.  |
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

#### PLS_ANY_PRD_HP_002: The search forgives missing accents
Validates: BR6, BR13
```gherkin
Given the products
  | Sku     | Name          | Description          |
  | CF-MILK | Cà phê sữa đá | Cà phê phin, sữa đặc |
  | TE-PEAC | Trà đào       | Trà đen, hương thảo  |
When somebody searches the catalogue for "<Search>"
Then the catalogue shows "<Found>"
Examples:
  | Search     | Found   |
  | ca phe     | CF-MILK |
  | CÀ PHÊ SỮA | CF-MILK |
  | sua da     | CF-MILK |
  | dao        | TE-PEAC |
  | huong thao | TE-PEAC |
  | te-p       | TE-PEAC |
```

#### PLS_ANY_PRD_EC_001: A search with something that is no character
Validates: BR13
```gherkin
Given the product "TE-PEAC" is named "Trà đào"
When somebody searches the catalogue for "dao", with the code U+FFFE in it, which Unicode gives to no character
Then the catalogue shows "TE-PEAC"
```

#### PLS_ANY_PRD_FV_002: The length of a search
Validates: VR14
```gherkin
When somebody searches the catalogue for "<Search>"
Then the outcome is "<Outcome>"
Examples:
  | Search      | Outcome                                        |
  | 100 letters | success                                        |
  | 101 letters | Search must be at most 100 characters long.    |
```

#### PLS_ANY_PRD_BR_001: Whether a product can be ordered
Validates: BR14
```gherkin
Given the product "BOOK" has <Stock> units and a price from <From>
When somebody reads the catalogue
Then "BOOK" <Result>
Examples:
  | Stock | From     | Result               |
  | 1     | today    | can be ordered       |
  | 0     | today    | cannot be ordered    |
  | 1     | tomorrow | cannot be ordered    |
```

#### PLS_ANY_PRD_PM_001: Who reads the catalogue, and who sees the stock
Validates: BR1, BR14
```gherkin
Given <Person>
When they read the catalogue
Then it succeeds
And the stock of "BOOK" there is <Stock>
Examples:
  | Person                               | Stock     |
  | somebody is not signed in            | not given |
  | Alice is a registered customer       | not given |
  | Root is signed in as administrator   | 10        |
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
| BR1 (partly) | The policies sit on the endpoints, so a scenario cannot reach them. That a visitor may read the catalogue and the categories, and not a product detail, has to be proven in `tests/TpdTemplate.Api.Tests`. `AuthenticationTests` (`tests/TpdTemplate.Api.Tests`) proves the one on `POST /api/v1/categories`; update and delete have no test. |
| BR6 (partly) | No scenario here filters by category; `MEN_ANY_PRD_HP_002` in [`product-menu-specs.md`](product-menu-specs.md) does. The price in force is pinned by `PPS_ADM_PRC_HP_001` in [`product-price-schedule-specs.md`](product-price-schedule-specs.md). |
| BR8 | Not exercised on the catalogue. The shared paging is pinned by `OLS_CUS_ORD_BR_001` in [`order-queries-specs.md`](../Orders/order-queries-specs.md). |
| BR10 | No scenario lists the categories. |
| BR12 (partly) | The stock is pinned by `PSA_ADM_STK_HP_001` in [`product-stock-adjust-specs.md`](product-stock-adjust-specs.md). The description and the picture by `PUP_ADM_PRD_BR_001`. No scenario reads the history of a name, a category or a deletion; the mechanism is also pinned on orders by `OCS_ADM_ORD_HP_001` in [`order-change-status-specs.md`](../Orders/order-change-status-specs.md). |
| VR1, VR2, VR3 | No scenario updates with an invalid name or category. VR3 is pinned for `ProductAdd` by `PAD_ADM_PRD_FV_002`. |
| VR7, VR8, VR10 | No scenario adds a category with a missing or too long text; none adds a valid one either (only the API tests do). |
| BR2 (partly) | No scenario moves a product to another category. |
| BR4 (partly) | A deletion with a `Confirmed` order is pinned by `OCS_CUS_ORD_BR_001` in [`order-change-status-specs.md`](../Orders/order-change-status-specs.md); with a `Cancelled` order, by none. |
| BR5 (partly) | Only the name and the category name of the detail are checked, not the price versions. |

## Edge Cases

### Boundary Conditions
- Deleting a product twice answers 404 the second time: a deleted product is not found.
- The length of a name, a description or a search is checked before trimming.
- What Unicode does not accept as a character counts for nothing in a search, and in what is searched. The name itself is stored as entered.
- Sorting on equal values falls back to the product id, so pages do not overlap.
- Whether the uniqueness of a category name ignores case depends on the collation of the database. The search does not depend on it (BR13).
- Everybody may sort by `StockQuantity`. The order tells which product has more units, not how many. Accepted: the site does not offer it.
- Any signed-in user still reads the exact stock and the prices of the future in the product detail (BR5). The site does not show it to them.
- A request to update that was written before descriptions existed removes the description and the picture (BR2).
- The API does not check that the picture file exists. When it does not, the menu shows a drawing (`MENU:BR3`).

### System Integration Points
- A deleted product still gets its stock back when an order is cancelled (`STATUS:BR5`).
- An order placed while a product is being deleted cannot slip through: both change the product, so one of them is refused with VR11.
- There is no endpoint to rename or delete a category, or to restore a product. The stock has its own path: [`product-stock-adjust-specs.md`](product-stock-adjust-specs.md).
