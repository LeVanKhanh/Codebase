# Testing: action plan

Owner: `testing-agent` plans; `unit-test-agent` fills in the automated tests. The steps of a scenario live in the Scenario Matrix of its spec. This plan only
says how each one is proven.

This plan was written by `unit-test-agent`, straight from the approved matrices; `testing-agent` has not looked at it.

## Planned test cases

*Web*: Vitest, `src/app/App.test.ts` and `src/features/auth/*.test.ts`. *Browser*: Playwright, `e2e/sign-in.spec.ts`.

| Scenario id | Title | Validates | Proven by | State |
|---|---|---|---|---|
| `SIN_ANY_USR_HP_001` | Back to the page the visitor wanted | `SIGNIN:BR1`, `BR2` | web | passed |
| `SIN_ANY_USR_HP_002` | The products, when no page was wanted | `SIGNIN:BR2` | web | passed |
| `SIN_ANY_USR_HP_003` | The page on a computer | `SIGNIN:BR7` | web (no menu), browser (places, at 1440, 1024 and 1023 pixels; the switch works) | passed |
| `SIN_ANY_USR_HP_004` | The page on a small phone | `SIGNIN:BR8` | browser, 375 × 667 | passed |
| `SIN_ANY_USR_BR_001` | A link cannot lead to another site | `SIGNIN:BR3` | web; more addresses in `wantedPage.test.ts` | passed |
| `SIN_ANY_USR_BR_002` | An expired sign-in | `SIGNIN:BR4` | web | passed |
| `SIN_ANY_USR_BR_003` | Somebody who is already signed in | `SIGNIN:BR6` | web | passed |
| `SIN_ANY_USR_BR_004` | Already signed in, with a wanted page | `SIGNIN:BR6` | web | passed |
| `SIN_ANY_USR_PM_001` | No development form in production | `SIGNIN:BR5` | web | passed |
| `SIN_ANY_USR_PM_002` | The development form on a developer's machine | `SIGNIN:BR5` | web | passed |
| `SIN_ANY_USR_FV_001` | The development form is incomplete | `SIGNIN:VR3`, `VR4` | web | passed |
| `SIN_ANY_USR_IN_001` | Google cannot be loaded | `SIGNIN:VR1` | web | passed |
| `SIN_ANY_USR_IN_002` | The site is not connected to Google | `SIGNIN:VR2` | web | passed |
| `SHP_ANY_SIT_HP_001` | The name of the shop is everywhere | `SHOP:BR1`, `BR2`, `BR5` | web; the first title of the tab: browser | passed |
| `SHP_ANY_SIT_HP_002` | The welcome text and the picture are the shop's own | `SHOP:BR1`, `BR2` | web | passed |
| `SHP_ANY_SIT_HP_003` | The colours reach every page | `SHOP:BR2`, `BR3` | browser | passed |
| `SHP_ANY_SIT_EC_001` | Text is easy to read in both modes | `SHOP:BR4` | browser: sign-in page, products, cart, orders | passed |
| no scenario | A second tab asks for a sign-in | `SIGNIN:BR4` | browser | passed |
| M1 | The page works with the keyboard only, with the development form | `SIGNIN:BR9` | by hand | passed |
| M2 | A real sign-in with Google, on a site with a client id | `SIGNIN:BR1`, `BR8` | live | **not done**: gap accepted by the requester |

State: `planned`, `written`, `passed` or `failed: <cause>`.

## Rules without a test case

| Rule | Why | Who can close it | Accepted by |
|---|---|---|---|
| `SHOP:BR6` | the source and licence of the picture are read, not run: they are in the README next to it, own design, free to reuse | done at closing | |
| `SIGNIN:BR9`, the Google button | a test cannot press a key inside the button that Google draws | M2, on a site with a client id | requester |

## Steps

- [x] Every rule in scope has a case above or a named gap
- [x] The Scenario Matrix in the spec is complete
- [x] Automated tests written and green
- [x] Live or manual checks done: M1. M2 is an accepted gap

## Result

2026-12-26, at Done, on `feature/coffee-sign-in-page` with the latest `main`:

| Run | Result |
|---|---|
| `vitest run` | 64 passed, 25 of them new |
| Playwright, all, in Edge, on a clean copy with its own servers and database | 13 passed, 9 of them new |
| `dotnet test` | 83 and 60 passed; this feature changes nothing there |
| ESLint, type check, `vite build` | clean; built |

**Do the tests notice a mistake?** 20 mistakes were put into the product, one at a time, and taken out again. Each made at least one test fail.

**M1:** Tab reaches the colour switch, both fields, the checkbox and the button, each with a visible mark; Enter and Space work them. The visitor is then on the page
they wanted, `/orders`.

**No product defects found.**

**Not proven**

- The Google button in the tests is a stand-in, 44 pixels high. M2 shows the real one.
- That the development form is not in the files of a production build was checked by searching the build, by hand. The test only shows that the page does not show it.
