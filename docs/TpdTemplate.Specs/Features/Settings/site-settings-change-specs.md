# Feature: Change the site settings

## Spec Links
- **Source Feature:** `feature-user-settings`
- **Depends on:** [`site-settings-defaults-specs.md`](site-settings-defaults-specs.md) (must stay consistent: what a setting does) · [`shop-identity-specs.md`](../Shop/shop-identity-specs.md) (the languages offered) · [`site-language-specs.md`](../Languages/site-language-specs.md) (names of languages, texts and refusals) · [`app-navigation-specs.md`](../Navigation/app-navigation-specs.md) (must stay consistent: who finds the page) · [`user-current-specs.md`](../Users/user-current-specs.md) (who is an administrator)
- **Citation prefix:** `SETTINGS:` · **Scenario-id prefixes:** `SSC_ADM_SET`, `SSC_ANY_SET`
- **Last synced:** 2027-01-01

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-site-settings` | Defaults set by an administrator | An administrator sets the default language and the default for light or dark on a page of the site, without a new build | Active | 2026-12-31 |
| `feature-user-settings` | No failure goes unseen | An administrator who left the page learns that a change was not saved | Active | 2027-01-01 |

## Persona
- **Administrator**: sets what somebody gets who has not chosen for themselves.
- **Everybody else**: cannot see or change the settings on this page.

**Goal:** Let the shop decide how the site greets people, without touching the source.

The texts quoted here are the English ones (`LANG:BR2`).

## Business Rules (PO input)
- **BR1:** Only an administrator can change the site settings.
- **BR2:** There are two site settings: the default language, and the default for light or dark. Each is either "By device" or one fixed value: a language that the shop offers, and light or dark. Until an administrator changes it, a setting is "By device".
- **BR3:** A change touches only the settings that the administrator changed; the other one stays as it is at that moment. When two administrators change the same setting one after the other, the later change counts.
- **BR4:** Every change, the first one included, is recorded in the change history: the setting, old value, new value, who and when. A change to the value that a setting already has records nothing.
- **BR5:** The page "Site settings" shows both settings with their present values. It says that they are for everybody who has not chosen for themselves, and that they count from the next time somebody loads the site. The languages are listed under their own names (`LANG:BR3`), after "By device". A language that the shop does not offer is shown as "By device", because that is what it does (`DEFAULTS:BR8`). When the shop offers one language, the page has no setting for the language.
- **BR6:** Nothing changes until the administrator uses "Save", which cannot be used as long as nothing was changed on the page. The change is sent once: the button is locked until the answer arrives, and nothing is repeated by itself. Then the site confirms it, and the page shows what is saved. When it is refused or fails, the site says so, and what the administrator chose is still there. Whoever has left the page by then is told on the page that is open, until they close the message or somebody signs in or out; whoever has signed out gets no message.
- **BR7:** Somebody who is signed in, but is not an administrator, and opens the address of the page reads that it is for administrators only. They see no setting. A visitor signs in first (`SIGNIN:BR2`).
- **BR8:** While the settings load, a placeholder has their place. When loading fails, or the site cannot find out whether somebody is an administrator, the page says that it did not work and offers to try again, and nothing can be saved.

## Target (Dev input)
- **API:** `PATCH /api/v1/site-settings` → 204. Policy: `Policies.Admin`.
- **Handler:** `SiteSettingsChange.Handler`
- **Page of the web client:** `/site-settings`

## Code Files (Dev input Context)
- **Handler + validator:** `src/TpdTemplate.Application/Features/Settings/Commands/SiteSettingsChange.cs`
- **Errors:** `src/TpdTemplate.Application/Features/Settings/Common/SettingsErrors.cs`
- **Controller:** `src/TpdTemplate.Api/Controllers/SiteSettingsController.cs`
- **Domain:** `src/TpdTemplate.Domain/Settings/SiteSettings.cs` · `src/TpdTemplate.Domain/Enums/Appearance.cs`
- **Web client:** `src/TpdTemplate.Client/src/features/settings/SiteSettingsPage.vue` · `queries.ts` and `api.ts` next to it
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Settings/SiteSettingsChange.feature` · `tests/TpdTemplate.Application.Tests/Steps/Settings/SiteSettingsChangeSteps.cs` · `tests/TpdTemplate.Api.Tests/AuthenticationTests.cs` (BR1) · of the web client `src/app/site-tests/settings.test.ts`, `e2e/settings.spec.ts`, and `src/features/settings/SiteSettingsPage.stories.ts` for how it looks

## Domain Dependencies
### SiteSettings
- Description: the settings of the whole site. There is exactly one set of them, and it cannot be deleted. Its changes are recorded in the change history.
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

## Output (Dev input)
None.

## Validation Rules (Dev input)
The rules run in this order; the first stage that fails ends the request.

### Field Validation (422, reported by property)
- **VR1:** `Language`, when given, is `device` or a code of two or three lower-case ASCII letters. Message: "Language must be 'device', or a language code of two or three lower-case letters."
- **VR2:** `Appearance`, when given, is one of its three values. Message: "Appearance must be ByDevice, Light or Dark."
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
  | Setting    | Before   | Value |
  | Language   | device   | vi    |
  | Appearance | ByDevice | Dark  |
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
And the page says for whom the settings are, and from when they count
And "Save" cannot be used
When they choose "Tiếng Việt" as the default language, and use "Save"
Then the site confirms that the settings are saved
And the default language is "Tiếng Việt"
And "Save" cannot be used
```

### Business Rule Scenarios

#### SSC_ADM_SET_BR_001: The other setting stays
Validates: BR3
```gherkin
Given Root is signed in as administrator
And the site setting "Language" has been changed to "vi"
When the site setting "Appearance" is changed to "Dark"
Then the site setting "Language" is "vi"
And the site setting "Appearance" is "Dark"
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
Then they can set the default for light or dark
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
And the history of the site settings is empty
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR1 | The policy sits on the endpoint, so a scenario cannot reach it: a test in `tests/TpdTemplate.Api.Tests` has to prove 401 for a visitor and 403 for a user who is not an administrator. |
| BR8, the placeholder | How it looks while the settings load: seen by a person, in the stories of the page. |

## Edge Cases
- An unknown name for `Appearance` is refused with a framework 400 and no `errorCode`; a number outside the enum reaches VR2.
- The API does not know which languages the site offers: that list is in the source of the web client. It takes any code that looks like one, and the site then does what `DEFAULTS:BR8` says.
- An administrator who chose a language, or light or dark, for themselves sees no difference after a change. Their own choice comes first (`DEFAULTS:BR2`).
- When the connection fails before the answer arrives, the change may have been saved. Saving the same value again does no harm.
