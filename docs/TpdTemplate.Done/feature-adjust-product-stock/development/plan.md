# Development: action plan

Owner: `development-agent`. Specs approved at the commit named in the [feature page](../README.md).

**Architecture documents used:** both quick guides · validation-workflow §3–5 · exceptions §4–5. **Reference code:** `ProductUpdate`, `OrderPlace` (limit of a
quantity), `ValidateStockAvailability` (diagnostic), `GetMyCustomer`; `RegisterCustomerForm.vue`, `orders/queries.ts`, `ProductsPage.vue`.

## Rule to code

| Rule | Enforced in | Refusal code | State |
|---|---|---|---|
| `STOCK:BR1` | `src/TpdTemplate.Api/Controllers/ProductsController.cs:50`, `Policies.Admin` | 403 | done |
| `STOCK:BR2` | `src/TpdTemplate.Domain/Products/Product.cs:82`, `AdjustStock`: moves the stock it has now | | done |
| `STOCK:BR3`, `VR3` | `ProductStockAdjust.cs:33`, a guard in the handler before the change; `Product.ReserveStock` stays the last line of defence | `PRODUCT_ADJUSTMENT_EXCEEDS_STOCK`, with a diagnostic | done |
| `STOCK:BR4`, `VR1` | `ProductStockAdjust.cs:19`, the validator | none, on `Quantity` | done |
| `STOCK:BR5` | existing: `[HistoryReadable("Stock")]` and the audit interceptor | | done |
| `STOCK:BR6`, `VR2` | `ProductStockAdjust.cs:29`, the load through the soft-delete filter | `PRODUCT_NOT_FOUND` | done |
| `STOCK:BR7` | `ProductsPage.vue` asks `useCurrentUser`; `ProductTable.vue` has `canAdjust` | | done |
| `STOCK:BR8` | `AdjustStockModal.vue` (one sending at a time), `useAdjustStock` (no retry) | | done |
| `STOCK:BR9`, `VR4` | `Product.cs:90` | `PRODUCT_STOCK_TOO_HIGH` | done |
| `STOCK:VR5` | existing: `MarkChanged()` and the version of the product | `CONCURRENCY_CONFLICT` | done |
| `USER:BR1`, `BR3` | `GetCurrentUser.Handler`: reads `ICurrentUser` only | | done |
| `USER:BR2` | same role as `Policies.Admin`: `ICurrentUser.IsAdmin` | | done |

## Steps, in build order

| # | Layer or part | Files to add or change | State |
|---|---|---|---|
| 1 | Domain | `Products/Product.cs` | done |
| 2 | Application | `Products/Commands/ProductStockAdjust.cs` (new), `Products/Common/ProductErrors.cs`, `Common/Exceptions/ValidationDiagnosticCatalog.cs`, `Users/Queries/GetCurrentUser.cs` (new) | done |
| 3 | Api | `ProductsController.cs`, `UsersController.cs` (new) | done |
| 4 | Web client, data | `features/users/api.ts`, `queries.ts` (new); `features/products/api.ts`, `queries.ts` | done |
| 5 | Web client, screen | `AdjustStockModal.vue` (new), `ProductTable.vue`, its story, `ProductsPage.vue`; `components.d.ts` (generated) | done |
| 6 | Guide | `FrontEnd/quick-guide.md` §1 and §5: the first administrator action | done |

## Decisions

- **The guard for `VR3` is in the handler, not in a `Validate<Rule>` request.** The row is already loaded and nobody else needs the rule. A separate request would
  read the stock a second time and could judge another number than the one that is changed.
- **`VR4` carries no diagnostic**: its message quotes no number.
- **First administrator action in the web client: no separate screen.** The action sits where the thing is shown, behind `useCurrentUser().isAdmin`, and opens a modal.
- **Only an answer 4xx is a sure "no".** After anything else (no connection, 5xx, an answer that breaks the contract) the adjustment may have been saved: the modal
  says so, loads the stock again, and stays locked until it is known.
- **The number field does not correct what is typed.** `UInputNumber` would turn 10001 into 10000 without a word.

## Also needed

- **Schema or data:** none
- **Settings and permissions:** none
- **Parts no agent owns:** none

## Contract for the tests

| | |
|---|---|
| Adjust | `ProductStockAdjust.Command(int ProductId, int Quantity)` → `ProductStockAdjust.Result(int StockQuantity)`, in `TpdTemplate.Application.Features.Products.Commands` |
| Who is signed in | `GetCurrentUser.Query()` → `GetCurrentUser.Result(bool IsAdmin)`, in `TpdTemplate.Application.Features.Users.Queries` |
| Endpoints | `POST /api/v1/products/{id}/stock-adjustments`, body `{ "quantity": 5 }` → 200 `{ "stockQuantity": 15 }`, `Policies.Admin` · `GET /api/v1/users/me` → 200 `{ "isAdmin": true }`, any signed-in user |
| Refused input | `ValidatorException` without a code, on `Quantity`: "Quantity must be between -10000 and 10000, and not 0." |
| Too few units | `ValidatorException`, `PRODUCT_ADJUSTMENT_EXCEEDS_STOCK`; `Diagnostic` with kind `AdjustmentExceedsStock` and `AdjustmentExceedsStockDiagnosticData(int ProductId, string Sku, int Adjustment, int AvailableQuantity)` |
| Too many units | `DomainException`, `PRODUCT_STOCK_TOO_HIGH`. The sentence `the outcome is` of `OrderPlaceSteps` accepts an `AppException` only: the new steps class must accept both |
| Not found, conflict | `NotFoundException` `PRODUCT_NOT_FOUND` · `AppConcurrencyException` `CONCURRENCY_CONFLICT` |
| `ProductTable.vue` | prop `canAdjust?: boolean`; emits `adjust` with the product; button "Adjust the stock of <name>" |
| `AdjustStockModal.vue` | props `product`, `stock?: number`, `loadingStock?: boolean`; emits `close`, `adjusted` with the new stock, `reloadStock`; field "Units to add", button "Adjust stock". The modal is rendered in `document.body`, not inside the wrapper |

## Result

2026-12-26, on this tree:

| Check | Result |
|---|---|
| `dotnet build TpdTemplate.sln` | 0 warnings, 0 errors |
| `dotnet test`, both projects | 63 and 55 passed: the tests that existed before; none covers this feature yet |
| `npm run lint`, `npm test`, `npm run build` | clean; 29 passed; built |
| The API on its local database | 403 for a user, 401 without a token; 200, 404, 409 and each 422 as specified. 12 adjustments of `+1` at once: 7 saved, 5 answered 409, the stock went up by 7 |
| The change history in that database | old stock, new stock and who, for each adjustment |
| The web client in a browser | the action for an administrator only; two quick clicks send one request; new stock shown; a refusal shown; answer lost, and connection lost; keyboard; phone width |

**Open points**

- Not run: a screen reader. Storybook builds with the new story; nobody has looked at it there.
- An adjustment that is under way when the user leaves the page is still sent. The list is refreshed, but no message says how it ended.
- `npm run build:storybook` rewrites `components.d.ts` with fewer components. Restore the file afterwards. Older than this feature.
