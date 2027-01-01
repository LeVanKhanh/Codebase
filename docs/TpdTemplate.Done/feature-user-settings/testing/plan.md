# Testing: action plan

Owner: `testing-agent` plans; `unit-test-agent` fills in the automated tests. The steps of a scenario live in the Scenario Matrix of its spec. This plan only
says how each one is proven.

## Planned test cases

*Application*: Reqnroll on SQLite. *API*: `AuthenticationTests.cs`, through HTTP. *Web* and *start*: Vitest with the whole client mounted, `src/app/site-tests/my-settings.test.ts` and `src/app/startVisit.test.ts`.
*Browser*: Playwright, `e2e/my-settings.spec.ts`, with the real API and a new account for each test.

| Scenario id | Title | Validates | Proven by | State |
|---|---|---|---|---|
| `MSC_ANY_SET_HP_001` | The first change of a setting | `MYSET:BR1`, `MYSET:BR2` | application | passed |
| `MSC_ANY_SET_HP_002` | Changing settings on the page | `MYSET:BR2`, `MYSET:BR3`, `MYSET:BR4` | web; browser with the real API | passed |
| `MSC_ANY_SET_HP_003` | A switch saves too | `MYSET:BR5` | web; browser with the real API | passed |
| `MSC_ANY_SET_HP_004` | Finding a time zone | `MYSET:BR7` | web; browser | passed |
| `MSC_ANY_SET_BR_001` | The other settings stay | `MYSET:BR4` | application | passed |
| `MSC_ANY_SET_BR_002` | Everybody has settings of their own | `MYSET:BR1` | application | passed |
| `MSC_ANY_SET_BR_003` | Not in the change history | `MYSET:BR10` | application | passed |
| `MSC_ANY_SET_BR_004` | Back to what the site or the device says | `MYSET:BR2`, `MYSET:BR4` | web | passed |
| `MSC_ANY_SET_BR_005` | In this browser only | `MYSET:BR3`, `MYSET:BR4` | web | passed |
| `MSC_ANY_SET_BR_006` | Two devices | `MYSET:BR4` | web | passed |
| `MSC_ANY_SET_BR_007` | A second click | `MYSET:BR4` | web | passed |
| `MSC_ANY_SET_BR_008` | "Save" does not work | `MYSET:BR4` | web | passed |
| `MSC_ANY_SET_BR_009` | A switch that cannot save | `MYSET:BR5`, `MYSET:BR6` | web; browser on a phone | passed |
| `MSC_ANY_SET_BR_010` | Several choices in a row | `MYSET:BR5` | web | passed |
| `MSC_ANY_SET_BR_011` | A switch while the page is open | `MYSET:BR5` | web | passed |
| `MSC_ANY_SET_BR_012` | The page was left before the answer | `MYSET:BR6` | web | passed |
| `MSC_ANY_SET_BR_013` | A shop with one language | `MYSET:BR3` | web | passed |
| `MSC_ANY_SET_BR_014` | The settings cannot be loaded | `MYSET:BR8` | web | passed |
| `MSC_ANY_SET_BR_015` | With the keyboard, and on a phone | `MYSET:BR9` | browser, in light and in dark mode | passed |
| `MSC_ANY_SET_BR_016` | Two changes at the same moment | `MYSET:VR4` | application for a change of existing settings; live on SQL Server for the first change | passed |
| `MSC_ANY_SET_PM_001` | A visitor signs in first | `MYSET:BR1`, `SIGNIN:BR2` | web | passed |
| `MSC_ANY_SET_FV_001` | A language that cannot be one | `MYSET:VR1` | application | passed |
| `MSC_ANY_SET_FV_002` | A brightness that does not exist | `MYSET:VR2` | application | passed |
| `MSC_ANY_SET_FV_003` | A time zone that cannot be one | `MYSET:VR3` | application | passed |
| `MSC_ANY_SET_FV_004` | A change that names no setting | `MYSET:VR5` | application; API for the answer 422 | passed |
| `MSF_ANY_SET_HP_001` | Reading one's own settings | `FOLLOW:BR2`, `MYSET:BR1` | application | passed |
| `MSF_ANY_SET_HP_002` | On another device | `FOLLOW:BR1`, `FOLLOW:BR3` | start; browser with the real API | passed |
| `MSF_ANY_SET_HP_003` | The time of an order | `FOLLOW:BR6` | web | passed |
| `MSF_ANY_SET_BR_001` | The account before the browser | `FOLLOW:BR1`, `FOLLOW:BR2`, `FOLLOW:BR4` | start | passed |
| `MSF_ANY_SET_BR_002` | Each setting for itself | `FOLLOW:BR1`, `FOLLOW:BR2` | start | passed |
| `MSF_ANY_SET_BR_003` | A shared computer | `FOLLOW:BR2`, `FOLLOW:BR4` | start | passed |
| `MSF_ANY_SET_BR_004` | Chosen on the sign-in page | `FOLLOW:BR1` | start | passed |
| `MSF_ANY_SET_BR_005` | A page that is open stays as it is | `FOLLOW:BR5` | start | passed |
| `MSF_ANY_SET_BR_006` | What goes by another clock | `FOLLOW:BR6` | web | passed |
| `MSF_ANY_SET_BR_007` | The time zone goes with the user | `FOLLOW:BR6` | web | passed |
| `MSF_ANY_SET_BR_008` | A value that is gone | `FOLLOW:BR7` | web | passed |
| `MSF_ANY_SET_BR_009` | Without settings | `FOLLOW:BR8` | start | passed |
| `MSF_ANY_SET_IN_001` | The settings are late or do not come | `FOLLOW:BR3`, `DEFAULTS:BR7` | start | passed |
| `MSF_ANY_SET_IN_002` | A late answer counts the next time | `FOLLOW:BR3` | start | passed |
| `MSF_ANY_SET_IN_003` | A late answer comes too late for more | `FOLLOW:BR3`, `MYSET:BR5` | start | passed |
| `MSF_ANY_SET_IN_004` | Signing in does not wait for long | `FOLLOW:BR3` | start | passed |
| `MSF_ANY_SET_IN_005` | The time zone comes late | `FOLLOW:BR6` | web | passed |
| `MYSET:BR1` | A visitor is refused, and the request cannot name another user | `MYSET:BR1` | API | passed |
| `MYSET:BR1` | A choice that waits for its turn when the user signs out is never saved for the next user | `MYSET:BR1`, `BR5` | web | passed |
| `MYSET:BR5` | A switch that cannot save leaves its choice on the page, and "Save" tries again | `MYSET:BR5` | web | passed |
| `MYSET:BR6` | The sign-in has expired: a change that was sent, or was waiting, is reported, but not to the next user | `MYSET:BR6`, `NAV:BR17` | web | passed |
| `MYSET:BR6` | A message stays, however many others come, and goes away with the user | `MYSET:BR6` | web | passed |
| `MYSET:BR5` | A choice that failed and was replaced by a later one gives no message; a switch used during "Save" is the later choice | `MYSET:BR5` | web | passed |
| `MYSET:BR1` | A change that is saved late shows nothing to the next user | `MYSET:BR1` | web | passed |
| `MYSET:BR4` | The times of orders go by a time zone as soon as it is saved | `MYSET:BR4`, `FOLLOW:BR6` | web | passed |
| `SIGNIN:BR2` | While the settings are awaited: a second sign-in, and another page that is opened | `SIGNIN:BR2`, `MENU:BR11` | start | passed |
| `MYSET:BR7` | Every time zone of the browser, under its name of today | `MYSET:BR7` | `src/shared/timeZone.test.ts` | passed |
| `MYSET:BR8` | The placeholder is there, and nothing can be saved | `MYSET:BR8` | web | passed |
| `DEFAULTS:BR7` | Who has set both does not wait for the defaults | `FOLLOW:BR1`, `DEFAULTS:BR7` | start | passed |
| `SSC_ADM_SET_BR_010` | Site settings: the page was left before the answer | `SETTINGS:BR6` | `src/app/site-tests/settings.test.ts` | passed |
| `SSC_ADM_SET_BR_011` | Site settings: back on the page before the answer | `SETTINGS:BR6` | `src/app/site-tests/settings.test.ts` | passed |
| `SSC_ADM_SET_FV_003` | Site settings: a change that names no setting | `SETTINGS:VR4` | application; API for the answer 422 | passed |
| `FOLLOW:BR3` | Another open tab gets the brightness at once, the one that asked does not | `FOLLOW:BR3` | start; browser with the real API | passed |
| `NAV_ANY_MNU_HP_003` | The menu on the name | `NAV:BR5` | `src/app/AppMenu.test.ts` | passed |

State: `planned`, `written`, `passed` or `failed: <cause>`.

## Rules without a test case

| Rule | Why | Who can close it | Accepted by |
|---|---|---|---|
| `MYSET:BR8`, how the placeholder looks | Only a person can judge it: story `Settings/MySettingsPage`, "Loading" | the requester | not asked for |
| `MYSET:BR9`, how it sounds | Tests check the names and the state of every control, not a screen reader | the requester | not asked for |

## Steps

- [x] Every rule in scope has a case above or a named gap
- [x] The Scenario Matrix in the spec is complete
- [x] Automated tests written and green
- [x] Live or manual checks done

## Result

2027-01-01, on top of `efad703`, in Edge, SQLite and SQL Server LocalDB:

| Tests | Result |
|---|---|
| Application | 155 of 155 |
| API | 73 of 73 |
| Vitest | 464 of 464 |
| Playwright, all of them | 146 of 148 |
| Playwright, `menu` and `my-settings` after the correction | all passed |

- The two that failed were `NAV_ANY_MNU_PM_004`, signing out with the keyboard: "My settings" now comes first in that menu (`NAV:BR5`), so the test presses the arrow key once. After that run only this test and the
  hint of `MYSET:BR3` were changed; the other browser tests were not run again.
- `MSC_ANY_SET_BR_016` for an account without settings, live: two devices of a new user saved at the same moment, 60 times. 59 times one was saved and the other got 409 `CONCURRENCY_CONFLICT`, once both were
  saved. Never was anything lost that had been confirmed. SQLite cannot show this, because only the error of SQL Server is turned into the 409.
- Ten faults were put into a copy of the client, one at a time, such as a late answer that is applied at once, or changes that are not sent one after the other. A test noticed each of them.
- Changed tests of other features: `NAV_ANY_MNU_HP_003` and `NAV_ANY_MNU_PM_004` (`NAV:BR5`), and `SIN_ANY_USR_PM_002`, which looked at the last request and now looks at the first one, because signing in also
  asks for the settings (`FOLLOW:BR3`).

### After the review

2027-01-01, on top of `365f03e`:

| Tests | Result |
|---|---|
| Application | 156 of 156 |
| API | 73 of 73 |
| Vitest | 479 of 479 |
| Playwright, all of them, in Edge | 148 of 148 |

- The tests of findings 1 to 4 were written first and failed on `365f03e`.
- 17 faults were put into copies of the client, one at a time: the eight that the review had found without a test, and nine in what was changed since. A test noticed each of them.
- `NAV_ANY_MNU_HP_003` now chooses "My settings" in the menu. Before, it was marked as passed without that step.
- `MSF_ANY_SET_BR_006` has a clock of its own: 10:30 at the shop, when it is closed by the clock of New York.
- The migration and two first changes at the same moment were not run again on SQL Server: the code of the API has not changed since.

### After the second review

2027-01-01, on top of `5647f60`:

| Tests | Result |
|---|---|
| Application | 157 of 157 |
| API | 77 of 77 |
| Vitest | 487 of 487 |
| Playwright, all of them, in Edge | 149 of 149 |

- The tests of 7, 8 and 9 were written first and failed on `5647f60`. Those of 10 and 11 passed at once: the code was right, only the test was missing.
- Nine faults were put into copies of the client, one at a time: in the fixes of 8 and 9, in what 10 and 11 are about, and again in the sign-in. A test noticed each of them.
- The migration and two first changes at the same moment were not run again on SQL Server: neither the table nor the saving has changed since.

### After the third review

2027-01-01, on top of `a1a5e49`. Only `SignInPage.vue`, tests of the client and documents changed.

| Tests | Result |
|---|---|
| Vitest | 492 of 492 |
| Playwright, `sign-in`, `my-settings` and `menu`, in Edge | 51 of 51 |

- The tests of 13 were written first and failed on `a1a5e49`.
- Eight faults were put into copies of `SignInPage.vue`, one at a time. Seven were noticed at once; the eighth, a page that is replaced by another one, got a test of its own and is noticed now.
- One run of all client tests failed: a test of the list of time zones took longer than its 5 seconds, on a computer that was busy. Alone it takes 2. The tests that open this list now have 15 seconds, and the run after that passed.
- Before the merge, on `36ed67a`: build with 0 warnings and 0 errors, 157 of 157 and 77 of 77 tests of the back end, and the other browser tests, so that all 149 passed on this code.
- Not tried: a real phone, a screen reader, Safari and Firefox.
