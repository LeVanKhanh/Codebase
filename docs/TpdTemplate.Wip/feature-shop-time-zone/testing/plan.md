# Testing: action plan

Owner: `testing-agent` plans; `unit-test-agent` fills in the automated tests. The steps of a scenario live in the Scenario Matrix of its spec. This plan only
says how each one is proven.

## Planned test cases

*Application*: Reqnroll on SQLite. *API*: `AuthenticationTests.cs`, through HTTP. *Web*: Vitest with the whole client mounted. *Browser*: Playwright with the real API.

| Scenario id | Title | Validates | Proven by | State |
|---|---|---|---|---|
| `SSC_ADM_SET_HP_001` | The first change of a setting: new row | `SETTINGS:BR2`, `BR4` | application | planned |
| `SSC_ADM_SET_HP_003` | Changing a default on the page: three settings | `SETTINGS:BR5`, `BR6` | web | planned |
| `SSC_ADM_SET_HP_004` | Changing the time zone of the shop on the page | `SETTINGS:BR5`, `BR6`, `BR10` | web; browser with the real API | planned |
| `SSC_ADM_SET_BR_001` | The other settings stay | `SETTINGS:BR3` | application | planned |
| `SSC_ADM_SET_BR_006` | A shop with one language | `SETTINGS:BR5` | web | planned |
| `SSC_ADM_SET_BR_012` | The same city under another name | `SETTINGS:BR5`, `BR6` | web | planned |
| `SSC_ADM_SET_BR_013` | A time zone that this browser does not know | `SETTINGS:BR5` | web | planned |
| `SSC_ADM_SET_BR_014` | Today moves back by a day | `SETTINGS:BR9`, `BR10`, `MAINT:BR14` | application | planned |
| `SSC_ADM_SET_FV_003` | A change that names no setting | `SETTINGS:VR4` | application | planned |
| `SSC_ADM_SET_FV_004` | A time zone that is none | `SETTINGS:BR2`, `VR5` | application | planned |
| `SDF_ANY_SIT_HP_001` | Reading the settings: the time zone too | `DEFAULTS:BR5`, `SETTINGS:BR2` | application; API for a visitor | planned |
| `PPS_ADM_PRC_HP_002` | A new price starts at midnight at the shop | `PRICE:BR5`, `SETTINGS:BR9`, `MAINT:BR6` | application | planned |
| `PPS_ADM_PRC_BR_004` | Tomorrow is the tomorrow of the shop | `PRICE:BR2`, `VR4`, `SETTINGS:BR9` | application | planned |
| `PAD_ADM_PRD_BR_002` | The first price starts on the day it is at the shop | `ADD:BR3`, `SETTINGS:BR9` | application | planned |
| `OPL_CUS_ORD_BR_004` | The day of an order is the day at the shop | `PLACE:BR4`, `BR7`, `SETTINGS:BR9` | application | planned |
| `OPL_CUS_ORD_BR_005` | A new time zone leaves an order as it is | `PLACE:BR4`, `BR7`, `SETTINGS:BR10` | application | planned |
| `OEX_ADM_ORD_BR_001` | A day of the export is a day of the shop | `QUERY:BR7`, `SETTINGS:BR9` | application | planned |
| `OEX_ADM_ORD_BR_002` | The time in the file is the time at the shop | `QUERY:BR8` | application | planned |
| `OEX_ADM_ORD_EC_001` | The last representable day can be exported | `QUERY:BR7` | application | planned |
| `VIS_ANY_PAG_HP_005` | Where the shop is | `VISIT:BR9`, `BR10` | web; browser with the real API | planned |
| `VIS_ANY_PAG_BR_002` | The clock at the shop counts | `VISIT:BR10` | browser, set to another time zone | planned |
| `VIS_ANY_PAG_BR_004` | The times in the chosen language | `VISIT:BR9`, `BR10` | web | planned |
| `VIS_ANY_PAG_BR_006` | The time zone that an administrator set | `VISIT:BR10` | web | planned |
| `VIS_ANY_PAG_IN_001` | Without the time zone of the shop | `VISIT:BR14` | web | planned |
| `VIS_ANY_PAG_IN_002` | The time zone comes late | `VISIT:BR14` | web | planned |
| `SHP_ANY_SIT_HP_011` | What First visit says | `SHOP:BR1`, `BR2` | web | planned |
| `DEFAULTS:BR7` | Last defaults from before the time zone still count | `DEFAULTS:BR7` | start of the site (`startVisit.test.ts`) | planned |
| `SETTINGS:BR5` | The page on a phone of 375 pixels, with the keyboard, easy to read | acceptance criterion 7 | browser | planned |

The other scenarios of the changed specs keep their tests, which have to stay green. The ones that check the day go through the time zone of the sample shop from now on.

## Rules without a test case

| Rule | Why | Who can close it | Accepted by |
|---|---|---|---|
| `PLACE:BR4` and `BR7`, one moment for both | a test cannot stop between two looks at the clock | the review reads the code | |
| `SETTINGS:BR10`, "at once" with several instances of the API | the tests run one | the review reads the code: nothing keeps the time zone longer than a request | |

## Steps

- [x] Every rule in scope has a case above or a named gap
- [x] The Scenario Matrix in the spec is complete
- [ ] Automated tests written and green
- [ ] Live or manual checks done

## Result

Not run yet.
