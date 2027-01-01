# Feature: Change one's own settings

## Spec Links
- **Source Feature:** `feature-user-settings`
- **Depends on:** [`my-settings-follow-specs.md`](my-settings-follow-specs.md) (must stay consistent: what a setting does, and on which device) · [`site-settings-defaults-specs.md`](site-settings-defaults-specs.md) (the default of the site, and "By device") · [`site-language-specs.md`](../Languages/site-language-specs.md) (must stay consistent: the switch for the language, the names of languages, texts and refusals) · [`app-navigation-specs.md`](../Navigation/app-navigation-specs.md) (must stay consistent: where the page is found, and the two switches) · [`shop-identity-specs.md`](../Shop/shop-identity-specs.md) (the languages offered)
- **Citation prefix:** `MYSET:` · **Scenario-id prefix:** `MSC_ANY_SET`
- **Last synced:** 2027-01-01

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-user-settings` | Settings of one's own | A signed-in user sets their language, light or dark, and time zone, and their account remembers them | Active | 2027-01-01 |

## Persona
- **Signed-in user**, a customer, an administrator or neither: sets the site up for themselves.

**Goal:** Let everybody choose once how the site looks to them.

"The switches" in this file are the two at the top of the page, for the language and for light and dark (`NAV:BR6`). The texts quoted here are the English ones (`LANG:BR2`).

## Business Rules (PO input)
- **BR1:** Every signed-in user can change their own settings, also one who is not registered as a customer. Whose settings they are comes from the sign-in, never from the request. Nobody can read or change those of somebody else, administrators included.
- **BR2:** There are three settings. The language is "Default of the site", "By device" or a language that the shop offers. Light or dark is "Default of the site", "By device", "Light" or "Dark". The time zone is "By device" or one that is chosen from a list. An account has none of them until its user sets it.
- **BR3:** The page "My settings" shows each setting as it holds for the user at that moment: what their account has; where the account has nothing, what this browser remembers; and without that "Default of the site", or "By device" for the time zone. A setting that comes only from the browser says that it is in this browser only until they save. The page says that the settings count on every device on which they sign in. The languages are listed under their own names (`LANG:BR3`). When the shop offers one language, the page has no setting for the language.
- **BR4:** Nothing on the page changes the site until the user uses "Save". It can be used once they changed something on the page, or when a setting is in this browser only. Only those settings are sent, so two devices that change different settings do not undo each other; when both change the same one, the later change counts. The change is sent once: the button is locked until the answer arrives, and nothing is repeated by itself. Then the site confirms it and applies it at once (`LANG:BR4`), and the page shows what is saved. When it is refused or fails, the site stays as it was, says so, and what the user chose is still on the page.
- **BR5:** When a signed-in user uses one of the switches, the site changes at once, and the choice is saved in their account without "Save". Of several choices in a row the last one counts, in the account too. When it cannot be saved, the site keeps the choice, and says that it is not in their account and may be gone the next time they load the site. A switch that is used while "My settings" is open changes that setting on the page too.
- **BR6:** A change that could not be saved is reported on whatever page is open by then, also when the sign-in expired in the meantime, until the user closes the message or somebody signs in or out. Somebody who has signed out in the meantime gets no message.
- **BR7:** The list of time zones has every one that the browser knows, each with its region, its city and its present distance from Greenwich, such as "Asia / Ho Chi Minh (GMT+7)". Typing a part of the region or of the city finds it, with or without accents. A city has the name it has today: Ho Chi Minh, not Saigon.
- **BR8:** While the settings load, a placeholder has their place. When loading fails, the page says so and offers to try again, and nothing can be saved there.
- **BR9:** Everything on the page can be reached and used with the keyboard, the list of time zones included, and a screen reader says what each setting is and what is chosen. Every button and every choice can be touched on an area of at least 44 × 44 pixels. On a screen that is 375 pixels wide or more, every text is shown whole and the page does not move sideways.
- **BR10:** A change of one's own settings is not recorded in the change history.

## Target (Dev input)
- **API:** `PATCH /api/v1/users/me/settings` → 204. Policy: any authenticated user (fallback policy).
- **Handler:** `MySettingsChange.Handler`
- **Page of the web client:** `/my-settings`

## Code Files (Dev input Context)
- **Handler + validator:** `src/TpdTemplate.Application/Features/Settings/Commands/MySettingsChange.cs`
- **Errors:** `src/TpdTemplate.Application/Features/Settings/Common/SettingsErrors.cs`
- **Controller:** `src/TpdTemplate.Api/Controllers/UsersController.cs`
- **Domain:** `src/TpdTemplate.Domain/Settings/UserSettings.cs` · `src/TpdTemplate.Domain/Enums/UserAppearance.cs`
- **Web client:** `src/TpdTemplate.Client/src/features/settings/MySettingsPage.vue`, with `save.ts` and `lastingMessages.ts` beside it (BR4, BR6) · `src/TpdTemplate.Client/src/shared/timeZone.ts` (BR7) · `src/TpdTemplate.Client/src/features/settings/switches.ts` (BR5), for the switches `src/TpdTemplate.Client/src/app/AppSwitches.vue` · `src/TpdTemplate.Client/src/shared/ui/LanguageSwitch.vue` · `src/TpdTemplate.Client/src/shared/ui/AppearanceSwitch.vue`
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Settings/MySettingsChange.feature` · `tests/TpdTemplate.Application.Tests/Steps/Settings/MySettingsChangeSteps.cs` · `tests/TpdTemplate.Api.Tests/AuthenticationTests.cs` (BR1) · of the web client `src/app/site-tests/my-settings.test.ts`, `e2e/my-settings.spec.ts`, and `src/features/settings/MySettingsPage.stories.ts` for how it looks

## Domain Dependencies
### UserSettings
- Description: the settings of one identity (`CUST:BR3`), at most one set each. It comes into being with the first change. It is not a customer: who never registers can have it too.
- Code file: `src/TpdTemplate.Domain/Settings/UserSettings.cs`

### UserAppearance
- Description: stable ids `BySite` = 1, `ByDevice` = 2, `Light` = 3, `Dark` = 4. "Default of the site" exists for a user only, so `Appearance` of the site settings stays as it is.
- Code file: `src/TpdTemplate.Domain/Enums/UserAppearance.cs`

## External Systems (Dev input)
None.

## Inputs (Dev input)
A setting that is left out, or null, is not changed (BR4). At least one has to be there (VR5).
- **Language:** string, optional - `site` for "Default of the site", `device` for "By device", or the short code of a language, such as `vi`
- **Appearance:** `UserAppearance`, optional - `BySite`, `ByDevice`, `Light` or `Dark`
- **TimeZone:** string, optional - `device` for "By device", or the IANA name of a time zone, such as `Asia/Ho_Chi_Minh`

## Output (Dev input)
None.

## Validation Rules (Dev input)
The rules run in this order; the first stage that fails ends the request.

### Field Validation (422, reported by property)
- **VR1:** `Language`, when given, is `site`, `device` or a code of two or three lower-case ASCII letters. Message: "Language must be 'site', 'device', or a language code of two or three lower-case letters."
- **VR2:** `Appearance`, when given, is one of its four values. Message: "Appearance must be BySite, ByDevice, Light or Dark."
- **VR3:** `TimeZone`, when given, is `device`, or has 1 to 64 characters, all of them ASCII letters, digits, `/`, `_`, `+` or `-`. Message: "TimeZone must be 'device', or the name of a time zone such as 'Asia/Ho_Chi_Minh'."
- **VR5:** At least one setting is given. A setting that is null counts as left out. It belongs to no single property, so it is reported under `Settings`. Message: "Name at least one setting to change."

### Concurrency
- **VR4:** The settings of this user did not change between read and save, and nobody created them in the meantime (unique index). Otherwise 409 `CONCURRENCY_CONFLICT`: "The data was changed by someone else. Reload it and try again."

## Scenario Matrix (Tester input)

In all scenarios the shop offers English and Vietnamese, the defaults of the site are "By device", and nobody has settings of their own yet, unless a scenario says otherwise.

### Happy Path Scenarios

#### MSC_ANY_SET_HP_001: The first change of a setting
Validates: BR1, BR2
```gherkin
Given Bob is signed in
And he is not registered as a customer
When the own setting "<Setting>" is changed to "<Value>"
Then it succeeds
And the own setting "<Setting>" is "<Value>"
And the other own settings are not set
Examples:
  | Setting    | Value            |
  | Language   | vi               |
  | Language   | site             |
  | Appearance | Dark             |
  | Appearance | BySite           |
  | TimeZone   | Asia/Ho_Chi_Minh |
  | TimeZone   | device           |
```

#### MSC_ANY_SET_HP_002: Changing settings on the page
Validates: BR2, BR3, BR4
```gherkin
Given Alice is signed in, and reads the site in English and light, as her device asks for
When she opens My settings
Then the language is "Default of the site", and can be "Default of the site", "By device", "English" or "Tiếng Việt"
And light or dark is "Default of the site", and can be "Default of the site", "By device", "Light" or "Dark"
And the time zone is "By device"
And the page says that the settings count on every device on which she signs in
And "Save" cannot be used
When she chooses "Tiếng Việt" and "Dark"
Then the site is still in English, and light
When she uses "Save"
Then the site confirms that her settings are saved
And the site is in Vietnamese, and dark
And "Save" cannot be used
```

#### MSC_ANY_SET_HP_003: A switch saves too
Validates: BR5
```gherkin
Given Alice is signed in, and reads Home in English and light
When she <uses a switch>
Then the site is <result> at once
And <setting> of her account is "<value>", without "Save"
And there is no message

Examples:
  | uses a switch                                | result        | setting           | value      |
  | chooses "Tiếng Việt" at the top of the page  | in Vietnamese | the language      | Tiếng Việt |
  | switches to dark at the top of the page      | dark          | light or dark     | Dark       |
```

#### MSC_ANY_SET_HP_004: Finding a time zone
Validates: BR7
```gherkin
Given Alice is signed in, and has opened My settings
When she opens the list of time zones, and types "<text>"
Then the list has "<time zone>"
When she chooses it, and uses "Save"
Then the time zone is "<time zone>"

Examples:
  | text        | time zone                     |
  | ho chi      | Asia / Ho Chi Minh (GMT+7)    |
  | Hồ Chí Minh | Asia / Ho Chi Minh (GMT+7)    |
  | tokyo       | Asia / Tokyo (GMT+9)          |
```

### Business Rule Scenarios

#### MSC_ANY_SET_BR_001: The other settings stay
Validates: BR4
```gherkin
Given Bob is signed in
And his own setting "Language" has been changed to "vi"
And his own setting "TimeZone" has been changed to "Asia/Tokyo"
When the own setting "Appearance" is changed to "Dark"
Then the own setting "Language" is "vi"
And the own setting "Appearance" is "Dark"
And the own setting "TimeZone" is "Asia/Tokyo"
```

#### MSC_ANY_SET_BR_002: Everybody has settings of their own
Validates: BR1
```gherkin
Given Bob is signed in
And his own setting "Language" has been changed to "vi"
When Root, an administrator, changes the own setting "Language" to "en"
Then the own setting "Language" of Bob is "vi"
And the own setting "Language" of Root is "en"
```

#### MSC_ANY_SET_BR_003: Not in the change history
Validates: BR10
```gherkin
Given Bob is signed in
And his own setting "Language" has been changed to "vi"
When the own setting "Language" is changed to "en"
Then the change history is empty
```

#### MSC_ANY_SET_BR_004: Back to what the site or the device says
Validates: BR2, BR4
```gherkin
Given Alice is signed in, and has switched the site to dark at the top of the page
And her device asks for light, and the default of the site for light or dark is <default>
When she opens My settings
Then light or dark is "Dark"
When she chooses "<choice>", and uses "Save"
Then the site is <brightness>

Examples:
  | default   | choice              | brightness |
  | By device | Default of the site | light      |
  | Dark      | Default of the site | dark       |
  | Dark      | By device           | light      |
```

#### MSC_ANY_SET_BR_005: In this browser only
Validates: BR3, BR4
```gherkin
Given this browser remembers Vietnamese and nothing else, chosen by a visitor
And Alice signs in, and her account has no settings
When she opens My settings
Then the language is "Tiếng Việt", and says that it is in this browser only until she saves
And light or dark is "Default of the site", and says nothing of the kind
And her account still has no settings
When she uses "Save"
Then only the language is sent
And the language no longer says that it is in this browser only
```

#### MSC_ANY_SET_BR_006: Two devices
Validates: BR4
```gherkin
Given Alice is signed in on her phone and on her computer, and has opened My settings on both
When she saves "Tiếng Việt" on the phone
And she then chooses "Dark" on the computer, and uses "Save"
Then only light or dark is sent from the computer
And her account has "Tiếng Việt" and "Dark"
```

#### MSC_ANY_SET_BR_007: A second click
Validates: BR4
```gherkin
Given Alice is signed in, and has chosen "Dark" on My settings
When she uses "Save" twice before the answer arrives
Then the change is sent once
```

#### MSC_ANY_SET_BR_008: "Save" does not work
Validates: BR4
```gherkin
Given Alice is signed in, reads the site in light, and has chosen "Dark" on My settings
When she uses "Save", and the API <failure>
Then the page says that it did not work
And the site is still light
And "Dark" is still chosen on the page
And "Save" can be used again

Examples:
  | failure                                |
  | cannot be reached                      |
  | refuses it with "CONCURRENCY_CONFLICT" |
```

#### MSC_ANY_SET_BR_009: A switch that cannot save
Validates: BR5, BR6
```gherkin
Given Alice is signed in, and reads Home in light
When she switches to dark at the top of the page, and the API cannot be reached
Then the site is dark
And it says that the choice is not in her account, and may be gone the next time she loads the site
And the message stays until she closes it
```

#### MSC_ANY_SET_BR_010: Several choices in a row
Validates: BR5
```gherkin
Given Alice is signed in, and reads the site in light
When she switches to dark, to light and to dark again before the first answer arrives
Then the site is dark
And light or dark of her account is "Dark" in the end, in whatever order the answers arrive
```

#### MSC_ANY_SET_BR_011: A switch while the page is open
Validates: BR5
```gherkin
Given Alice is signed in, and has chosen "Light" on My settings without saving
When she switches to dark at the top of the page
Then light or dark on the page is "Dark"
And "Save" cannot be used once her account has it
```

#### MSC_ANY_SET_BR_012: The page was left before the answer
Validates: BR6
```gherkin
Given Alice is signed in, and has used "Save" on My settings
When she <does> before the answer arrives, and then the change fails
Then <result>

Examples:
  | does                                          | result                                                                         |
  | goes to Home                                  | Home says that her settings could not be saved, until she closes the message   |
  | signs out                                     | there is no message                                                            |
  | is still on the page when her sign-in expires | the sign-in page says the same, until she closes the message or signs in again |
```

#### MSC_ANY_SET_BR_013: A shop with one language
Validates: BR3
```gherkin
Given the shop offers English only
And Alice is signed in
When she opens My settings
Then she can set light or dark, and the time zone
And there is no setting for the language
```

#### MSC_ANY_SET_BR_014: The settings cannot be loaded
Validates: BR8
```gherkin
Given Alice is signed in
And the site cannot load her settings
When she opens My settings
Then the page says that it did not work, and offers to try again
And there is no "Save" that can be used
```

#### MSC_ANY_SET_BR_015: With the keyboard, and on a phone
Validates: BR9
```gherkin
Given Alice is signed in, and uses <device>
When she opens My settings
Then she can choose a language, light or dark, and the time zone "Asia / Tokyo (GMT+9)", and save them
And every choice and every button is at least 44 × 44 pixels
And the page does not move sideways

Examples:
  | device                                 |
  | the keyboard only                      |
  | a phone with a screen of 375 pixels    |
```

#### MSC_ANY_SET_BR_016: Two changes at the same moment
Validates: VR4
```gherkin
Given Bob is signed in
And his own settings <state>
When the own setting "Language" is changed to "vi" while he is changing his settings on another device
Then the one that is saved last is refused with "CONCURRENCY_CONFLICT"
Examples:
  | state                                    |
  | are not set                              |
  | have "Language" changed to "en" earlier  |
```

### Permission Scenarios

#### MSC_ANY_SET_PM_001: A visitor signs in first
Validates: BR1, SIGNIN:BR2
```gherkin
Given Alice is not signed in
When she opens the address of My settings
Then she sees the sign-in page
When she signs in with Google
Then she sees My settings
```

### Field Validation Scenarios

#### MSC_ANY_SET_FV_001: A language that cannot be one
Validates: VR1
```gherkin
Given Bob is signed in
When the own setting "Language" is changed to "<Value>"
Then the outcome is "<Outcome>"
Examples:
  | Value  | Outcome |
  | site   | success |
  | device | success |
  | vi     | success |
  | fil    | success |
  | v      | refused |
  | viet   | refused |
  | VI     | refused |
  | v1     | refused |
  |        | refused |
```
`refused` means: validation fails on "Language" with "Language must be 'site', 'device', or a language code of two or three lower-case letters.", and the setting is still not set.

#### MSC_ANY_SET_FV_002: A brightness that does not exist
Validates: VR2
```gherkin
Given Bob is signed in
When the own setting "Appearance" is changed to the unknown value 5
Then validation fails on "Appearance" with "Appearance must be BySite, ByDevice, Light or Dark."
And the own setting "Appearance" is not set
```

#### MSC_ANY_SET_FV_003: A time zone that cannot be one
Validates: VR3
```gherkin
Given Bob is signed in
When the own setting "TimeZone" is changed to <Value>
Then the outcome is "<Outcome>"
Examples:
  | Value                                | Outcome |
  | "device"                             | success |
  | "America/Argentina/ComodRivadavia"   | success |
  | "Etc/GMT+7"                          | success |
  | a name of 64 letters                 | success |
  | a name of 65 letters                 | refused |
  | "Asia/Ho Chi Minh"                   | refused |
  | "Asia/Hồ_Chí_Minh"                   | refused |
  | ""                                   | refused |
```
`refused` means: validation fails on "TimeZone" with "TimeZone must be 'device', or the name of a time zone such as 'Asia/Ho_Chi_Minh'.", and the setting is still not set.

#### MSC_ANY_SET_FV_004: A change that names no setting
Validates: VR5
```gherkin
Given Bob is signed in
And his own setting "Language" has been changed to "vi"
When the own settings are changed without naming one
Then validation fails on "Settings" with "Name at least one setting to change."
And the own setting "Language" is "vi"
And the own setting "Appearance" is not set
And the own setting "TimeZone" is not set
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR1, for a visitor | The policy sits on the endpoint, so a scenario cannot reach it: a test in `tests/TpdTemplate.Api.Tests` has to prove 401 without a sign-in. |
| BR7, "every one that the browser knows" | The list differs between browsers. A test compares it with what its own browser says. |
| BR8, the placeholder | How it looks while the settings load: seen by a person, in the stories of the page. |
| BR9, the screen reader | A test checks the names and the state of the choices. How it sounds needs a person. |

## Edge Cases
- An unknown name for `Appearance` is refused with a framework 400 and no `errorCode`; a number outside the enum reaches VR2.
- The API knows neither the languages that the site offers nor the time zones that a browser knows: these lists are in the web client, and differ between browsers. It takes what looks like one, and the site then does what `FOLLOW:BR7` says.
- The names of regions and cities are English in every language of the site, because they come from the browser as technical names.
- A sign-in that has expired when a change is sent makes the user a visitor (`NAV:BR17`). A choice of a switch then stays in the browser, and the message of BR5 appears.
- When a switch that is used while "My settings" is open cannot save, its choice stays on the page as one that is not saved, and "Save" tries again.
- Whoever closes the tab or loads another site before the answer arrives learns nothing about it. When the connection fails before the answer arrives, the change may have been saved; saving it again does no harm.
- An account keeps the identity and these three values, and no name or e-mail address with them.
