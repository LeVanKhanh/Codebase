# Feature: Change the site settings

## Spec Links
- **Source Feature:** `feature-shop-time-zone`
- **Depends on:** [`site-settings-defaults-specs.md`](site-settings-defaults-specs.md) (must stay consistent: what a setting does) · [`shop-identity-specs.md`](../Shop/shop-identity-specs.md) (the languages offered) · [`site-language-specs.md`](../Languages/site-language-specs.md) (names of languages, texts and refusals) · [`app-navigation-specs.md`](../Navigation/app-navigation-specs.md) (must stay consistent: who finds the page) · [`user-current-specs.md`](../Users/user-current-specs.md) (who is an administrator) · [`my-settings-change-specs.md`](my-settings-change-specs.md) (the list of time zones)
- **Citation prefix:** `SETTINGS:` · **Scenario-id prefixes:** `SSC_ADM_SET`, `SSC_ANY_SET`
- **Last synced:** 2027-01-01

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-site-settings` | Defaults set by an administrator | An administrator sets the default language and the default for light or dark on a page of the site, without a new build | Active | 2026-12-31 |
| `feature-user-settings` | No failure goes unseen | An administrator who left the page learns that a change was not saved | Active | 2027-01-01 |
| `feature-shop-time-zone` | The day of the shop | An administrator sets the time zone of the shop, and a day starts at midnight there: for prices, for the export and for the number of an order | Active | 2027-01-01 |

## Persona
- **Administrator**: sets what somebody gets who has not chosen for themselves, and where the clock of the shop is.
- **Everybody else**: cannot see or change the settings on this page.

**Goal:** Let the shop decide how the site greets people and when its day starts, without touching the source.

The texts quoted here are the English ones (`LANG:BR2`).

## Business Rules (PO input)
- **BR1:** Only an administrator can change the site settings.
- **BR2:** There are three site settings: the default language, the default for light or dark, and the time zone of the shop. Each of the two defaults is either "By device" or one fixed value: a language that the shop offers, and light or dark. Until an administrator changes it, a default is "By device". The time zone is always one from a list, never "By device". Until an administrator changes it, it is `Asia/Ho_Chi_Minh`, that of the sample shop.
- **BR3:** A change touches only the settings that the administrator changed; the others stay as they are at that moment. When two administrators change the same setting one after the other, the later change counts.
- **BR4:** Every change, the first one included, is recorded in the change history: the setting, old value, new value, who and when. A change to the value that a setting already has records nothing.
- **BR5:** The page "Site settings" shows the three settings with their present values. It says of the two defaults that they are for everybody who has not chosen for themselves, and that they count from the next time somebody loads the site. The time zones are listed and found as `MYSET:BR7` says. One that this browser does not know is shown by its name alone. The languages are listed under their own names (`LANG:BR3`), after "By device". A language that the shop does not offer is shown as "By device", because that is what it does (`DEFAULTS:BR8`). When the shop offers one language, the page has no setting for the language.
- **BR6:** Nothing changes until the administrator uses "Save", which cannot be used as long as nothing was changed on the page. The change is sent once: the button is locked until the answer arrives, and nothing is repeated by itself. Then the site confirms it, and the page shows what is saved. When it is refused or fails, the site says so, and what the administrator chose is still there. Whoever has left the page by then is told on the page that is open, until they close the message or somebody signs in or out; whoever has signed out gets no message.
- **BR7:** Somebody who is signed in, but is not an administrator, and opens the address of the page reads that it is for administrators only. They see no setting. A visitor signs in first (`SIGNIN:BR2`).
- **BR8:** While the settings load, a placeholder has their place. When loading fails, or the site cannot find out whether somebody is an administrator, the page says that it did not work and offers to try again, and nothing can be saved.
- **BR9:** A day of the shop starts at 0:00 on the clock in the time zone of the shop, and ends when the next one starts. Where the clocks skip that hour, the day starts with the first moment it has. Every rule that speaks of a day of the shop means this one, whoever asks and wherever they are.
- **BR10:** A new time zone counts at once, for everybody. It changes no order: neither its prices nor its number. It can move today by a day: a price then starts earlier or later than planned, and a product that was added today can be without a price, and cannot be ordered, until that day comes again. The page says next to the setting what goes by it, and warns of this. Nothing else is done about it.

## Target (Dev input)
- **API:** `PATCH /api/v1/site-settings` → 204. Policy: `Policies.Admin`.
- **Handler:** `SiteSettingsChange.Handler`
- **Page of the web client:** `/site-settings`

## Code Files (Dev input Context)
- **Handler + validator:** `src/TpdTemplate.Application/Features/Settings/Commands/SiteSettingsChange.cs`
- **Errors:** `src/TpdTemplate.Application/Features/Settings/Common/SettingsErrors.cs`
- **The time zone for other handlers:** `src/TpdTemplate.Application/Features/Settings/Common/ShopTimeZoneReader.cs` (BR9, BR10)
- **Controller:** `src/TpdTemplate.Api/Controllers/SiteSettingsController.cs`
- **Domain:** `src/TpdTemplate.Domain/Settings/SiteSettings.cs` · `src/TpdTemplate.Domain/Settings/ShopTimeZone.cs` (BR9, VR5) · `src/TpdTemplate.Domain/Enums/Appearance.cs`
- **Web client:** `src/TpdTemplate.Client/src/features/settings/SiteSettingsPage.vue` · `TimeZoneSelect.vue`, `queries.ts` and `api.ts` next to it
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Settings/SiteSettingsChange.feature` · `tests/TpdTemplate.Application.Tests/Steps/Settings/SiteSettingsChangeSteps.cs` · `tests/TpdTemplate.Api.Tests/AuthenticationTests.cs` (BR1) · of the web client `src/app/site-tests/settings.test.ts`, `e2e/settings.spec.ts`, and `src/features/settings/SiteSettingsPage.stories.ts` for how it looks

## Domain Dependencies
### SiteSettings
- Description: the settings of the whole site, the time zone of the shop included. There is exactly one set of them, and it cannot be deleted. Its changes are recorded in the change history.
- Code file: `src/TpdTemplate.Domain/Settings/SiteSettings.cs`

### Appearance
- Description: stable ids `ByDevice` = 1, `Light` = 2, `Dark` = 3.
- Code file: `src/TpdTemplate.Domain/Enums/Appearance.cs`

## External Systems (Dev input)
None.

## Inputs (Dev input)
A setting that is left out, or null, is not changed (BR3). At least one has to be there (VR4).
- **Language:** string, optional - `device` for "By device", or the short code of a language, such as `vi`
- **Appearance:** `Appearance`, optional - `ByDevice`, `Light` or `Dark`
- **TimeZone:** string, optional - the IANA name of a time zone, such as `Asia/Ho_Chi_Minh`

## Output (Dev input)
None.

## Validation Rules (Dev input)
The rules run in this order; the first stage that fails ends the request.

### Field Validation (422, reported by property)
- **VR1:** `Language`, when given, is `device` or a code of two or three lower-case ASCII letters. Message: "Language must be 'device', or a language code of two or three lower-case letters."
- **VR2:** `Appearance`, when given, is one of its three values. Message: "Appearance must be ByDevice, Light or Dark."
- **VR5:** `TimeZone`, when given, is the IANA name of a time zone that the API knows: it has to work out the day with it. Message: "TimeZone must be the name of a time zone, such as 'Asia/Ho_Chi_Minh'."
- **VR4:** At least one setting is given. A setting that is null counts as left out. It belongs to no single property, so it is reported under `Settings`. Message: "Name at least one setting to change."

### Concurrency
- **VR3:** The settings did not change between read and save. Otherwise 409 `CONCURRENCY_CONFLICT`: "The data was changed by someone else. Reload it and try again."

## Scenario Matrix (Tester input)

In all scenarios nobody has changed the site settings yet, and the shop offers English and Vietnamese, unless a scenario says otherwise.

### Happy Path Scenarios

#### SSC_ADM_SET_HP_001: The first change of a setting
Validates: BR2, BR4
```gherkin
Given Root is signed in as administrator
When the site setting "<Setting>" is changed to "<Value>"
Then it succeeds
And the site setting "<Setting>" is "<Value>"
And the history of the site settings shows "<Setting>" going from "<Before>" to "<Value>" by "Test|Root"
Examples:
  | Setting    | Before           | Value        |
  | Language   | device           | vi           |
  | Appearance | ByDevice         | Dark         |
  | TimeZone   | Asia/Ho_Chi_Minh | Europe/Paris |
```

#### SSC_ADM_SET_HP_002: Back to "By device"
Validates: BR2, BR4
```gherkin
Given Root is signed in as administrator
And the site setting "Language" has been changed to "vi"
When the site setting "Language" is changed to "device"
Then it succeeds
And the site setting "Language" is "device"
And the history of the site settings shows "Language" going from "vi" to "device" by "Test|Root"
```

#### SSC_ADM_SET_HP_003: Changing a default on the page
Validates: BR5, BR6
```gherkin
Given Test User is signed in as an administrator
When they open Site settings
Then the default language is "By device", and can be "By device", "English" or "Tiếng Việt"
And the default for light or dark is "By device", and can be "By device", "Light" or "Dark"
And the time zone of the shop is "Asia / Ho Chi Minh (GMT+7)"
And the page says for whom the two defaults are, and from when they count
And "Save" cannot be used
When they choose "Tiếng Việt" as the default language, and use "Save"
Then the site confirms that the settings are saved
And the default language is "Tiếng Việt"
And "Save" cannot be used
```

#### SSC_ADM_SET_HP_004: Changing the time zone of the shop on the page
Validates: BR5, BR6, BR10
```gherkin
Given Test User is signed in as an administrator, on 1 January 2027
When they open Site settings
Then next to the time zone of the shop the page says that it decides when a day starts
And it warns that a change can move today by a day, and leave a product without a price
When they type "paris" in the list of time zones, choose "Europe / Paris (GMT+1)", and use "Save"
Then only the time zone is sent
And the site confirms that the settings are saved
And the time zone of the shop is "Europe / Paris (GMT+1)"
```

### Business Rule Scenarios

#### SSC_ADM_SET_BR_001: The other settings stay
Validates: BR3
```gherkin
Given Root is signed in as administrator
And the site setting "Language" has been changed to "vi"
And the site setting "TimeZone" has been changed to "Europe/Paris"
When the site setting "Appearance" is changed to "Dark"
Then the site setting "Language" is "vi"
And the site setting "Appearance" is "Dark"
And the site setting "TimeZone" is "Europe/Paris"
```

#### SSC_ADM_SET_BR_002: A value that a setting already has
Validates: BR4
```gherkin
Given Root is signed in as administrator
When the site setting "Language" is changed to "device"
Then it succeeds
And the history of the site settings is empty
```

#### SSC_ADM_SET_BR_003: Two administrators with the page open
Validates: BR3, BR6
```gherkin
Given Test User is signed in as an administrator, and has opened Site settings
And another administrator has changed the default language to Vietnamese since then
When Test User chooses "Dark", and uses "Save"
Then only the setting for light or dark is sent
And the page shows "Dark", and "Tiếng Việt" as the default language
```

#### SSC_ADM_SET_BR_004: A second click
Validates: BR6
```gherkin
Given Test User is signed in as an administrator, and has chosen "Dark" on Site settings
When they use "Save" twice before the answer arrives
Then the change is sent once
```

#### SSC_ADM_SET_BR_005: The change does not arrive
Validates: BR6
```gherkin
Given Test User is signed in as an administrator, and has chosen "Dark" on Site settings
When they use "Save", and the API <failure>
Then the page says that it did not work
And "Dark" is still chosen
And "Save" can be used again

Examples:
  | failure                                  |
  | cannot be reached                        |
  | refuses it with "CONCURRENCY_CONFLICT"   |
```

#### SSC_ADM_SET_BR_006: A shop with one language
Validates: BR5
```gherkin
Given the shop offers English only
And Test User is signed in as an administrator
When they open Site settings
Then they can set the default for light or dark, and the time zone of the shop
And there is no setting for the language
```

#### SSC_ADM_SET_BR_007: A language that is gone
Validates: BR5
```gherkin
Given the default language is Vietnamese
And the shop now offers English and French
And Test User is signed in as an administrator
When they open Site settings
Then the default language is "By device"
```

#### SSC_ADM_SET_BR_008: The settings cannot be loaded
Validates: BR8
```gherkin
Given Test User is signed in as an administrator
And the site cannot <failure>
When they open Site settings
Then the page says that it did not work, and offers to try again
And there is no "Save" that can be used

Examples:
  | failure                                      |
  | load the site settings                       |
  | find out whether they are an administrator   |
```

#### SSC_ADM_SET_BR_009: Two changes at the same moment
Validates: VR3
```gherkin
Given Root is signed in as administrator
When the site setting "Language" is changed to "vi" while someone else is changing the site settings
Then the one who saves last is refused with "CONCURRENCY_CONFLICT"
```

#### SSC_ADM_SET_BR_010: The page was left before the answer
Validates: BR6
```gherkin
Given Test User is signed in as an administrator, and has used "Save" on Site settings
When they <do> before the answer arrives, and then the change fails
Then <result>

Examples:
  | do           | result                                                                            |
  | go to Home   | Home says that the site settings could not be saved, until they close the message |
  | sign out     | there is no message                                                               |
```

#### SSC_ADM_SET_BR_011: Back on the page before the answer
Validates: BR6
```gherkin
Given Test User is signed in as an administrator, has chosen "Dark" on Site settings, and has used "Save"
When they go to Home and back to Site settings before the answer arrives
And the change is saved, and the settings that were read before it arrive only then
Then the page shows "Dark"
```

#### SSC_ADM_SET_BR_012: The same city under another name
Validates: BR5, BR6
```gherkin
Given the time zone of the shop is `Asia/Ho_Chi_Minh`
And Test User is signed in as an administrator, with a browser that lists this city as `Asia/Saigon`
When they open Site settings
Then the time zone of the shop is "Asia / Ho Chi Minh (GMT+7)"
When they choose "Asia / Ho Chi Minh (GMT+7)"
Then "Save" cannot be used
```

#### SSC_ADM_SET_BR_013: A time zone that this browser does not know
Validates: BR5
```gherkin
Given the time zone of the shop is one that the browser of Test User does not know
And Test User is signed in as an administrator
When they open Site settings
Then the page shows the name of that time zone, without a distance from Greenwich
And they can change the other settings
```

#### SSC_ADM_SET_BR_014: Today moves back by a day
Validates: BR9, BR10, MAINT:BR14
```gherkin
Given Root is signed in as administrator
And it is "2026-03-10 02:00" in UTC
And a product "PEN" is added with stock 5 at 2.50 "EUR"
When the site setting "TimeZone" is changed to "America/New_York"
Then the catalogue says that "PEN" cannot be ordered
When it is "2026-03-10 04:00" in UTC
Then the catalogue says that "PEN" can be ordered
```

### Permission Scenarios

#### SSC_ANY_SET_PM_001: Not for everybody
Validates: BR7
```gherkin
Given Alice is <state>
When she opens the address of Site settings
Then <result>

Examples:
  | state                                    | result                                                                      |
  | not signed in                            | she sees the sign-in page                                                   |
  | signed in, and is not an administrator   | she reads that the page is for administrators only, and sees no setting     |
```

### Field Validation Scenarios

#### SSC_ADM_SET_FV_001: A language that cannot be one
Validates: VR1
```gherkin
Given Root is signed in as administrator
When the site setting "Language" is changed to "<Value>"
Then the outcome is "<Outcome>"
Examples:
  | Value  | Outcome |
  | v      | refused |
  | vi     | success |
  | fil    | success |
  | viet   | refused |
  | VI     | refused |
  | v1     | refused |
  |        | refused |
```
`refused` means: validation fails on "Language" with "Language must be 'device', or a language code of two or three lower-case letters.", and the setting is still "device".

#### SSC_ADM_SET_FV_002: Neither light nor dark
Validates: VR2
```gherkin
Given Root is signed in as administrator
When the site setting "Appearance" is changed to the unknown value 4
Then validation fails on "Appearance" with "Appearance must be ByDevice, Light or Dark."
And the site setting "Appearance" is "ByDevice"
```

#### SSC_ADM_SET_FV_003: A change that names no setting
Validates: VR4
```gherkin
Given Root is signed in as administrator
When the site settings are changed without naming one
Then validation fails on "Settings" with "Name at least one setting to change."
And the site setting "Language" is "device"
And the site setting "Appearance" is "ByDevice"
And the site setting "TimeZone" is "Asia/Ho_Chi_Minh"
And the history of the site settings is empty
```

#### SSC_ADM_SET_FV_004: A time zone that is none
Validates: BR2, VR5
```gherkin
Given Root is signed in as administrator
When the site setting "TimeZone" is changed to "<Value>"
Then the outcome is "<Outcome>"
Examples:
  | Value                          | Outcome |
  | Europe/Paris                   | success |
  | Asia/Saigon                    | success |
  | America/Argentina/Rio_Gallegos | success |
  | Mars/Base                      | refused |
  | device                         | refused |
  | SE Asia Standard Time          | refused |
  | UTC+12                         | refused |
  |                                | refused |
```
`refused` means: validation fails on "TimeZone" with "TimeZone must be the name of a time zone, such as 'Asia/Ho_Chi_Minh'.", and the setting is still "Asia/Ho_Chi_Minh".

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR1 | The policy sits on the endpoint, so a scenario cannot reach it: a test in `tests/TpdTemplate.Api.Tests` has to prove 401 for a visitor and 403 for a user who is not an administrator. |
| BR8, the placeholder | How it looks while the settings load: seen by a person, in the stories of the page. |

## Edge Cases
- An unknown name for `Appearance` is refused with a framework 400 and no `errorCode`; a number outside the enum reaches VR2.
- The API does not know which languages the site offers: that list is in the source of the web client. It takes any code that looks like one, and the site then does what `DEFAULTS:BR8` says.
- An administrator who chose a language, or light or dark, for themselves sees no difference after a change. Their own choice comes first (`DEFAULTS:BR2`).
- The list of the browser and that of the API can differ by a few names, such as a city that was renamed not long ago. A time zone that the API does not know is refused (VR5), and that refusal is in English (`LANG:BR9`).
- `SE Asia Standard Time` and `UTC+12` are names that Windows has for time zones. No browser knows them, so the API refuses them, also where it runs on Windows.
- A change to a time zone further east can move today on by a day: a price that was planned for tomorrow then starts at once.
- A price that is in force can have to wait again after a change further west. This is the one exception to "a price that has started stays" (`PRICE:BR2`), and no price is edited by it.
- When the connection fails before the answer arrives, the change may have been saved. Saving the same value again does no harm.
