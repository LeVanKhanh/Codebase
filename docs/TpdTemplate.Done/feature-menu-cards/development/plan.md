# Development: action plan

Owner: `development-agent`. Starts when the specs are approved.

**Architecture documents used:** `FrontEnd/quick-guide.md`; for the back end its quick guide, `test-conventions.md`, `authorization-design.md`, `data-accessor-design.md`

**Design:**

- The search compares a stored text without accents, `Product.SearchText`, and not a collation: the same rule then holds in SQL Server and in the SQLite of the tests, and "đ" counts as "d", which no
  collation that ignores accents does for Vietnamese.
- The pictures of the products are part of the build of the client. A name that is not among them is known without a request, and gets the drawing.
- The files of the font are in the repository, next to their licence: no new package, and nothing is loaded from another site.

## Rule to code

Paths of the client start at `src/TpdTemplate.Client/src/`, those of the back end at `src/`.

| Rule | Enforced in | Refusal code | State |
|---|---|---|---|
| `MENU:BR1`, `MAINT:BR1` | `app/router.ts`; `[AllowAnonymous]` on both lists in `ProductsController`, `CategoriesController` | | done |
| `MENU:BR2`, `BR3`, `BR10`, `BR12` | `features/products/ProductCard.vue`, `shared/shop/productPictures.ts` | | done |
| `MENU:BR4`, `BR16` | `features/products/ProductList.vue` | | done |
| `MENU:BR5` | `features/products/CategoryButtons.vue`; an unknown category: `ProductsPage.vue` | | done |
| `MENU:BR6` to `BR9` | `features/products/ProductsPage.vue`, `filters.ts`, `api.ts` | | done |
| `MENU:BR11` | `app/userChange.ts` | | done |
| `MENU:BR13` | `ProductCard.vue`, `CategoryButtons.vue`: `primary` and `secondary` | | done |
| `MENU:BR14`, `BR15` | the same; `app/App.vue`, `shared/ui/LanguageSwitch.vue` for the size of the buttons in the header; `shared/ui/ErrorAlert.vue` for "Try again"; `vite.config.ts` for the one that closes a confirmation | | done |
| `MAINT:BR2`, `BR15`, `BR16`, `VR12`, `VR13`, `ADD:BR6`, `BR7`, `VR11`, `VR12` | `Product`, `ProductBaseValidator`, `ProductAdd`, `ProductUpdate` | 422 on the field | done |
| `MAINT:BR6`, `BR13` | `SearchableText`, `Product.SearchText`, `GetProductsPaged` | | done |
| `MAINT:VR14` | `GetProductsPaged.Validator`; `features/products/ProductsPage.vue`, `filters.ts` | 422 on `Search` | done |
| `MAINT:BR12` | `AuditSaveChangesInterceptor`; `SearchText` is left out with `[HistoryIgnored]` | | done |
| `MAINT:BR14` | `GetProductsPaged`: `CanBeOrdered`; `StockQuantity` is null unless an administrator asks | | done |
| `SHOP:BR1`, `BR7` | `currencies` in `shared/shop/shop.ts`, `features/cart/CartPage.vue` | | done |
| `SHOP:BR6`, `BR8`, `BR9` | `shared/shop/`: `font.css`, `heading-font/`, `products/`, `README.md` | | done |

## Steps, in build order

| # | Layer or part | Files to add or change | State |
|---|---|---|---|
| 1 | Domain, use cases, API | see above | done |
| 2 | Schema and sample products | migration `ProductDescriptionPicture`, `DatabaseInitializer` | done |
| 3 | The shop: pictures, font, currencies | `shared/shop/` | done |
| 4 | The page | `features/products/`, instead of `ProductTable.vue` | done |
| 5 | Guides | `README.md`, those of the client and of the shop, `quick-guide.md`, `review-checklist.md`, `authorization-design.md`, `exchange-rate-spec.md` | done |

## Also needed

- **Schema or data:** the migration adds `Description`, `Picture` and `SearchText` to `Product`, and fills `SearchText` for the products that exist. Tried on SQL Server LocalDB: up from the first
  migration with a product in it, down, up again, and the idempotent script twice.
- **Settings and permissions:** the lists of products and of categories are now public.
- **Parts no agent owns:** in four guides under `TpdTemplate.Architecture`, only names and facts that this change made untrue. A person reads them in the review.

## Contract for the tests

- `GET /api/v1/products`: each item also has `description`, `picture`, `canBeOrdered`; `stockQuantity` is null unless an administrator asks. `POST` and `PUT` take `description` and `picture`, both optional.
- A card is an `article` with the name as `h2`. The category that is chosen has `aria-pressed="true"`.
- `shop.currencies` can be changed in a test.
- `app/userChange.ts` is used by `main.ts` and by `app/testing.ts`, so a test of the whole site clears the data as the site does.

## Result

2026-12-30, on `c3c528b` with this change:

- `dotnet build`: 0 warnings, 0 errors. No model change without a migration.
- `vue-tsc --build`: 0 errors. `eslint . --max-warnings 0`: 0 problems. `vite build` and `storybook build`: succeeded.
- Looked at in the browser: 375 and 1366 pixels wide, light and dark, English and Vietnamese, as a visitor and as an administrator, with a product sold out, one without a price, one without a picture.

2026-12-31, after the review, on `83cc710` with the corrections:

- The same commands: no error, no warning, no model change without a migration.
- The migration also removes accents that are stored as characters of their own. Tried on SQL Server LocalDB with five names, each written in both ways: the search text is the one that the domain makes.
  A database that already has this migration keeps the old text of such a name until the product is updated.

**Open:** nothing. Q1 and Q2 in [challenge.md](../specs/challenge.md), whole dong and exchange rates for VND, are settled: they stay as they are.
