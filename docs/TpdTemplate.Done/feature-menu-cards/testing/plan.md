# Testing: action plan

Owner: `testing-agent` plans; `unit-test-agent` fills in the automated tests. The steps of a scenario live in the Scenario Matrix of its spec. This plan only
says how each one is proven.

## Planned test cases

*Web*: Vitest with the whole client mounted, in `src/app/menu.test.ts`. *Browser*: Playwright, in `e2e/products.spec.ts` unless another file is named. *Use case*: Reqnroll, in `ProductAdd.feature` and
`ProductMaintenance.feature`. *API*: over HTTP, in `tests/TpdTemplate.Api.Tests`.

| Scenario id | Title | Validates | Proven by | State |
|---|---|---|---|---|
| `MEN_ANY_PRD_HP_001` | The menu is open to everybody | `MENU:BR1`, `BR2` | web | passed |
| `MEN_ANY_PRD_HP_002` | Choose a category | `MENU:BR5`, `BR7` | web | passed |
| `MEN_ANY_PRD_HP_003` | Search within a category | `MENU:BR6`, `BR7` | web | passed |
| `MEN_ANY_PRD_HP_004` | Put something in the bag | `MENU:BR9` | web | passed |
| `MEN_ANY_PRD_HP_005` | From the menu to an order, without losing the bag | `MENU:BR1`, `BR11` | web; browser, `e2e/order.spec.ts` | passed |
| `MEN_ANY_PRD_BR_001` | A product without a usable picture | `MENU:BR3` | web | passed |
| `MEN_ANY_PRD_BR_002` | A product that cannot be ordered | `MENU:BR10` | web | passed |
| `MEN_ANY_PRD_BR_003` | More products than one page holds | `MENU:BR6`, `BR7`, `BR8` | web; browser, that the first product is in view | passed |
| `MEN_ANY_PRD_BR_004` | The bag does not pass to the next user | `MENU:BR11` | web | passed |
| `MEN_ANY_PRD_BR_005` | The colours of the shop | `MENU:BR13` | browser | passed |
| `MEN_ADM_PRD_PM_001` | What only an administrator sees | `MENU:BR12`, `STOCK:BR7` | web | passed |
| `MEN_ANY_PRD_EC_001` | The columns | `MENU:BR4` | browser | passed |
| `MEN_ANY_PRD_EC_002` | A small phone | `MENU:BR5`, `BR14`, `BR15` | browser | passed |
| `MEN_ANY_PRD_EC_003` | With the keyboard only | `MENU:BR14` | browser | passed |
| `MEN_ANY_PRD_EC_004` | Loading, nothing and failure | `MENU:BR16` | web | passed |
| `MEN_ANY_PRD_EC_005` | An address that makes no sense | `MENU:BR5`, `BR6`, `BR7` | web | passed |
| `SHP_ANY_SIT_HP_008` | One currency | `SHOP:BR1`, `BR2`, `BR7` | web; browser, `e2e/order.spec.ts` | passed |
| `SHP_ANY_SIT_HP_009` | Several currencies | `SHOP:BR1`, `BR2`, `BR7` | web | passed |
| `SHP_ANY_SIT_EC_002` | Vietnamese headings | `SHOP:BR8`, `BR9` | browser: the fonts that the browser draws with, and every address it asks | passed |
| `SHP_ANY_SIT_EC_001` | Text is easy to read in both modes | `SHOP:BR4` | browser, `e2e/sign-in.spec.ts`: existed, with the cards added | passed |
| `PAD_ADM_PRD_HP_002` | Add a product with a description and a picture | `ADD:BR6`, `BR7` | use case | passed |
| `PAD_ADM_PRD_FV_003` | A description or a picture that is not valid | `ADD:BR7`, `VR11`, `VR12` | use case | passed |
| `PUP_ADM_PRD_HP_002` | Describe a product, then take the description away | `MAINT:BR2`, `BR15`, `BR16` | use case | passed |
| `PUP_ADM_PRD_BR_001` | A new description is recorded | `MAINT:BR12` | use case | passed |
| `PUP_ADM_PRD_FV_001` | A description or a picture that is not valid | `MAINT:BR16`, `VR12`, `VR13` | use case | passed |
| `PLS_ANY_PRD_HP_002` | The search forgives missing accents | `MAINT:BR6`, `BR13` | use case; on SQL Server: `e2e/order.spec.ts` | passed |
| `PLS_ANY_PRD_EC_001` | A search with something that is no character | `MAINT:BR13` | use case; API, `ErrorMappingTests` | passed |
| `PLS_ANY_PRD_FV_002` | The length of a search | `MAINT:VR14` | use case; API, `ErrorMappingTests` | passed |
| `PLS_ANY_PRD_BR_001` | Whether a product can be ordered | `MAINT:BR14` | use case | passed |
| `PLS_ANY_PRD_PM_001` | Who reads the catalogue, and who sees the stock | `MAINT:BR1`, `BR14` | use case; API, `AuthenticationTests` | passed |

State: `planned`, `written`, `passed` or `failed: <cause>`.

Three parts of a rule have no scenario, and a test named after the rule: `MENU:BR5` (the chosen category is not marked by its colour alone), `MENU:BR6` (a search starts from the first page) and `MENU:BR12`
(the stock disappears when the sign-in of an administrator expires on the page).

## Rules without a test case

| Rule | Why | Who can close it | Accepted by |
|---|---|---|---|
| `SHOP:BR6` | whether a licence allows it is for a person to read | the review: `src/shared/shop/README.md`, `heading-font/OFL.txt` | closed by the review of `83cc710`: passed |

## Steps

- [x] Every rule in scope has a case above or a named gap
- [x] The Scenario Matrix in the spec is complete
- [x] Automated tests written and green
- [x] Live or manual checks done

## Result

2026-12-30, on `c3c528b` with this change, on a developer's computer:

- `TpdTemplate.Application.Tests`: 107 of 107 passed. `TpdTemplate.Api.Tests`: 64 of 64 passed.
- `vitest run`: 203 of 203 passed.
- Playwright in Edge, with the API on SQL Server LocalDB and a new database: 74 of 75 passed. The one that failed, `LNG_ANY_SIT_EC_001` with a cappuccino in the bag, clicked on a confirmation that had
  just disappeared by itself: a weakness of the test, older than this feature. It now closes it with the keyboard; the whole file then passed, 20 of 20, and this test and its neighbour six times each in both languages.
- Can they fail? In a copy with 16 rules broken on purpose, 12 of the 25 tests in `menu.test.ts` failed, 12 use cases and 2 API tests.

2026-12-31, after the review, on `83cc710` with the corrections:

- `TpdTemplate.Application.Tests`: 110 of 110 passed. `TpdTemplate.Api.Tests`: 69 of 69 passed. `vitest run`: 208 of 208 passed.
- Playwright as above, with a new database: 75 of 75 passed.
- The new tests failed before the corrections. The two in `ErrorMappingTests` with half of a character and with special characters passed before too, and so did the search of exactly 100 characters.
- A search of 101 and of 4100 characters, and one with U+FFFE, were also sent to the API on SQL Server: refused, refused, found.
- `ErrorMappingTests.The_whole_order_flow_over_http` failed now and then, on `main` too: all requests and the background service shared one SQLite connection. Its order steps, repeated without a
  pause in a copy: 113 of 3518 rounds failed before, 0 of 3546 with a connection for each.

When the feature was closed, 2026-12-31, on `30925eb`: the same numbers again, 110, 69, 208 and 75, all passed. The review ran them too: one browser test ran out of time on a busy computer, and
passed 16 of 16 times alone. Not tried: the real sign-in with Google, and other browsers than Edge.

**Open:** nothing.
