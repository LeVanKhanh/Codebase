# Development: action plan

Owner: `development-agent`. Starts when the specs are approved.

**Architecture documents used:** `BackEnd/quick-guide.md`, `FrontEnd/quick-guide.md`, `BackEnd/CodeFlow/historical-data-design.md`, `BackEnd/CodeFlow/use-case-notes.md` §1.2. Paths without a
project are in `src/TpdTemplate.Client/src/`.

**Design**

- `ShopTimeZone` in the domain is the only place that turns a moment into a day of the shop, and a day into its first moment. A handler gets it with `unitOfWork.GetShopTimeZoneAsync`, which reads the
  setting from the database each time. Nothing keeps it, so a change counts at once, on every instance of the API.
- `IDateTimeProvider` has only `UtcNow` left. Its `Today` was the UTC day, and nobody should use that by mistake.
- `OrderPlace` looks at the clock and at the time zone once. The price, `PlacedDate` and the year in the number come from that one moment.
- Where it is 0:00 twice (Havana, the Azores), the day starts the first time. .NET would take the second.
- The defaults of the site and the time zone come with one answer of the API, but the client reads them with two schemas. So the start of the site does not depend on the time zone, and what a browser
  remembers from before still counts.
- First visit asks for the time zone under a key of its own and forgets it when it is left. "Site settings" removes its answer when it is left, and that can be after the next page has asked.
- While the time zone is on its way, First visit keeps room for its two lines. Without that the page is lower for a moment, and somebody who goes back does not return to the place where they were
  (`NAV:BR18`). When there will be no time zone, the room goes too.
- The list of time zones of "My settings" is now a component, `TimeZoneSelect.vue`, and both pages use it.

## Rule to code

| Rule | Enforced in | Refusal code | State |
|---|---|---|---|
| `SETTINGS:BR2` | `SiteSettings.TimeZone`, `InitialTimeZone`; `SiteSettingsConfig`; the migration | `SITE_SETTINGS_INVALID` (invariant) | done |
| `SETTINGS:BR3`, `BR4` | `SiteSettings.Change`; `change` in `features/settings/SiteSettingsPage.vue`; the history writes itself | | done |
| `SETTINGS:BR5` | `features/settings/SiteSettingsPage.vue`, `TimeZoneSelect.vue`; `findTimeZone` and `readableTimeZone` in `shared/timeZone.ts` | | done |
| `SETTINGS:BR9` | `Domain/Settings/ShopTimeZone.cs` | | done |
| `SETTINGS:BR10`, counts at once | `GetShopTimeZoneAsync` in `Application/Features/Settings/Common/ShopTimeZoneReader.cs`; `useChangeSiteSettings` in `features/settings/queries.ts` reads the products again | | done |
| `SETTINGS:BR10`, the warning | `settings.timeZoneHelp` and `settings.timeZoneWarning` in the texts, next to the setting in `SiteSettingsPage.vue` | | done |
| `SETTINGS:VR4`, `VR5` | `SiteSettingsChange.Validator`, `ShopTimeZone.IsKnown` | by property: `SETTINGS_NOTHING_NAMED`, `SETTINGS_TIME_ZONE_INVALID` | done |
| `PRICE:BR2` (`VR4`) | `ProductPriceSchedule.Handler` | `PRODUCT_PRICE_NOT_FUTURE`, as before | done |
| `ADD:BR3` | `ProductAdd.Handler`; for the sample data `DatabaseInitializer` | | done |
| `MAINT:BR6` (`BR14`), `PRICE:BR5` | `GetProductsPaged.Handler` | | done |
| `PLACE:BR4`, `BR7` | `OrderPlace.Handler`, `Order.AssignNumber` | | done |
| `QUERY:BR7`, `BR8` | `ExportOrders.Handler` | | done |
| `VISIT:BR10` | `app/FirstVisitPage.vue`, `app/openingHours.ts`, `describeTimeZone` in `shared/timeZone.ts` | | done |
| `VISIT:BR14` | `app/FirstVisitPage.vue`, `useShopTimeZone` in `features/settings/queries.ts` | | done |
| `SHOP:BR1`, `BR2` | `shared/shop/shop.ts` and its `README.md`: the time zone and its name are gone | | done |
| `FOLLOW:BR6` | nothing to build: its text follows from `SETTINGS:BR9` | | done |
| `DEFAULTS:BR5`, `BR7` | `GetSiteSettings`; `siteDefaultsSchema` in `features/settings/api.ts`, `defaults.ts` | | done |

## Steps, in build order

| # | Layer or part | Files to add or change | State |
|---|---|---|---|
| 1 | Domain | `Settings/ShopTimeZone.cs` (new), `Settings/SiteSettings.cs`, `Orders/Order.cs` | done |
| 2 | Application | `Features/Settings/`, `OrderPlace`, `ExportOrders`, `ProductAdd`, `ProductPriceSchedule`, `GetProductsPaged`, `IDateTimeProvider` | done |
| 3 | Infrastructure | `SiteSettingsConfig`, `DatabaseInitializer`, migration `20270101180000_ShopTimeZone` | done |
| 4 | Client: data | `features/settings/api.ts`, `queries.ts`, `defaults.ts`, `app/startVisit.ts`, `shared/timeZone.ts` | done |
| 5 | Client: pages and texts | `SiteSettingsPage.vue`, `TimeZoneSelect.vue` (new), `MySettingsPage.vue`, the story of the page, `FirstVisitPage.vue`, `openingHours.ts`, `shared/shop/`, texts | done |
| 6 | Architecture documents, as agreed | `historical-data-design.md` §4, with the two places in §8 and §10 that used `clock.Today`; `import-export-design.md` §2 | done |

## Also needed

- **Schema or data:** the new column `app.SiteSettings.TimeZone`, `nvarchar(64)`, not null. The row that exists gets `Asia/Ho_Chi_Minh`; its other settings stay. No other table changes. In Development the
  API applies it when it starts.
- **Settings and permissions:** none
- **For whoever hosts it:** the computer of the API needs the time zone data. Windows and the usual Linux images have them; some small images, such as Alpine, need the package `tzdata`. Without them no
  product has a price.
- **Parts no agent owns:** none

## Contract for the tests

**API**

- `GET /api/v1/site-settings`, for everybody: 200 with `language`, `appearance` and `timeZone`, and nothing else. At the start `timeZone` is `Asia/Ho_Chi_Minh`.
- `PATCH /api/v1/site-settings`, administrators only: 204; 401 for a visitor, 403 for somebody else. `language`, `appearance` and `timeZone` are all optional; null or left out means not changed.
- A time zone that is refused: 422, reported under `TimeZone`, "TimeZone must be the name of a time zone, such as 'Asia/Ho_Chi_Minh'." Nothing named: 422 under `Settings`, as before.
- No other route, input or code changed. `PRODUCT_PRICE_NOT_FUTURE` and `PRODUCT_PRICE_MISSING` now go by the day at the shop.

**Application and domain**

- `SiteSettingsChange.Command(string? Language, Appearance? Appearance, string? TimeZone)`
- `GetSiteSettings.Result(string Language, Appearance Appearance, string TimeZone)`
- `SiteSettings.Change(string? language, Appearance? appearance, string? timeZone)`. In the change history the field is called `TimeZone`.
- `ShopTimeZone.Of(string name)` · `static bool IsKnown(string? name)` · `DateTime TimeAt(DateTime utc)` · `DateOnly DayOf(DateTime utc)` · `DateTime StartOf(DateOnly day)` and `EndOf(DateOnly day)`, both
  in UTC; the end is the start of the next day, and does not belong to the day.
- `unitOfWork.GetShopTimeZoneAsync(cancellationToken)`, in `TpdTemplate.Application.Features.Settings.Common`
- `IDateTimeProvider` has only `UtcNow`. A scenario sets the moment there, in UTC, and the time zone with `SiteSettingsChange`. The data that come with the model have `Asia/Ho_Chi_Minh` in SQLite too.
- `Order.AssignNumber(DateOnly day)`
- In the file of `ExportOrders` the column Placed is a date with a time, not a text, as before.

**Web client**

- "Site settings": the button that opens the list is called "Time zone of the shop: Asia / Ho Chi Minh (GMT+7)", in Vietnamese "Múi giờ của quán: …", and shows only what comes after the colon. The search
  field is called "Search by region or city", as in "My settings". Its description, `aria-describedby`, is the text about the day and the warning; both are always there.
- A time zone that the browser does not know is shown without a distance, written as the others are: `Mars/Base` is "Mars / Base". It stays in the list.
- What is sent is the name that the browser lists. Chromium lists Ho Chi Minh City as `Asia/Saigon`, so choosing it after another one sends `{"timeZone":"Asia/Saigon"}`.
- First visit asks `GET /api/v1/site-settings` by itself each time it is opened. The time zone and "Open now" or "Closed now, …" are two elements `dd`, and neither is there without a time zone.
- After the time zone was saved, the products are read again.
- In `e2e/settings.spec.ts` the selector `main label` now also finds the caption of the time zone, which is a text of 24 pixels and nothing to touch. What one touches there is the button.
- `isOpen(openingHours, timeZone, now)`, `describeTimeZone(name, now)` and `readableTimeZone(name)`; `distanceFromGreenwich` is no longer exported. `openingHours` of `shop` has only `opens` and `closes`.
- `tpdtemplate.site-defaults` in the browser holds the language and the brightness only. An answer without `timeZone` is enough to start the site, but not for "Site settings" or First visit: a fake API
  that answers without it gives an error there, or no time zone.

## Result

2027-01-01, on top of `9de26ac`:

- `dotnet build TpdTemplate.sln`: 0 warnings, 0 errors. `eslint`: 0 problems. `vue-tsc --build` and `vite build`: succeeded.
- Migration, on SQL Server LocalDB through `IMigrator`: `Up` from the one before, `Down` and `Up` again work, the other settings stay, and the model does not differ from the snapshot. It was written by
  hand, because `dotnet ef` does not run on this computer.
- `dotnet test`: 233 passed, 1 failed. `vitest run`: 461 passed, 31 failed. The failures are tests of the earlier rules, listed below.
- Playwright in Edge, all 149, from a copy of the client in which the tests named the time zone: 147 passed. The other 2 measure the caption of the new field; see the contract. In the repo, as the tests are
  now, 9 fail: 5 in `first-visit.spec.ts` and 4 in `settings.spec.ts`.
- Tried with the real API: refusals of a time zone; the price, the number, a new price and the export on both sides of midnight; both pages in both languages, on 375 and 1280 pixels, with the keyboard.

**Tests that fail because a rule changed**, left for `unit-test-agent`

| Tests | Failures | Rule |
|---|---|---|
| `AuthenticationTests.A_visitor_reads_the_site_settings_and_nothing_else` | 1 | `SETTINGS:BR2`, `DEFAULTS:BR5` |
| `app/site-tests/settings.test.ts` | 17 | `SETTINGS:BR2`, `BR5`: the fake answer has no time zone. With one, all pass |
| `app/FirstVisitPage.test.ts` | 13 | `VISIT:BR10`, `BR14`, `SHOP:BR1`, `BR2`. With a time zone in the fake answer, 7 pass; 6 expect "Vietnam time" or a time zone in `shop.ts` |
| `app/site-tests/my-settings.test.ts` | 1 | `VISIT:BR10`, `BR14`. With a time zone in the fake answer it passes |
| `e2e/first-visit.spec.ts`, `e2e/settings.spec.ts` | 9 | `VISIT:BR10`, `SETTINGS:BR2`, `BR5` |

**Existing tests changed**, only because a signature did: `ScenarioContextBase.cs` and `SiteSettingsChangeSteps.cs` pass `null` for the time zone.

**Found on the way and solved**

- Somebody who went back to First visit did not return to the place where they were, as the page was lower until the time zone came (`NAV:BR18`). The browser test found it.

**Open points**

- The API knows fewer time zones than some browsers: of those that Chromium lists, .NET on this computer does not know America/Ciudad_Juarez, America/Coyhaique, Antarctica/Troll and Asia/Urumqi. Choosing
  one is refused with the message of `SETTINGS:VR5`, which the page shows in English in both languages: it has no code from which the site could translate it.
- The story of the page is type-checked, but was not opened in Storybook.

## Findings of the review

By an agent that did not write the code, 2027-01-01, of `72ba2ca`: **Approve**. Fix before merge: none. All of these are for later.

| # | Severity | Finding | Rule | State |
|---|---|---|---|---|
| 1 | minor | A name in the wrong case, such as `asia/ho_chi_minh`, is accepted while .NET has that time zone in memory, and not found after a restart: then the list of products and every order fail until a right name is set. The page never sends such a name; it takes a request written by hand. Fix: `IsKnown` also asks for `zone.Id == name`, tried on Windows | `SETTINGS:VR5` | open |
| 2 | minor | First visit stays without the time zone when the API refuses the sign-in while the time zone is on its way, until the page is opened again. `useCategories` should have the same fault, which is older | `VISIT:BR10`, `BR14` | open |
| 3 | minor | `PRODUCT_PRICE_MISSING` can now reach the bag, after a change further west, and is shown in English on a Vietnamese page. `PLACE:` has no validation rule for this code either | `LANG:BR9` | open |
| 4 | minor | Two things are right but have no test: First visit asks again each time it is opened, and the language can be saved while the API does not know the stored time zone | `SETTINGS:BR10`, `BR3` | open |
| 5 | nit | The spec did not name `ShopTimeZone.cs`, `ShopTimeZoneReader.cs` and `TimeZoneSelect.vue` | | corrected |

The review also tried on SQL Server what the tests could not show: the migration, and the export at the first and the last moment of a day. Both are right.
