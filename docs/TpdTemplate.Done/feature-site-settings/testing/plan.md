# Testing: action plan

Owner: `testing-agent` plans; `unit-test-agent` fills in the automated tests. The steps of a scenario live in the Scenario Matrix of its spec. This plan only
says how each one is proven.

## Planned test cases

*Application*: Reqnroll on SQLite. *API*: `AuthenticationTests.cs`, through HTTP. *Web*: Vitest with the whole client mounted, `src/app/site-tests/settings.test.ts` for `SSC_` and
`src/app/startVisit.test.ts` for `SDF_`. *Browser*: Playwright, `e2e/settings.spec.ts` unless another file is named, with an API that the test fakes: the real defaults would change every other test.

| Scenario id | Title | Validates | Proven by | State |
|---|---|---|---|---|
| `SSC_ADM_SET_HP_001` | The first change of a setting | `SETTINGS:BR2`, `BR4` | application | passed |
| `SSC_ADM_SET_HP_002` | Back to "By device" | `SETTINGS:BR2`, `BR4` | application | passed |
| `SSC_ADM_SET_HP_003` | Changing a default on the page | `SETTINGS:BR5`, `BR6` | web; browser with the keyboard only | passed |
| `SSC_ADM_SET_BR_001` | The other setting stays | `SETTINGS:BR3` | application | passed |
| `SSC_ADM_SET_BR_002` | A value that a setting already has | `SETTINGS:BR4` | application | passed |
| `SSC_ADM_SET_BR_003` | Two administrators with the page open | `SETTINGS:BR3`, `BR6` | web | passed |
| `SSC_ADM_SET_BR_004` | A second click | `SETTINGS:BR6` | web | passed |
| `SSC_ADM_SET_BR_005` | The change does not arrive | `SETTINGS:BR6` | web | passed |
| `SSC_ADM_SET_BR_006` | A shop with one language | `SETTINGS:BR5` | web | passed |
| `SSC_ADM_SET_BR_007` | A language that is gone | `SETTINGS:BR5` | web | passed |
| `SSC_ADM_SET_BR_008` | The settings cannot be loaded | `SETTINGS:BR8` | web | passed |
| `SSC_ADM_SET_BR_009` | Two changes at the same moment | `SETTINGS:VR3` | application | passed |
| `SSC_ANY_SET_PM_001` | Not for everybody | `SETTINGS:BR7` | web | passed |
| `SSC_ADM_SET_FV_001` | A language that cannot be one | `SETTINGS:VR1` | application | passed |
| `SSC_ADM_SET_FV_002` | Neither light nor dark | `SETTINGS:VR2` | application | passed |
| `SETTINGS:BR1` | Who may change them | `SETTINGS:BR1` | API | passed |
| `SETTINGS:BR6` | Saved or chosen, and then the settings cannot be read again | `SETTINGS:BR6` | web | passed |
| `SDF_ANY_SIT_HP_001` | Reading the settings | `DEFAULTS:BR5`, `SETTINGS:BR2` | application | passed |
| `SDF_ANY_SIT_HP_002` | Who has not chosen gets the default | `DEFAULTS:BR1`, `BR4` | web; browser for a device that asks for nothing | passed |
| `SDF_ANY_SIT_BR_001` | A choice comes first | `DEFAULTS:BR1`, `BR2` | web | passed |
| `SDF_ANY_SIT_BR_002` | A default does not become a choice | `DEFAULTS:BR2`, `BR6` | web | passed |
| `SDF_ANY_SIT_BR_003` | Light or dark is remembered | `DEFAULTS:BR3` | web | passed |
| `SDF_ANY_SIT_BR_004` | The sign-in page | `DEFAULTS:BR5` | web | passed |
| `SDF_ANY_SIT_BR_005` | A page that is open stays as it is | `DEFAULTS:BR6` | web | passed |
| `SDF_ANY_SIT_BR_006` | A language that is gone | `DEFAULTS:BR8` | web | passed |
| `SDF_ANY_SIT_IN_001` | The defaults are late or do not come | `DEFAULTS:BR7` | web; browser for what is seen first | passed |
| `SDF_ANY_SIT_IN_002` | Nobody waits for nothing | `DEFAULTS:BR7` | web | passed |
| `SDF_ANY_SIT_IN_003` | A late answer counts the next time | `DEFAULTS:BR6`, `BR7` | web | passed |
| `SETTINGS:BR8` | The page is opened again, and the settings are loading or cannot be loaded | `SETTINGS:BR8` | web | passed |
| `LANG:BR6` | A choice of a language that is gone, with and without a choice of light or dark | `LANG:BR6`, `DEFAULTS:BR1` | web, `src/app/startVisit.test.ts` | passed |
| `DEFAULTS:BR5` | What a visitor gets | `DEFAULTS:BR5` | API | passed |
| `NAV_ANY_MNU_PM_006` | The group for administrators | `NAV:BR3`, `BR7` | web, `src/app/AppMenu.test.ts` | passed |
| `NAV_ANY_MNU_PM_007` | No group without knowing | `NAV:BR3` | web, `src/app/AppMenu.test.ts` | passed |
| `NAV_ANY_MNU_BR_008` | Icons that can be seen | `NAV:BR13`, `BR14` | browser, `e2e/menu.spec.ts`: existed, with the new item added | passed |
| `LNG_ANY_SIT_EC_001` | Longer texts on a small phone | `LANG:BR14` | browser, `e2e/languages.spec.ts`: existed, with the page added | passed |
| `LANG:BR2` | The page has no text left in English | `LANG:BR2` | web, `src/app/site-tests/languages.test.ts`: existed, with the page added | passed |
| M1 | The Vietnamese texts are right and sound natural | `LANG:BR2` | by hand: the requester reads the texts `settings.…`, `menu.admin` and `page.siteSettings` in `texts/vi.ts` | passed |

State: `planned`, `written`, `passed` or `failed: <cause>`.

## Rules without a test case

| Rule | Why | Who can close it | Accepted by |
|---|---|---|---|
| `SETTINGS:BR8`, how the placeholder looks | no test can judge it | a person, in the story `Loading` of the page | not asked for: seen by the author only |

## Steps

- [x] Every rule in scope has a case above or a named gap
- [x] The Scenario Matrix in the spec is complete
- [x] Automated tests written and green
- [x] Live or manual checks done

## Result

2026-12-31, on top of `74e147b`:

- `TpdTemplate.Application.Tests`: 125 of 125 passed. `TpdTemplate.Api.Tests`: 72 of 72 passed.
- Vitest: 379 of 379 passed, in two halves (`--shard`).
- Playwright in Edge, on a copy of the client and a database of its own: 141 of 141 passed.
- **The new tests notice a fault:** 15 faults were put into copies of the code, such as a default that is stored as a choice, a wait of 3 seconds, or an open `PATCH`. Each one made at least one test fail.

The code and its tests have the same author, so the review by somebody else counts more than usual.

2027-01-01, after the five findings of the review, on top of `8e3b85e`:

- Vitest: 385 of 385 passed, in two halves. Six tests are new. Four of them failed before the code was fixed; the one for the limit of 1 second fails when the site waits 1.9 seconds.
- Playwright in Edge, as above: 141 of 141 passed, in two runs (32 and 109).
- The back end did not change, so its 197 tests were not run again by the author. The reviewer ran them on `8e3b85e`: all passed.

2027-01-01, after findings 6 to 8, on top of `3f66a5e`:

- Vitest: 387 of 387 passed, in two halves. The two new tests open the page a second time; both failed before the code was fixed.
- Playwright in Edge, as above: 141 of 141 passed.
- .NET, measured again before the merge: build with 0 warnings and 0 errors, 125 of 125 and 72 of 72 tests passed.
