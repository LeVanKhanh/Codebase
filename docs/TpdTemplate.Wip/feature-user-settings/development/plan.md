# Development: action plan

Owner: `development-agent`. Starts when the specs are approved.

**Architecture documents used:** `BackEnd/quick-guide.md`, `FrontEnd/quick-guide.md`. Paths without a project are in `src/TpdTemplate.Client/src/`.

**Design**

- The row of a user comes into being with their first change. Until then the API answers three times null, which means "never set" and not "default of the site": the browser then keeps what it remembers.
- `shared/` knows nothing about accounts. The switches there change the browser as before and say that they were used; `app/AppSwitches.vue` passes that on to `features/settings/switches.ts`, which saves it.
- `features/settings/mySettings.ts` is the one place that takes on what an account has. Everything that is asked or sent gets a mark of the moment it started, so that a late answer knows whether the user is still
  the same one and whether they have chosen again.
- Changes of one's own settings are sent one after the other (`useChangeMySettings`). So the last choice is also the last one to be saved, and one that still waits when the user signs out is never sent. When the
  sign-in expires it is not sent either, but reported: the session knows the one from the other (`hasExpired`).
- "By device" is remembered as `device`, next to `light`, `dark` or a language. The `auto` that VueUse once wrote stays no choice (`DEFAULTS:BR2`).
- Browsers list some cities under an earlier name, such as Asia/Saigon. `shared/timeZone.ts` has the twelve of them with the name of today. The account gets the name that the browser lists, and both names are
  recognised when they come back.
- A failure after the page was left is a message that stays (`lastingMessages.ts`). "Site settings" and "My settings" share it through `save.ts`, which solves finding 10 of the site settings.

## Rule to code

| Rule | Enforced in | Refusal code | State |
|---|---|---|---|
| `MYSET:BR1` | `UsersController` (fallback policy); `MySettingsChange` and `GetMySettings` take the user from the sign-in | 401 | done |
| `MYSET:BR2` | `UserSettings`, `UserAppearance`, `UserSettingsConfig` | `USER_SETTINGS_INVALID` (invariant) | done |
| `MYSET:BR3`, `BR8`, `BR9` | `features/settings/MySettingsPage.vue` | | done |
| `MYSET:BR4` | `UserSettings.Change`; `change` in `MySettingsPage.vue`; `features/settings/save.ts` | | done |
| `MYSET:BR5` | `features/settings/switches.ts`, `app/AppSwitches.vue`, `useChangeMySettings` in `features/settings/queries.ts` | | done |
| `MYSET:BR6` | `features/settings/save.ts`, `lastingMessages.ts`, `concernsUser` in `mySettings.ts`, `hasExpired` in `features/auth/session.ts`, `app/App.vue` | | done |
| `MYSET:BR7` | `shared/timeZone.ts` | | done |
| `MYSET:BR10` | `UserSettings` is no `ITrackingHistoryEntity` | | done |
| `MYSET:VR1`, `VR2`, `VR3` | `MySettingsChange.Validator` | by property | done |
| `MYSET:VR5`, `SETTINGS:VR4` | `MySettingsChange.Validator`, `SiteSettingsChange.Validator` | under `Settings` | done |
| `MYSET:VR4` | the version of the aggregate; the unique index on `ExternalId` | `CONCURRENCY_CONFLICT` | done |
| `FOLLOW:BR1`, `BR2`, `BR4`, `BR7` | `follow` in `features/settings/mySettings.ts`; `shared/timeZone.ts` | | done |
| `FOLLOW:BR3`, `BR5`, `BR8`, `DEFAULTS:BR7` | `followAccount` in `mySettings.ts`, `app/startVisit.ts`, `features/auth/SignInPage.vue` | | done |
| `FOLLOW:BR6` | `shared/timeZone.ts`, `formatDateTime` in `shared/format.ts`, `app/userChange.ts` | | done |
| `LANG:BR6`, `DEFAULTS:BR1`, `BR2`, `BR3` | `shared/language/language.ts`, `shared/appearance.ts` | | done |
| `NAV:BR5` | `app/AppMenuUser.vue`, `app/router.ts` | | done |
| `SETTINGS:BR6` | `features/settings/save.ts`, `keepSaved` in `features/settings/queries.ts` | | done |

## Steps, in build order

| # | Layer or part | Files to add or change | State |
|---|---|---|---|
| 1 | Domain and use cases | `Domain/Settings/UserSettings.cs`, `Domain/Enums/UserAppearance.cs`, `Application/Features/Settings/` | done |
| 2 | Table, API | `UserSettingsConfig`, migration `20270101120000_UserSettings`, `UsersController` | done |
| 3 | The site follows the account | `features/settings/mySettings.ts`, `shared/`, `app/startVisit.ts`, `app/userChange.ts`, `features/auth/SignInPage.vue` | done |
| 4 | The page, the switches and the menu | `features/settings/`, `app/App.vue`, `app/AppMenuUser.vue`, `app/router.ts`, texts | done |
| 5 | Findings 9 to 11 of the site settings | `features/settings/queries.ts`, `save.ts`, a comment in `app/site-tests/settings.test.ts` | done |

## Also needed

- **Schema or data:** the new table `app.UserSettings`, empty. No other table changes.
- **Settings and permissions:** none
- **Parts no agent owns:** none

## Contract for the tests

- `GET /api/v1/users/me/settings`: any signed-in user, 200 with `language`, `appearance` and `timeZone`, each of them null until it is set. `PATCH` of the same address: 204. A setting that is left out or null is not
  changed.
- Client: `accountsApi` in `app/testing.ts` is an API that keeps the settings of everybody by name. Without it a signed-in user has none, and every change succeeds. `heldBack` is an answer that waits.
- Browser storage: `tpdtemplate.language` and `vueuse-color-scheme` can be `device` too. The time zone is not stored.

## Result

2027-01-01, on top of `efad703`:

- `dotnet build TpdTemplate.sln`: 0 warnings, 0 errors. `eslint . --max-warnings 0`: 0 problems. `vue-tsc --build` and `vite build`: succeeded.
- Migration, on SQL Server LocalDB through `IMigrator`: `Up`, `Down` and `Up` work, and the model does not differ from the snapshot. It was written by hand, because `dotnet ef` does not run on this computer.
- Tests: see [testing/plan.md](../testing/plan.md#result).

**Found on the way and solved**

- A screen reader heard "Time zone" only, not which one is chosen: the button now has both in its name. Its ring for the keyboard was too faint (1.5 to 1, where 3 is needed).
- After a switch could not save, the page did not say that its choice is in this browser only.

**Decided while building, within the rules**

- When "Save" puts a choice into the account that a switch could not save, the message about that switch disappears: it is no longer true.
- The list of time zones also finds a city by its earlier name, such as "saigon".

**Open points**

- The story of the page is type-checked, but was not opened in Storybook.
- For at most 1 second after signing in, the sign-in page is still there with its two switches. What is chosen in that moment is not saved, and the account comes first.

## Findings of the review

By an agent that did not write the code, 2027-01-01, of `365f03e`: **Request changes**. Nothing was found in the API, the migration or the permissions.

| # | Severity | Finding | Rule | Fixed in |
|---|---|---|---|---|
| 1 | major | Nuxt UI shows the five newest messages only, so five confirmations, such as of "Add", pushed out a message that has to stay | `MYSET:BR6`, `SETTINGS:BR6` | no limit in `app/App.vue`; the switches are in `app/AppSwitches.vue`, because above `UApp` the limit of five would still hold |
| 2 | minor | While the site waits for the settings after signing in, a second sign-in emptied the bag and led to Home, and whoever opened another page was taken away from it | `SIGNIN:BR2`, `MENU:BR11` | `completeSignIn` in `features/auth/SignInPage.vue` |
| 3 | minor | "Save" that waits behind a switch got lost without a message when the sign-in had expired | `MYSET:BR6` | `useChangeMySettings` in `features/settings/queries.ts` |
| 4 | minor | Somebody who had signed out could still get the message, when the API refused the sign-in | `MYSET:BR6`, `SETTINGS:BR6` | `hasExpired` in `features/auth/session.ts`, `concernsUser` in `features/settings/mySettings.ts` |
| 5 | minor | Eight rules had code that works, but no test that would notice a fault, and `NAV_ANY_MNU_HP_003` was marked as passed although no test chose "My settings" | | [testing/plan.md](../testing/plan.md#after-the-review) |
| 6 | minor | The README of the client named `session.signIn` for another identity provider, which would skip the settings; a spec did not name `shared/timeZone.ts` | `FOLLOW:BR3` | `src/TpdTemplate.Client/README.md`, `first-visit-page-specs.md` |

Two questions went to the requester; see the decisions in [README.md](../README.md#decisions).

The second review, 2027-01-01, of `5647f60`, by the same agent: **Request changes**. 1 to 6 are solved.

| # | Severity | Finding | Rule | Fixed in |
|---|---|---|---|---|
| 7 | major by convention | The scenario of a change that names no setting had no id. The requester decided that such a change is refused | `MYSET:VR5`, `SETTINGS:VR4`, both new | the validators of `MySettingsChange` and `SiteSettingsChange` |
| 8 | minor | A message that was open already went away when the sign-in expired | `MYSET:BR6`, `SETTINGS:BR6` | `app/App.vue` |
| 9 | minor | Whoever opened another page while the settings were awaited, and that page did not load, stayed on the sign-in page. Caused by the fix of 2 | `SIGNIN:BR2` | `features/auth/SignInPage.vue` |
| 10 | minor | No test for the brightness of another open tab | `FOLLOW:BR3` | [testing/plan.md](../testing/plan.md#after-the-second-review) |
| 11 | minor | No test for a sign-in whose time is over while a change is on its way | `MYSET:BR6` | the same |

The third review, 2027-01-01, of `a1a5e49`, by the same agent: **Approve**. 7 to 11 are solved.

| # | Severity | Finding | Rule | Fixed in |
|---|---|---|---|---|
| 13 | minor | The sign-in form stayed locked when the sign-in was refused while another page was loading. Caused by the fix of 9 | `SIGNIN:BR2` | `features/auth/SignInPage.vue` |
| 14 | minor | The two new error codes were not in the playbook | | `Support/ticket-analysis-playbook.md` §5.3 |
| 15 | minor | The approval of the two new rules named no commit | | [README.md](../README.md) |

**Open, and older than this feature**

| # | Finding | Rule | What to do |
|---|---|---|---|
| 12 | When the page they wanted does not load after signing in, nothing says so. Signing in again leads on, but empties the bag, because one sign-in takes the place of another | `SIGNIN:BR2`, `MENU:BR11` | the requester decides what the site says when a page does not load; then a feature or a defect of its own. Kept as an [idea](../../../TpdTemplate.Ideas/page-that-does-not-load.md) |
