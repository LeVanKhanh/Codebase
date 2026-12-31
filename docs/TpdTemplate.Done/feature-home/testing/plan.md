# Testing: action plan

Owner: `testing-agent` plans; `unit-test-agent` fills in the automated tests. The steps of a scenario live in the Scenario Matrix of its spec. This plan only
says how each one is proven.

## Planned test cases

*Web*: Vitest with the whole client mounted, in `src/app/home.test.ts` unless another file is named. *Browser*: Playwright, in `e2e/home.spec.ts` unless another file is named.

| Scenario id | Title | Validates | Proven by | State |
|---|---|---|---|---|
| `HOM_ANY_PAG_HP_001` | Home shows the shop to everybody | `HOME:BR1`, `BR2`, `BR3`, `BR9` | web | passed |
| `HOM_ANY_PAG_HP_002` | The coffee of today | `HOME:BR4` | web | passed |
| `HOM_ANY_PAG_HP_003` | On to the list of products | `HOME:BR3`, `BR4` | web | passed |
| `HOM_ANY_PAG_BR_001` | The same as on the menu | `HOME:BR4` | web | passed |
| `HOM_ANY_PAG_BR_002` | A coffee of today that cannot be ordered | `HOME:BR5` | web | passed |
| `HOM_ANY_PAG_BR_003` | Without a usable picture | `HOME:BR6` | web | passed |
| `HOM_ANY_PAG_BR_004` | No product of today | `HOME:BR7` | web; browser, that the message has the whole width | passed |
| `HOM_ANY_PAG_BR_005` | Found among similar ones | `HOME:BR4` | web | passed |
| `HOM_ANY_PAG_EC_001` | Side by side | `HOME:BR2` | browser | passed |
| `HOM_ANY_PAG_EC_002` | Loading and failure | `HOME:BR8` | web | passed |
| `HOM_ANY_PAG_EC_003` | It works again | `HOME:BR8` | web | passed |
| `HOM_ANY_PAG_EC_004` | Text on a bright picture | `HOME:BR10` | browser: the contrast with the pixels that are really painted behind each text | passed |
| `HOM_ANY_PAG_EC_005` | A small phone | `HOME:BR11` | browser | passed |
| `HOM_ANY_PAG_EC_006` | With the keyboard only | `HOME:BR11` | browser | passed |
| `SHP_ANY_SIT_HP_010` | What Home says | `SHOP:BR1`, `BR2` | web | passed |
| `SHP_ANY_SIT_EC_001` | Text is easy to read in both modes | `SHOP:BR4` | browser, `e2e/sign-in.spec.ts`: existed, with the texts of Home added | passed |
| `NAV_ANY_MNU_HP_001` | The site starts on Home | `NAV:BR1`, `BR2`, `BR7` | web, `src/app/AppMenu.test.ts`: existed | passed |
| `LNG_ANY_SIT_HP_002` | No text left in English | `LANG:BR2` | web, `src/app/languages.test.ts`: existed, with the coffee of today added | passed |

State: `planned`, `written`, `passed` or `failed: <cause>`.

Two parts of `HOME:BR4` have no scenario, and a test named after the rule: the product is found behind more similar ones than the API gives at once, and the button uses the word of the shop, with its capitals when its first word has more than one, or in German.

**Tests adapted:** 14 tests of the client and those in `e2e/menu.spec.ts` and `e2e/sign-in.spec.ts` knew Home by its old heading, "Home". They now know it by the slogan. What they prove is the same, except
that `NAV_ANY_MNU_HP_001` no longer says that Home is empty, as `NAV:BR1` changed.

## Rules without a test case

| Rule | Why | Who can close it | Accepted by |
|---|---|---|---|
| `HOME:BR9`, that the author and the work are right | a person has to read the source | the review | the review found both lines in "Nhàn" by Nguyễn Bỉnh Khiêm, 2026-12-31 |

## Steps

- [x] Every rule in scope has a case above or a named gap
- [x] The Scenario Matrix in the spec is complete
- [x] Automated tests written and green
- [x] Live or manual checks done

## Result

2026-12-31, on `1030017`, after the corrections of both reviews:

- .NET: 179 passed, 110 of them of the application and 69 of the API. Nothing there is changed.
- Vitest: 233 passed, 25 of them new, in `home.test.ts`.
- Playwright, in Edge, on a copy of the client, as the dev server of the requester was running: 88 passed.
- Each new rule was seen to fail once: 24 changes that break a rule, made one at a time in a throwaway copy, 17 for Vitest and 7 for Playwright. All were caught.
- An earlier run found one failure, `SHP_ANY_SIT_EC_001`: the text of the opening had no dark background of its own. The opening has one now.
