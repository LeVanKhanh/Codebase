# Testing: action plan

Owner: `testing-agent` plans; `unit-test-agent` fills in the automated tests. The steps of a scenario live in the Scenario Matrix of its spec. This plan only
says how each one is proven.

## Planned test cases

### Scenarios (`tests/TpdTemplate.Application.Tests`)

`ProductStockAdjust.feature` and `GetCurrentUser.feature`, one steps class each.

| Scenario id | Title | Validates | Proven by | State |
|---|---|---|---|---|
| `PSA_ADM_STK_HP_001` | Units are added or taken away, and the change is recorded | `STOCK:BR2`, `BR5` | automated | green |
| `PSA_ADM_STK_BR_001` | The stock never goes below zero | `STOCK:BR3`, `VR3` | automated | green |
| `PSA_ADM_STK_BR_002` | Units sold in the meantime stay sold | `STOCK:BR2` | automated | green |
| `PSA_ADM_STK_BR_003` | The refusal carries the numbers | `STOCK:VR3` | automated | green |
| `PSA_ADM_STK_BR_004` (new) | An adjustment and another change at the same moment | `STOCK:VR5` | automated | green |
| `PSA_ADM_STK_EC_001` | The largest adjustment is accepted, up and down | `STOCK:BR4`, `VR1` | automated | green |
| `PSA_ADM_STK_EC_002` | The stock has a highest value | `STOCK:BR9`, `VR4` | automated | green |
| `PSA_ADM_STK_EC_003` (new) | Units can be taken away from a stock above it | `STOCK:BR4`, `BR9`, `VR4` | automated | green |
| `PSA_ADM_STK_FV_001` (one row added) | Nothing, or too much at once | `STOCK:BR4`, `VR1` | automated | green |
| `PSA_ADM_STK_NF_001` | An unknown product cannot be adjusted | `STOCK:VR2` | automated | green |
| `PSA_ADM_STK_NF_002` | A deleted product cannot be adjusted | `STOCK:BR6`, `VR2` | automated | green |
| `UGT_ADM_USR_HP_001` | An administrator who is not a customer is recognised | `USER:BR1`, `BR3` | automated | green |
| `UGT_ANY_USR_HP_001` | Anyone else is not an administrator | `USER:BR1` | automated | green |

### Rules a scenario cannot reach

The ids below exist in this plan only. They are not scenario ids and never become tags.

| Case | What must be shown | Validates | Proven by | State |
|---|---|---|---|---|
| A1 | `POST /api/v1/products/{id}/stock-adjustments` answers 403 to a customer: one more row in `AuthenticationTests.Administration_is_closed_to_everybody_else` | `STOCK:BR1` | API | green |
| A2 | The same call answers 200 to an administrator, with the new `stockQuantity`. Taking away too much answers 422 with the code and the diagnostic | `STOCK:BR1`, `VR3` | API | green |
| A3 | For an administrator's token `GET /api/v1/users/me` says `isAdmin: true` and an administrator endpoint accepts it; for a customer's token it says `false` and the same endpoint answers 403. Without a token: 401 | `USER:BR2` | API | green |
| W1 | The action is there for an administrator, and absent for anyone else, while the answer is not known yet, and when asking fails | `STOCK:BR7` | web component | green |
| W2 | Two quick clicks send one request; the action is locked until the answer arrives | `STOCK:BR8` | web component | green |
| W3 | After a success the new stock is shown | `STOCK:BR8` | web component | green |
| W4 | A refusal is shown: the message for `Quantity` on its field, the one for too few units in the form. The stock shown does not change | shows `STOCK:VR1`, `VR3` | web component | green |
| W5 | The connection fails: nothing is sent again, the user is told that the adjustment may have been saved, and the current stock is loaded | `STOCK:BR8` | web component | green |
| W6 | An administrator adds 5 units in the product list, sees the new stock, and takes them away again, so the test can run twice on one database | first acceptance criterion | web journey, `e2e/stock.spec.ts` | green |
| M1 | The action works with the keyboard only, and at phone width | conventions of the web client | by hand | passed |

### Must stay green

The feature moves the same stock as orders do: `OrderPlace.feature`, `OrdersChangeStatus.feature` and `ProductMaintenance.feature`.

## Acceptance criteria

| Criterion | Proven by |
|---|---|
| Add or take away in the product list, then see the new stock | `PSA_ADM_STK_HP_001`, W3, W6 |
| Too much is refused with a clear message; exactly what is left gives 0 | `PSA_ADM_STK_BR_001`, `PSA_ADM_STK_BR_003`, W4 |
| An order placed in the meantime is not undone | `PSA_ADM_STK_BR_002`, `PSA_ADM_STK_BR_004` |
| Others do not see the action, and the API refuses them | W1, A1 |
| Each adjustment is in the change history | `PSA_ADM_STK_HP_001` |
| A deleted product cannot be adjusted | `PSA_ADM_STK_NF_002` |

## Rules without a test case

| Rule | Why | Who can close it | Accepted by |
|---|---|---|---|
| none | every rule of `STOCK:` and `USER:` has a case above | | |

## For the authors

- `PSA_ADM_STK_BR_004` needs a small builder in `Support/`: load the product in one scope, send the adjustment through the mediator, then save the first scope. The
  existing `PRD_ANY_PRD_BR_001` does not prove `STOCK:VR5`: it calls `Restock` directly, so it stays green if the new method of the product forgets to change its version.
- `PSA_ADM_STK_FV_001` has the smallest whole number, -2147483648. Taking its absolute value fails, so a limit written with `Math.Abs` answers 500.
- `PSA_ADM_STK_EC_003` fails when the highest value is checked for units taken away too.
- The local database of the web journey has no reset: W6 must leave the stock as it was.

## Steps

- [x] Every rule in scope has a case above or a named gap
- [x] The Scenario Matrix in the spec is complete
- [x] The requester approved the two new scenarios and the added row
- [x] Automated tests written and green
- [x] Live or manual checks done

## Result

Automated tests, 2026-12-26, on the working tree of `feature/adjust-product-stock`:

| Run | Result |
|---|---|
| `dotnet test`, `TpdTemplate.Application.Tests` | 83 passed, 20 of them new: 13 scenarios with their rows |
| `dotnet test`, `TpdTemplate.Api.Tests` | 60 passed, 5 of them new: A1, A2, A3 |
| `npm test` | 39 passed, 10 of them new: W1 to W5, in `ProductsPage.test.ts` |
| `npm run e2e`, in the installed Edge, on `TpdTemplate_E2E` | 4 passed, 1 of them new: W6 |
| `npm run lint`, `npm run build` | clean |

**The tests can fail.** In a throwaway copy, the product was broken on purpose: 19 ways in the back end, 12 in the web client. Each one turned the test it was
aimed at red, and every new scenario was red at least once. W6 was not checked this way.

**Not proven by these tests:** SQL Server itself (the scenarios run on SQLite; the simultaneous adjustments were tried by hand on SQL Server, see the
[development plan](../development/plan.md)), and a real Google sign-in.

**M1, by hand, on merged `main` (`f8ea325`):** at 375 pixels wide and with keys only: Tab reaches the action, Enter opens the dialog with the cursor in the field, Tab
reaches the button, Enter saves. The dialog closes, the cursor returns to the action, the new stock is shown, and nothing scrolls sideways. 10 → 15 → 10.

**Measured again at Done, on merged `main`:** 83, 60 and 39 passed; types, lint, build and Storybook build clean. The browser tests need a note:

| Browser tests | Result |
|---|---|
| Playwright starts its own servers (`npm run e2e`) | 3 of 4, twice: `a new customer registers, places an order and cancels it` ran out of its 30 seconds. It had passed in 25 seconds the first time |
| The same tests, servers started before | 4 of 4, then the order tests alone 3 of 3 |

No check in that test failed. In the run that was examined, 15 of the 30 seconds went into waiting for the button "Add to cart" to stand still. The cause of that wait is **not known**. It is not
this feature: with the servers running, the same click takes about 50 ms on the code before it (`067b524`) and after it. The test of this feature, W6, passed every time.
