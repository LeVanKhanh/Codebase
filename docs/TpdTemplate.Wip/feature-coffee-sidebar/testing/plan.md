# Testing: action plan

Owner: `testing-agent` plans; `unit-test-agent` fills in the automated tests. The steps of a scenario live in the Scenario Matrix of its spec. This plan only
says how each one is proven.

## Planned test cases

*Web*: Vitest with the whole client mounted, as in `src/app/App.test.ts`. jsdom has no layout, so everything about size, place, colour and motion is *browser*:
Playwright, `e2e/`.

| Scenario id | Title | Validates | Proven by | State |
|---|---|---|---|---|
| `NAV_ANY_MNU_HP_001` | The site starts on Home | `NAV:BR1`, `BR2`, `BR7` | web | passed |
| `NAV_ANY_MNU_HP_002` | The menu of a visitor | `NAV:BR3`, `BR4` | web | passed |
| `NAV_ANY_MNU_HP_003` | The menu of a signed-in user | `NAV:BR3`, `BR5` | web | passed |
| `NAV_ANY_MNU_HP_004` | The current page stands out | `NAV:BR7` | web | passed |
| `NAV_ANY_MNU_HP_005` | Full and narrow | `NAV:BR8`, `BR9` | web (choice kept, icons only); browser (widths) | passed |
| `NAV_ANY_MNU_HP_006` | The menu on a phone | `NAV:BR11` | browser, 375 × 667 | passed |
| `NAV_ANY_MNU_HP_007` | Units in the bag | `NAV:BR12` | web | passed |
| `NAV_ANY_MNU_BR_001` | Every page but one | `NAV:BR2` | web | passed |
| `NAV_ANY_MNU_BR_002` | The top of the page | `NAV:BR6` | web | passed |
| `NAV_ANY_MNU_BR_003` | Where the sidebar starts | `NAV:BR8`, `BR11` | browser, at 1024 and 1023 pixels | passed |
| `NAV_ANY_MNU_BR_004` | Closing the menu on a phone | `NAV:BR11` | browser | passed |
| `NAV_ANY_MNU_BR_005` | Choosing another page on a phone | `NAV:BR11` | browser | passed |
| `NAV_ANY_MNU_BR_006` | The choice outlives the sign-in | `NAV:BR9` | web | passed |
| `NAV_ANY_MNU_BR_007` | An icon tells its name | `NAV:BR10` | browser (tooltip); web (name for a screen reader) | passed |
| `NAV_ANY_MNU_BR_008` | Icons that can be seen | `NAV:BR13`, `BR14` | browser: height, colours and contrast, measured on the page | passed |
| `NAV_ANY_MNU_BR_009` | With the keyboard only | `NAV:BR15` | browser | passed |
| `NAV_ANY_MNU_BR_010` | Less motion | `NAV:BR16` | browser, with reduced motion emulated | passed |
| `NAV_ANY_MNU_PM_001` | An administrator is shown as one | `NAV:BR5` | web | passed |
| `NAV_ANY_MNU_PM_002` | Not known whether somebody is an administrator | `NAV:BR5` | web: the request fails, and never answers | passed |
| `NAV_ANY_MNU_PM_003` | A visitor chooses a page that needs a sign-in | `NAV:BR3`, `SIGNIN:BR2` | web | passed |
| `NAV_ANY_MNU_PM_004` | Signing out | `NAV:BR4`, `BR5`, `BR17` | web | passed |
| `NAV_ANY_MNU_PM_005` | A sign-in that has expired | `NAV:BR1`, `BR17`, `SIGNIN:BR4` | web (a token out of date); browser (an answer 401) | passed |
| `NAV_ANY_MNU_EC_001` | A quantity that is empty | `NAV:BR12` | browser | passed |
| `SHP_ANY_SIT_HP_001` | The name of the shop is everywhere | `SHOP:BR1`, `BR2`, `BR5` | web: exists, must still pass | passed |
| `SHP_ANY_SIT_HP_003` | The colours reach every page | `SHOP:BR2`, `BR3` | browser: exists, add the current item of the menu | passed |
| `SHP_ANY_SIT_HP_004` | The words of the shop | `SHOP:BR1`, `BR2` | web | passed |
| `SHP_ANY_SIT_HP_005` | The colours of the menu and the pages | `SHOP:BR1`, `BR2`, `BR3` | browser, in both modes | passed |
| `SHP_ANY_SIT_EC_001` | Text is easy to read in both modes | `SHOP:BR4` | browser: exists, add Home and the menu | passed |
| `SIN_ANY_USR_HP_002` | Home, when no page was wanted | `SIGNIN:BR2` | web: exists, expects the products today | passed |
| `SIN_ANY_USR_BR_003` | Somebody who is already signed in | `SIGNIN:BR6` | web: exists, expects the products today | passed |
| all other `SIN_…` | Signing in works as before | `SIGNIN:BR1`–`BR9` | web and browser: exist; the start page and the names of pages in them change | passed |
| M1 | The menu with the keyboard only, on a wide screen and on a phone | `NAV:BR15` | by hand | passed |

State: `planned`, `written`, `passed` or `failed: <cause>`.

## Audit of the matrix

Every rule from `NAV:BR1` to `BR17`, and every changed rule of `SHOP:` and `SIGNIN:`, has a scenario. Permissions have both sides (`PM_001`, `PM_002`, `HP_003`), and the
limit of 1024 pixels is tested on both. `PM_005` and `EC_001` came with Q8 and Q10, after the review.

Existing tests that will turn red because a rule changed, not because of a defect: those that expect "Products" after signing in, that look for the links "Cart" and
"Products", or for a `header` that contains the `nav`. They are changed by `unit-test-agent`, from the spec.

## Rules without a test case

| Rule | Why | Who can close it | Accepted by |
|---|---|---|---|
| none | | | |

## Steps

- [x] Every rule in scope has a case above or a named gap
- [x] The Scenario Matrix in the spec is complete
- [x] Automated tests written and green
- [x] Live or manual checks done: M1, 2026-12-27, see the result of development

## Result

2026-12-27, on the working tree of `feature/coffee-sidebar`, uncommitted, Windows. Every scenario in the table above
passed, and M1 was done by hand.

- Vitest, complete: 16 files, 106 tests passed. Type check and lint (`--max-warnings 0`): exit code 0.
- Playwright, complete, in Edge, against the API with the database `TpdTemplate_E2E` and a build of the client in development mode: 39 tests passed.
- `NAV_…` *web* is in `src/app/AppMenu.test.ts`, *browser* in `e2e/menu.spec.ts`; `SHP_…` and `SIN_…` are in `src/app/App.test.ts` and `e2e/sign-in.spec.ts`.
- `NAV_ANY_MNU_PM_004` is also tested in the browser, because `main.ts` is not part of the web tests. The same goes for `NAV_ANY_MNU_PM_005`,
  when the API answers 401.
- After the review: `NAV_ANY_MNU_EC_001` is tested in the browser, with the real quantity field, and the dot is measured there. "nothing of one
  user is shown to the next one" covers the `watch` of `main.ts` (front-end quick guide, section 2). Both fail when the behaviour is removed from the served script.
- Defect found and fixed, `NAV:BR17`: an answer 401 that arrived while the chosen page was still loading was judged by the page she was leaving. `main.ts` now
  goes by the page she wants.
- After the second review: `src/app/expiredSignIn.test.ts` tests `NAV_ANY_MNU_PM_005` with the real router and page files that wait or do not load. One case, Home
  does not load, is in the browser too. Each case fails when its part of `expiredSignIn.ts` is removed.
- Not proven: what a screen reader really says (the tests read the names that it gets), any browser but Edge, and the feel of the menu on a real phone.
