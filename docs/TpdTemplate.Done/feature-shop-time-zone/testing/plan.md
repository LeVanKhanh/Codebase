# Testing: action plan

Owner: `testing-agent` plans; `unit-test-agent` fills in the automated tests. The steps of a scenario live in the Scenario Matrix of its spec. This plan only
says how each one is proven.

## Planned test cases

*Application*: Reqnroll on SQLite. *API*: `AuthenticationTests.cs`, through HTTP. *Web*: Vitest with the whole client mounted. *Browser*: Playwright with the real API.

| Scenario id | Title | Validates | Proven by | State |
|---|---|---|---|---|
| `SSC_ADM_SET_HP_001` | The first change of a setting: new row | `SETTINGS:BR2`, `BR4` | application | green |
| `SSC_ADM_SET_HP_003` | Changing a default on the page: three settings | `SETTINGS:BR5`, `BR6` | web | green |
| `SSC_ADM_SET_HP_004` | Changing the time zone of the shop on the page | `SETTINGS:BR5`, `BR6`, `BR10` | web; browser with the real API | green |
| `SSC_ADM_SET_BR_001` | The other settings stay | `SETTINGS:BR3` | application | green |
| `SSC_ADM_SET_BR_006` | A shop with one language | `SETTINGS:BR5` | web | green |
| `SSC_ADM_SET_BR_012` | The same city under another name | `SETTINGS:BR5`, `BR6` | web | green |
| `SSC_ADM_SET_BR_013` | A time zone that this browser does not know | `SETTINGS:BR5` | web | green |
| `SSC_ADM_SET_BR_014` | Today moves back by a day | `SETTINGS:BR9`, `BR10`, `MAINT:BR14` | application | green |
| `SSC_ADM_SET_FV_003` | A change that names no setting | `SETTINGS:VR4` | application | green |
| `SSC_ADM_SET_FV_004` | A time zone that is none | `SETTINGS:BR2`, `VR5` | application | green |
| `SDF_ANY_SIT_HP_001` | Reading the settings: the time zone too | `DEFAULTS:BR5`, `SETTINGS:BR2` | application; API for a visitor | green |
| `PPS_ADM_PRC_HP_002` | A new price starts at midnight at the shop | `PRICE:BR5`, `SETTINGS:BR9`, `MAINT:BR6` | application | green |
| `PPS_ADM_PRC_BR_004` | Tomorrow is the tomorrow of the shop | `PRICE:BR2`, `VR4`, `SETTINGS:BR9` | application | green |
| `PAD_ADM_PRD_BR_002` | The first price starts on the day it is at the shop | `ADD:BR3`, `SETTINGS:BR9` | application | green |
| `OPL_CUS_ORD_BR_004` | The day of an order is the day at the shop | `PLACE:BR4`, `BR7`, `SETTINGS:BR9` | application | green |
| `OPL_CUS_ORD_BR_005` | A new time zone leaves an order as it is | `PLACE:BR4`, `BR7`, `SETTINGS:BR10` | application | green |
| `OEX_ADM_ORD_BR_001` | A day of the export is a day of the shop | `QUERY:BR7`, `SETTINGS:BR9` | application | green |
| `OEX_ADM_ORD_BR_002` | The time in the file is the time at the shop | `QUERY:BR8` | application | green |
| `OEX_ADM_ORD_EC_001` | The last representable day can be exported | `QUERY:BR7` | application | green |
| `VIS_ANY_PAG_HP_005` | Where the shop is | `VISIT:BR9`, `BR10` | web; browser with the real API | green |
| `VIS_ANY_PAG_BR_002` | The clock at the shop counts | `VISIT:BR10` | browser, set to another time zone | green |
| `VIS_ANY_PAG_BR_004` | The times in the chosen language | `VISIT:BR9`, `BR10` | web | green |
| `VIS_ANY_PAG_BR_006` | The time zone that an administrator set | `VISIT:BR10` | web | green |
| `VIS_ANY_PAG_IN_001` | Without the time zone of the shop | `VISIT:BR14` | web | green |
| `VIS_ANY_PAG_IN_002` | The time zone comes late | `VISIT:BR14` | web | green |
| `SHP_ANY_SIT_HP_011` | What First visit says | `SHOP:BR1`, `BR2` | web | green |
| `DEFAULTS:BR7` | Last defaults from before the time zone still count | `DEFAULTS:BR7` | start of the site (`startVisit.test.ts`) | green |
| `SETTINGS:BR5` | The page on a phone of 375 pixels, with the keyboard, easy to read | acceptance criterion 7 | browser | green |

The other scenarios of the changed specs keep their tests, which have to stay green. The ones that check the day go through the time zone of the sample shop from now on.

## Rules without a test case

| Rule | Why | Who can close it | Accepted by |
|---|---|---|---|
| `PLACE:BR4` and `BR7`, one moment for both | a test cannot stop between two looks at the clock | the review reads the code | |
| `SETTINGS:BR10`, "at once" with several instances of the API | the tests run one | the review reads the code: nothing keeps the time zone longer than a request | |
| `SETTINGS:BR9`, a day on which it is 0:00 twice (Havana, the Azores) | the rule does not say which 0:00 counts, and no scenario names such a day; the code takes the first | `testing-agent`, with a scenario; nobody: the gap stays | the requester, 2027-01-01: "Fine, all three agreed" |

## Steps

- [x] Every rule in scope has a case above or a named gap
- [x] The Scenario Matrix in the spec is complete
- [x] Automated tests written and green
- [x] Live or manual checks done: the requester tried both pages and read the Vietnamese texts, 2027-01-01

## Result

2027-01-01, by `unit-test-agent`, on `d7f21bb` with the tests of this feature. No product code was changed and no defect was found.

| What | Result |
|---|---|
| `dotnet build TpdTemplate.sln` | 0 warnings, 0 errors |
| `dotnet test TpdTemplate.sln` | 271 passed: 194 application, 77 API |
| `vitest run` | 503 passed, in 27 files |
| Playwright in Edge, with an API, a client and a database of its own | 152 passed |
| `eslint`, `vue-tsc --build` with `vite build` | 0 problems; succeeded |

**Seen to fail**, each with one break of the product in a copy, outside the repo:

| Rule | Break | Red |
|---|---|---|
| `SETTINGS:BR2` | another time zone at the start | `SDF_ANY_SIT_HP_001`, `SSC_ADM_SET_HP_001`, `FV_003`, `FV_004` |
| `SETTINGS:BR3` | a setting that is left out goes back to the start | `SSC_ADM_SET_BR_001` |
| `SETTINGS:BR5` | a city counts by the name that the browser has for it | `SSC_ADM_SET_BR_012`, after it was made stricter |
| `SETTINGS:BR9` | a day without 0:00 starts in the day before | `OEX_ADM_ORD_BR_001` |
| `SETTINGS:BR10` | the products are not read again after a change | `SETTINGS:BR10` in `settings.test.ts` |
| `SETTINGS:VR5` | names of Windows are taken too | `SSC_ADM_SET_FV_004` |
| `PRICE:BR2` | the UTC day | `PPS_ADM_PRC_BR_004` |
| `ADD:BR3` | the UTC day | `PAD_ADM_PRD_BR_002` |
| `MAINT:BR6` | the UTC day | `PPS_ADM_PRC_HP_002` |
| `PLACE:BR4`, `BR7` | the UTC day, for the price and for the number apart | `OPL_CUS_ORD_BR_004`, `BR_005` |
| `QUERY:BR7`, `BR8` | UTC, for the first day and for the time in the file apart | `OEX_ADM_ORD_BR_001`, `BR_002` |
| `VISIT:BR10` | the clock of Ho Chi Minh City for every shop | `VIS_ANY_PAG_BR_006`, `SHP_ANY_SIT_HP_011` |
| `VISIT:BR14` | that of Ho Chi Minh City when there is none | `VIS_ANY_PAG_IN_001`, `IN_002` |
| `SHOP:BR2` | an opening time that is not that of `shop.ts` | `SHP_ANY_SIT_HP_011` |
| `FOLLOW:BR6` | the opening hours go by the time zone of the user | `MSF_ANY_SET_BR_006` |

`SHOP:BR1` only lost a part, so there is nothing of it to break.

**Tests of the earlier rules** now follow the new ones: those that the development plan lists. Two more had stayed green without showing the page: in `languages.test.ts` and `AppMenu.test.ts` the
answer had no time zone, so "Site settings" showed an error. They have one now, and the first reads the new texts too.

**Notes**

- `SSC_ADM_SET_HP_004` with the real API chooses Bangkok, which has the clock of Ho Chi Minh City, and then Ho Chi Minh City again: other tests use the same database. Paris is chosen in the web test and, with
  the keyboard, in the browser with an API of the test.
- `SETTINGS:BR10` and the refusal of `SETTINGS:VR5` on the page have a test each in `settings.test.ts`, without a scenario in the matrix.

**Not proven by these tests, but tried by the review:** the migration, and the query of the export on SQL Server around midnight, as the scenarios run on SQLite. **Not proven:** the time zone data on a computer that is not
Windows.
