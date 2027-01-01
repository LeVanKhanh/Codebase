# Feature: Add a product

## Spec Links
- **Source Feature:** `feature-shop-time-zone`
- **Existing Test Cases:** none (template example)
- **Depends on:** [`product-maintenance-specs.md`](product-maintenance-specs.md) (must stay consistent: same rules on name, category, description and picture, and a deleted product keeps its SKU) · [`site-settings-change-specs.md`](../Settings/site-settings-change-specs.md) (the day of the shop)
- **Citation prefix:** `ADD:` · **Scenario-id prefix:** `PAD_ADM_PRD`
- **Last synced:** 2027-01-01
- **Provenance:** the rules below are `[inferred-from-code]`: written from the example implementation, not from a PO decision. Exceptions, from `feature-menu-cards`: BR6, BR7, VR11 and VR12; from `feature-shop-time-zone`: that the day in BR3 is a day of the shop.

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| none (template example) | Add a product | An administrator adds a product with its stock and first price, and it can be ordered at once | Active | 2026-12-26 |
| `feature-menu-cards` | A menu with pictures | A product can have a description and a picture from the start | Active | 2026-12-30 |
| `feature-shop-time-zone` | The day of the shop | The first price counts from the day it is at the shop | Active | 2027-01-01 |

## Persona
- **Administrator**: maintains the catalogue.

**Goal:** Put a product on sale in one step, with a reference nobody else uses.

## Business Rules (PO input)
- **BR1:** Only an administrator can add a product.
- **BR2:** The SKU identifies a product. It is trimmed and stored in upper case, and it is unique, deleted products included.
- **BR3:** A product starts with one price, in force from the day of the shop on which it is added (`SETTINGS:BR9`). That price sets the currency of the product.
- **BR4:** A product belongs to an existing category.
- **BR5:** The initial stock can be zero, never negative.
- **BR6:** A product can have a description, trimmed when stored. An empty one counts as none.
- **BR7:** A product can have one picture. It is the name of a picture file that comes with the site, never an address elsewhere: another company would then learn who looks at the menu. An empty one counts as none.

## Target (Dev input)
- **API:** `POST /api/v1/products` → 201 with a `Location` header. Policy: `Policies.Admin`.
- **Handler:** `ProductAdd.Handler`

## Code Files (Dev input Context)
- **Handler + validator:** `src/TpdTemplate.Application/Features/Products/Commands/ProductAdd.cs`
- **Base validator:** `src/TpdTemplate.Application/Features/Products/Validators/ProductBaseValidator.cs` (shared with `ProductUpdate`)
- **Errors:** `src/TpdTemplate.Application/Features/Products/Common/ProductErrors.cs` · `src/TpdTemplate.Application/Common/Errors/CommonErrors.cs`
- **Controller:** `src/TpdTemplate.Api/Controllers/ProductsController.cs`
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Products/ProductAdd.feature` · `tests/TpdTemplate.Application.Tests/Steps/Products/ProductAddSteps.cs`

## Domain Dependencies
### Product
- Description: aggregate root. Normalizes the SKU and creates the first price version.
- Code file: `src/TpdTemplate.Domain/Products/Product.cs` (prices: `src/TpdTemplate.Domain/Products/ProductPrice.cs`)

### Category
- Description: referenced by id.
- Code file: `src/TpdTemplate.Domain/Categories/Category.cs`

## External Systems (Dev input)
None.

## Inputs (Dev input)
- **Sku:** string, required, at most 32 characters - Reference of the product
- **Name:** string, required, at most 128 characters - Display name; trimmed when stored
- **CategoryId:** int, required - An existing category
- **Description:** string, optional, at most 200 characters - What is in it; trimmed when stored
- **Picture:** string, optional, at most 64 characters - Name of its picture file
- **StockQuantity:** int, 0 or more - Units available
- **Price:** decimal, greater than 0 - First price; stored with 2 decimals
- **Currency:** string, required, three letters, any case - Currency of the price

## Output (Dev input)
- **ProductId:** int - Identifier of the product

## Validation Rules (Dev input)
All are field rules: 422, reported by property, without an `errorCode`, except VR10.

### Identity Validation
- **VR1:** `Sku` is provided. Message: "Sku must be provided."
- **VR2:** `Sku` is at most 32 characters. Message: "Sku must be at most 32 characters long."
- **VR3:** No product, deleted or not, has this SKU. Message: "A product with SKU '{SKU}' already exists."

### Description Validation
- **VR4:** `Name` is provided. Message: "Name must be provided."
- **VR5:** `Name` is at most 128 characters. Message: "Name must be at most 128 characters long."
- **VR6:** The category exists. Message: "Category {id} does not exist."
- **VR11:** `Description` is at most 200 characters. Message: "Description must be at most 200 characters long."
- **VR12:** `Picture` is a file name of at most 64 characters: lower-case letters without accents, digits and hyphens, then `.webp`, `.avif`, `.jpg`, `.jpeg` or `.png`. Message: "Picture must be a file name such as 'latte.webp', at most 64 characters long."

### Stock and Price Validation
- **VR7:** `StockQuantity` is not negative. Message: "StockQuantity cannot be negative."
- **VR8:** `Price` is greater than 0. Message: "Price must be greater than 0."
- **VR9:** `Currency` is three ASCII letters. Message: "Currency must be a three-letter ISO 4217 code."

### Concurrency
- **VR10:** Nobody added the same SKU in the meantime (unique index). Otherwise 409 `CONCURRENCY_CONFLICT`: "The data was changed by someone else. Reload it and try again."

## Scenario Matrix (Tester input)

Every scenario starts from this background; the sentences are those of the `.feature` file.

```gherkin
Given the products
  | Sku  | Stock | Price | Currency |
  | BOOK | 10    | 20.00 | EUR      |
```

### Happy Path Scenarios

#### PAD_ADM_PRD_HP_001: Add a product with its first price
Validates: BR2, BR3
```gherkin
When a product " pen " is added with stock 5 at 2.50 "eur"
Then it succeeds
And the product "PEN" costs 2.50 "EUR" today
```

#### PAD_ADM_PRD_HP_002: Add a product with a description and a picture
Validates: BR6, BR7
```gherkin
When a product "PEN" is added with the description " Blue ink " and the picture "pen.webp"
Then it succeeds
And the product "PEN" has the description "Blue ink" and the picture "pen.webp"
```

### Field Validation Scenarios

#### PAD_ADM_PRD_FV_001: Field validation
Validates: BR2, BR5, VR1, VR3, VR7, VR8, VR9
```gherkin
When a product "<Sku>" is added with stock <Stock> at <Price> "<Currency>"
Then validation fails on "<Property>" with "<Message>"
Examples:
  | Sku  | Stock | Price | Currency | Property      | Message                                        |
  |      | 1     | 1     | EUR      | Sku           | Sku must be provided.                          |
  | book | 1     | 1     | EUR      | Sku           | A product with SKU 'BOOK' already exists.      |
  | PEN  | -1    | 1     | EUR      | StockQuantity | StockQuantity cannot be negative.              |
  | PEN  | 1     | 0     | EUR      | Price         | Price must be greater than 0.                  |
  | PEN  | 1     | 0.001 | EUR      | Price         | Price must be greater than 0.                  |
  | PEN  | 1     | 1     | EU       | Currency      | Currency must be a three-letter ISO 4217 code. |
```

#### PAD_ADM_PRD_FV_002: The category must exist
Validates: BR4, VR6
```gherkin
When a product is added to an unknown category
Then validation fails on "CategoryId" with "Category 999 does not exist."
```

#### PAD_ADM_PRD_FV_003: A description or a picture that is not valid
Validates: BR7, VR11, VR12
```gherkin
When a product "PEN" is added with a <Property> of "<Value>"
Then validation fails on "<Property>" with "<Message>"
Examples:
  | Property    | Value                        | Message                                                                       |
  | Description | 201 letters                  | Description must be at most 200 characters long.                              |
  | Picture     | https://example.com/pen.webp | Picture must be a file name such as 'latte.webp', at most 64 characters long. |
```

### Business Rule Scenarios

#### PAD_ADM_PRD_BR_001: The SKU of a deleted product stays reserved
Validates: BR2, VR3
```gherkin
Given the product "BOOK" is deleted
When a product "BOOK" is added with stock 1 at 1 "EUR"
Then validation fails on "Sku" with "A product with SKU 'BOOK' already exists."
```

#### PAD_ADM_PRD_BR_002: The first price starts on the day it is at the shop
Validates: BR3, SETTINGS:BR9
```gherkin
Given the time zone of the shop is "<Time zone>"
And it is "2026-03-10 18:00" in UTC
When a product "PEN" is added with stock 5 at 2.50 "EUR"
Then the first price of "PEN" starts on "<Day>"
And the product "PEN" costs 2.50 "EUR" today
Examples:
  | Time zone        | Day        |
  | Asia/Ho_Chi_Minh | 2026-03-11 |
  | America/New_York | 2026-03-10 |
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR1 | The policy sits on the endpoint, so a scenario cannot reach it: `AuthenticationTests` (`tests/TpdTemplate.Api.Tests`) proves it. |
| VR2, VR4, VR5 | No scenario sends a too long SKU, or a missing or too long name. |
| VR10 | No scenario adds one SKU twice at the same time. In-memory SQLite could not prove it either: the translation to 409 is specific to SQL Server. |

## Edge Cases

### Boundary Conditions
- The length of `Sku`, `Name` and `Description` is checked before trimming: 32 characters plus a space are refused.
- A price is rounded to 2 decimals before it is compared with 0, so 0.001 is refused.
- VR9 checks the shape only: a non-existent code such as `XXX` is accepted. Ordering that product in another currency then fails at the rate provider (`PLACE:VR8`).
- A request without a required text field is refused earlier, with a framework 400 and no `errorCode`.

### Related Feature Scenarios
- Later prices: [`product-price-schedule-specs.md`](product-price-schedule-specs.md).
- The stock after creation: it moves when orders are placed or cancelled, and when an administrator adjusts it, see [`product-stock-adjust-specs.md`](product-stock-adjust-specs.md).
