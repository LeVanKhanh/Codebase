# Testing: action plan

Owner: `testing-agent` plans; `unit-test-agent` fills in the automated tests. The steps of a scenario live in the Scenario Matrix of its spec. This plan only
says how each one is proven.

## Planned test cases

*Web*: Vitest with the whole client mounted, in `src/app/firstVisit.test.ts` unless another file is named. *Browser*: Playwright, in `e2e/first-visit.spec.ts` unless another file is named.

| Scenario id | Title | Validates | Proven by | State |
|---|---|---|---|---|
| `VIS_ANY_PAG_HP_001` | First visit is open to everybody | `VISIT:BR1`, `BR2` | web | passed |
| `VIS_ANY_PAG_HP_002` | From Home and back | `VISIT:BR1` | web; browser, that each page starts at its top | passed |
| `VIS_ANY_PAG_HP_003` | Feeding the fish | `VISIT:BR3` | browser: the food is found by its colour in the pond | passed |
| `VIS_ANY_PAG_HP_004` | The corners and the steps | `VISIT:BR7`, `BR8` | web | passed |
| `VIS_ANY_PAG_HP_005` | Where the shop is | `VISIT:BR9`, `BR10` | web; browser, that the map opens in a new tab. Google Maps itself is replaced | passed |
| `VIS_ANY_PAG_BR_001` | Straight to a block | `VISIT:BR6` | web; browser, that the heading is not behind the top of the page | passed |
| `VIS_ANY_PAG_BR_002` | The clock at the shop counts | `VISIT:BR10` | browser, set to another time zone | passed |
| `VIS_ANY_PAG_BR_003` | Less motion | `VISIT:BR5` | browser | passed |
| `VIS_ANY_PAG_BR_004` | The times in the chosen language | `VISIT:BR9`, `BR10` | web | passed |
| `VIS_ANY_PAG_BR_005` | Nothing from elsewhere | `VISIT:BR11` | browser | passed |
| `VIS_ANY_PAG_EC_001` | Opening and closing time | `VISIT:BR10` | web | passed |
| `VIS_ANY_PAG_EC_002` | The shop closes while the page is open | `VISIT:BR10` | web | passed |
| `VIS_ANY_PAG_EC_003` | Side by side | `VISIT:BR2` | browser | passed |
| `VIS_ANY_PAG_EC_004` | With the keyboard only | `VISIT:BR4`, `BR6`, `BR13` | browser | passed |
| `VIS_ANY_PAG_EC_005` | A small phone | `VISIT:BR13` | browser, with a finger that starts on the pond | passed |
| `VIS_ANY_PAG_EC_006` | Easy to read in both modes | `VISIT:BR12` | browser: the contrast of every text | passed |
| `VIS_ANY_PAG_EC_007` | A picture is missing | `VISIT:BR7` | web | passed |
| `HOM_ANY_PAG_HP_004` | On to First visit | `HOME:BR3` | web, together with `VIS_ANY_PAG_HP_002` | passed |
| `HOM_ANY_PAG_EC_006` | With the keyboard only | `HOME:BR11` | browser, `e2e/home.spec.ts`: existed, with the button added | passed |
| `NAV_ANY_MNU_BR_011` | From the top, and back to the place | `NAV:BR18` | browser, `e2e/menu.spec.ts`; web, `src/app/router.test.ts`, the filter included | passed |
| `NAV_ANY_MNU_BR_012` | Choosing a category further down | `NAV:BR18`, `MENU:BR8` | browser, `e2e/menu.spec.ts` | passed |
| `SHP_ANY_SIT_HP_011` | What First visit says | `SHOP:BR1`, `BR2` | web | passed |
| `SHP_ANY_SIT_EC_001` | Text is easy to read in both modes | `SHOP:BR4` | browser, `e2e/sign-in.spec.ts`: existed, with First visit added | passed |

State: `planned`, `written`, `passed` or `failed: <cause>`.

These have no scenario, and a test of their own:

- what a screen reader hears at the pond, a key that is held down and a click without a place (`VISIT:BR4`): `firstVisit.test.ts`, `FishPond.test.ts`
- the time zone of a shop with summer time, and a shop that closes at midnight (`VISIT:BR10`): `firstVisit.test.ts`
- the pond rests while nobody can see it, stops with the page, and stays sharp on another screen: `e2e/first-visit.spec.ts`, `FishPond.test.ts`

**Tests adapted:** `home.test.ts` and `e2e/home.spec.ts` count and name the buttons of Home, of which there is one more. `languages.test.ts` goes to First visit too. `router.test.ts` and `expiredSignIn.test.ts` have a stand-in for scrolling, which the router does now and jsdom cannot.

## Rules without a test case

| Rule | Why | Who can close it | Accepted by |
|---|---|---|---|
| none | | | |

## Steps

- [x] Every rule in scope has a case above or a named gap
- [x] The Scenario Matrix in the spec is complete
- [x] Automated tests written and green
- [x] Live or manual checks done

## Result

2026-12-31, on the working copy after `137004f`, with the corrections of the review:

- Vitest: 265 passed, 23 of them in `firstVisit.test.ts` and 4 in `FishPond.test.ts`.
- Playwright, in Edge, on a copy of the client, as the dev server of the requester was running: 110 passed, 21 of them in `first-visit.spec.ts`. After the second review two tests were added to `menu.spec.ts`, and that file and `products.spec.ts` were run again: all passed.
- .NET: not run again, as nothing there is changed.
- Each rule was seen to fail: 25 changes that break one, made in a throwaway copy, 14 for Vitest and 11 for Playwright. 24 were caught at once. The test for the way to "Visit us" did not notice that the heading could end up behind the top of the page; it now runs on a lower screen and does. The review found four more that no test noticed: going back to the place, resting, stopping, and the held key. They have tests now, and those were seen to fail too, like those of the other corrections.
- The defects that the review found are in [development/plan.md](../development/plan.md), *Result*. Not tried: a real phone, a screen reader, and Safari or Firefox.
