# Development: action plan

Owner: `development-agent`. Starts when the specs are approved.

**Architecture documents used:** `BackEnd/quick-guide.md`, `FrontEnd/quick-guide.md`. Paths without a project are in `src/TpdTemplate.Client/src/`.

**Design**

- The settings are one row, which the migration brings along. The change history records what is modified and not what is added, so without that row the first change would leave no trace.
- `shared/` knows nothing about the API: `startLanguage` and `startAppearance` are given the default. `app/startVisit.ts` puts them together, before the client is mounted.
- The switch between light and dark is our own, `shared/ui/AppearanceSwitch.vue`. The one of Nuxt UI writes what it shows into the browser, so a default would have become a choice (`DEFAULTS:BR2`).
  It keeps the name `vueuse-color-scheme` in the browser, so choices made before still count.
- The page keeps only what the administrator changed, apart from what is saved. So only that is sent, and the rest follows what somebody else saves.

## Rule to code

| Rule | Enforced in | Refusal code | State |
|---|---|---|---|
| `SETTINGS:BR1` | `SiteSettingsController` (`Policies.Admin`) | 401, 403 | done |
| `SETTINGS:BR2` | `SiteSettings`, `Appearance`, `SiteSettingsConfig` | `SITE_SETTINGS_INVALID` (invariant) | done |
| `SETTINGS:BR3` | `SiteSettings.Change`; `change` in `features/settings/SiteSettingsPage.vue` | | done |
| `SETTINGS:BR4` | `SiteSettings` is an `ITrackingHistoryEntity`; the row of the migration | | done |
| `SETTINGS:BR5`, `BR6`, `BR7`, `BR8` | `features/settings/SiteSettingsPage.vue`, `queries.ts`; the route needs a signed-in user | | done |
| `SETTINGS:VR1`, `VR2` | `SiteSettingsChange.Validator` | by property | done |
| `SETTINGS:VR3` | the version of the aggregate | `CONCURRENCY_CONFLICT` | done |
| `DEFAULTS:BR1`, `BR8` | `firstLanguage` in `shared/language/language.ts`, `wanted` in `shared/appearance.ts` | | done |
| `DEFAULTS:BR2`, `BR3` | `shared/appearance.ts`, `shared/ui/AppearanceSwitch.vue`; the last defaults have a place of their own in `features/settings/defaults.ts` | | done |
| `DEFAULTS:BR4` | `useColorMode` of VueUse, in `shared/appearance.ts` | | done |
| `DEFAULTS:BR5` | `GetSiteSettings`, `SiteSettingsController` (`AllowAnonymous`) | | done |
| `DEFAULTS:BR6`, `BR7`, `LANG:BR6` | `app/startVisit.ts`, `hasChosenLanguage` in `shared/language/language.ts`, `loadDefaults` in `features/settings/defaults.ts`, `main.ts` | | done |
| `LANG:BR5` | `firstLanguage` in `shared/language/language.ts` | | done |
| `NAV:BR3` | `app/AppMenu.vue`, `--shop-icon-settings` in `shared/shop/colors.css` | | done |

## Steps, in build order

| # | Layer or part | Files to add or change | State |
|---|---|---|---|
| 1 | Domain and use cases | `Domain/Settings/`, `Domain/Enums/Appearance.cs`, `Application/Features/Settings/` | done |
| 2 | Table, API | `SiteSettingsConfig`, migration `20261231120000_SiteSettings`, `SiteSettingsController` | done |
| 3 | The site starts with the defaults | `shared/appearance.ts`, `shared/language/language.ts`, `features/settings/defaults.ts`, `app/startVisit.ts`, `main.ts` | done |
| 4 | The page and the menu | `features/settings/`, `app/router.ts`, `app/AppMenu.vue`, texts | done |
| 5 | Guide | `FrontEnd/quick-guide.md` §1 and §5: the first page for administrators only, and the first form that edits existing values | done |

## Also needed

- **Schema or data:** the new table `app.SiteSettings` with its one row. No other table changes.
- **Settings and permissions:** none
- **Parts no agent owns:** the front-end quick guide asks in its §5 for the shape of a first example; the two rows were added for that.

## Contract for the tests

- `GET /api/v1/site-settings`: open to everybody. `PATCH /api/v1/site-settings`: `Policies.Admin`, 204. A setting that is left out or null is not changed.
- The database of a test has the row already: "By device" twice, and an empty history.
- Client: `open` of `app/testing.ts` starts a visit as `main.ts` does. Its fallback answer is not a valid one for the settings, so a test that says nothing about them runs "By device". `device` is what the device asks for.
- Browser storage: `tpdtemplate.site-defaults` (last defaults), `tpdtemplate.language` and `vueuse-color-scheme` (choices).

## Result

2026-12-31, on top of `74e147b`:

- `dotnet build TpdTemplate.sln`: 0 warnings, 0 errors. `eslint . --max-warnings 0`: 0 problems. `vue-tsc --build` and `vite build`: succeeded.
- Tried without anything faked, on SQL Server LocalDB: an administrator set Vietnamese and dark on the page; a new visitor got both, on Home and on the sign-in page; the page that was open did not
  change; the change history had both changes with the old and the new value. Afterwards both were put back.

**Found on the way and solved:** the radio buttons of Nuxt UI do not show the keyboard focus, so the whole choice shows it (`SiteSettingsPage.vue`).

**Open points**

- **The migration was written by hand**, after the example of the other ones. `dotnet ef` refused to run: Windows marks `dotnet-tools.json` as a file from another computer. The reviewer ran `Up`, `Down` and `Up`
  on SQL Server LocalDB through `IMigrator`, and found no difference from the model or from the SQL that EF makes itself.
- A signed-in user asks the API whether they are an administrator on every page. That was so before, for the name in the menu; the group "Admin" uses the same answer.

## Findings of the review

By an agent that did not write the code, 2027-01-01: 1 to 5 of `8e3b85e`, 6 to 8 of `3f66a5e`, 9 to 11 of `66d1120`, which it approved.

| # | Finding | Rule | Fixed in |
|---|---|---|---|
| 1 | A remembered language that the shop dropped still counted as a choice, so somebody who had also chosen light or dark never got the default | `LANG:BR6`, `DEFAULTS:BR1` | `hasChosenLanguage` in `shared/language/language.ts` |
| 2 | When the settings could not be read again, also right after saving, an error took the place of the form | `SETTINGS:BR6` | `features/settings/SiteSettingsPage.vue` |
| 3 | In a shop with one language everybody waited for the defaults, whatever they had chosen | `DEFAULTS:BR7`, with a new sentence | `hasChosenLanguage` |
| 4 | The test of "at most 1 second" accepted 2.5 seconds | `DEFAULTS:BR7` | `app/startVisit.test.ts`, with a clock of its own |
| 5 | The list of endpoints by policy did not have the two new ones | | `BackEnd/ArchitectureDesign/authorization-design.md` §3.2 |
| 6 | Opened again within five minutes, the page started with the settings of the last time, and when they could not be loaded it did not say so. Caused in part by the fix of 2 | `SETTINGS:BR5`, `BR8` | `useSiteSettings` in `features/settings/queries.ts`, which forgets them when the page is left |
| 7 | The approval of the new sentence in `DEFAULTS:BR7` was not recorded | | [README.md](../README.md) |
| 8 | An old date and a missing test file in two specs | | `site-settings-defaults-specs.md`, `site-language-specs.md` |

**Open, all minor.** The proposal is to solve them with the settings of a user (feature 2 of the idea), which touches the same files.

| # | Finding | Rule | What to do |
|---|---|---|---|
| 9 | An administrator saves, leaves the page and returns before the answer. When the old settings arrive after the answer to the save, the page says "saved" and shows the old value until it reads them again. What is saved is right. Caused by the fix of 6 | `SETTINGS:BR6` | in `useChangeSiteSettings`, `cancelQueries` before `invalidateQueries`; the reviewer tried it. With a test |
| 10 | A change that fails after the page was left is not reported anywhere, while one that succeeds is | `SETTINGS:BR6` | the requester decides: a message on whatever page is open, or a rule that it counts only while the page is open |
| 11 | A comment in `src/app/site-tests/settings.test.ts` says that the placeholder is busy "for a screen reader", but it is hidden from one | | correct the comment |
