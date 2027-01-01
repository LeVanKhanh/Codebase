# Feature: Start with the defaults of the site

## Spec Links
- **Source Feature:** `feature-user-settings`
- **Depends on:** [`site-settings-change-specs.md`](site-settings-change-specs.md) (must stay consistent: which settings there are) · [`site-language-specs.md`](../Languages/site-language-specs.md) (must stay consistent: the choice of a language, and the first visit) · [`my-settings-change-specs.md`](my-settings-change-specs.md) and [`my-settings-follow-specs.md`](my-settings-follow-specs.md) (must stay consistent: the choice of a signed-in user) · [`shop-identity-specs.md`](../Shop/shop-identity-specs.md) (the languages offered)
- **Citation prefix:** `DEFAULTS:` · **Scenario-id prefix:** `SDF_ANY_SIT`
- **Last synced:** 2027-01-01

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-site-settings` | The defaults reach everybody | Somebody who has not chosen gets the language and the brightness that the administrator set | Active | 2026-12-31 |
| `feature-user-settings` | A choice can come from the account | What a signed-in user set for themselves counts as their choice on every device, and they can go back to the default | Active | 2027-01-01 |

## Persona
- **Visitor**, signed in or not: sees the site as the shop wants it, until they choose for themselves.

**Goal:** Let the site greet people the way the shop decided, and never overrule what somebody chose.

"Light or dark" is how the site looks. The two switches are those at the top of the page (`NAV:BR6`) and on the sign-in page (`SIGNIN:BR7`).

## Business Rules (PO input)
- **BR1:** What somebody chose comes first; then the default that an administrator set (`SETTINGS:BR2`); and when that is "By device", what their device says. The language, and light or dark, are decided separately. A choice can itself be "By device" (`MYSET:BR2`); then the default does not count.
- **BR2:** Somebody has chosen once they used the switch for it in this browser, or once an account brought a choice to it (`FOLLOW:BR4`). A default never replaces a choice, also when it changes later, and is never remembered as one. Only "Default of the site" in "My settings" takes a choice away (`MYSET:BR2`).
- **BR3:** The browser remembers the choice of light or dark, whoever uses it and also after signing out. For a signed-in user their account remembers it too (`MYSET:BR5`), and the account comes first (`FOLLOW:BR1`).
- **BR4:** "By device" means for the language what `LANG:BR5` says about the browser. For light or dark it means what the device asks for, and light when it asks for nothing.
- **BR5:** The defaults are the same for everybody, signed in or not, and hold on every page, the sign-in page included. Everybody can read them; nobody learns from them who changed them or when.
- **BR6:** A changed default counts from the next time somebody loads the site. It does not change a page that is already open.
- **BR7:** Somebody who has not chosen both waits for the defaults before the first page appears, at most 1 second. Where the shop offers one language there is none to choose, so whoever has chosen light or dark does not wait. A signed-in user also waits for their own settings (`FOLLOW:BR3`), within the same second, and for the defaults only when those settings leave something to them. When the defaults are not there by then, or cannot be loaded, the site uses the ones that this browser got last, and without those "By device". It gives no message, and an answer that comes later does not change what is on the screen. So the site never starts in one language or brightness and then changes to another by itself.
- **BR8:** A default language that the shop does not offer counts as "By device".

## Target (Dev input)
- **API:** `GET /api/v1/site-settings` → 200. Policy: `[AllowAnonymous]`.
- **Handler:** `GetSiteSettings.Handler`

## Code Files (Dev input Context)
- **Handler:** `src/TpdTemplate.Application/Features/Settings/Queries/GetSiteSettings.cs`
- **Controller:** `src/TpdTemplate.Api/Controllers/SiteSettingsController.cs`
- **Web client, reading them:** `src/TpdTemplate.Client/src/features/settings/defaults.ts` · `api.ts` next to it
- **Web client, using them:** `src/TpdTemplate.Client/src/app/startVisit.ts`, called by `src/TpdTemplate.Client/src/main.ts` · `src/TpdTemplate.Client/src/shared/language/language.ts` · `src/TpdTemplate.Client/src/shared/appearance.ts` · `src/TpdTemplate.Client/src/shared/ui/AppearanceSwitch.vue`
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Settings/GetSiteSettings.feature` · `tests/TpdTemplate.Application.Tests/Steps/Settings/GetSiteSettingsSteps.cs` · `tests/TpdTemplate.Api.Tests/AuthenticationTests.cs` (BR5) · of the web client `src/app/startVisit.test.ts` and `e2e/settings.spec.ts`

## Domain Dependencies
### SiteSettings
- Description: holds the two defaults, "By device" until somebody changes them, and the time zone of the shop.
- Code file: `src/TpdTemplate.Domain/Settings/SiteSettings.cs`

## External Systems (Dev input)
None.

## Inputs (Dev input)
- **Request:** none
- **Choice of the user:** kept in the browser, for the language (`LANG:BR6`) and for light or dark (BR3), and for a signed-in user in their account (`FOLLOW:BR1`)
- **Last defaults:** kept in the browser, apart from the choices (BR2, BR7)

## Output (Dev input)
- **Language:** string - `device`, or the short code of a language
- **Appearance:** `Appearance` - `ByDevice`, `Light` or `Dark`
- **TimeZone:** string - the IANA name of the time zone of the shop

## Validation Rules (Dev input)
None: reading refuses nobody.

## Scenario Matrix (Tester input)

In all scenarios the shop offers English and Vietnamese, with English as its main language, unless a scenario says otherwise.

### Happy Path Scenarios

#### SDF_ANY_SIT_HP_001: Reading the settings
Validates: BR5, SETTINGS:BR2
```gherkin
Given nobody has changed the site settings
And nobody is signed in
When the site settings are read
Then the language is "device" and the appearance is "ByDevice"
And the time zone of the shop is "Asia/Ho_Chi_Minh"
```

#### SDF_ANY_SIT_HP_002: Who has not chosen gets the default
Validates: BR1, BR4
```gherkin
Given the default language is <default language>, and the default for light or dark is <default>
And Lan opens the site for the first time, with a browser that prefers English and a device that asks for <device>
When she opens Home
Then the site is in <language>, and <brightness>

Examples:
  | default language | default   | device  | language   | brightness |
  | By device        | By device | light   | English    | light      |
  | By device        | By device | dark    | English    | dark       |
  | By device        | By device | nothing | English    | light      |
  | Vietnamese       | By device | dark    | Vietnamese | dark       |
  | By device        | Dark      | light   | English    | dark       |
  | Vietnamese       | Light     | dark    | Vietnamese | light      |
```

### Business Rule Scenarios

#### SDF_ANY_SIT_BR_001: A choice comes first
Validates: BR1, BR2
```gherkin
Given Alice chose <choice>
And the default language is Vietnamese, and the default for light or dark is dark
When she loads the site again
Then the site is in <language>, and <brightness>

Examples:
  | choice            | language   | brightness |
  | English           | English    | dark       |
  | light             | Vietnamese | light      |
  | English and light | English    | light      |
```

#### SDF_ANY_SIT_BR_002: A default does not become a choice
Validates: BR2, BR6
```gherkin
Given Lan has not chosen anything, and has seen the site in Vietnamese and dark because of the defaults
And her browser prefers English, and her device asks for light
When an administrator sets both defaults to "By device"
And she loads the site again
Then the site is in English, and light
```

#### SDF_ANY_SIT_BR_003: Light or dark is remembered
Validates: BR3
```gherkin
Given Alice's device asks for light
And she is signed in and has chosen dark
When she signs out
And she loads the page again
Then the site is dark
When Bob, whose account has no settings, signs in with the same browser
Then the site is dark
```

#### SDF_ANY_SIT_BR_004: The sign-in page
Validates: BR5
```gherkin
Given the default language is Vietnamese, and the default for light or dark is dark
And Lan has not chosen anything
When she opens the sign-in page
Then it is in Vietnamese, and dark
```

#### SDF_ANY_SIT_BR_005: A page that is open stays as it is
Validates: BR6
```gherkin
Given Lan has not chosen anything, and reads Home in English
When an administrator sets the default language to Vietnamese
And she goes to "Menu" and to First visit
Then the site is still in English
When she loads the page again
Then the site is in Vietnamese
```

#### SDF_ANY_SIT_BR_006: A language that is gone
Validates: BR8
```gherkin
Given the default language is Vietnamese
And the shop now offers English and French
When Lan, whose browser prefers French, opens the site for the first time
Then the site is in French
```

### Integration Scenarios

#### SDF_ANY_SIT_IN_001: The defaults are late or do not come
Validates: BR7
```gherkin
Given the default language is Vietnamese
And Lan has not chosen anything, and her browser prefers English
And this browser has <before>
When she opens Home, and the defaults <answer>
Then Home appears in <language>, <when>
And it stays in <language>
And there is no message about it

Examples:
  | before                       | answer                | language   | when                  |
  | never been on the site       | come after 0.5 second | Vietnamese | once they are there   |
  | never been on the site       | come after 3 seconds  | English    | after 1 second        |
  | never been on the site       | cannot be loaded      | English    | without waiting longer |
  | got Vietnamese the last time | cannot be loaded      | Vietnamese | without waiting longer |
  | got Vietnamese the last time | come after 3 seconds  | Vietnamese | after 1 second        |
```

#### SDF_ANY_SIT_IN_002: Nobody waits for nothing
Validates: BR7
```gherkin
Given the shop offers <languages>
And Alice, who is not signed in, has chosen <choice>
When she opens Home, and the defaults come after 3 seconds
Then Home appears at once, as she chose

Examples:
  | languages              | choice                       |
  | English and Vietnamese | a language, and light or dark |
  | English only           | light or dark                |
```

#### SDF_ANY_SIT_IN_003: A late answer counts the next time
Validates: BR6, BR7
```gherkin
Given Lan opened Home, and the default language Vietnamese came too late, so she reads it in English
When she loads the page again, and the defaults cannot be loaded
Then the site is in Vietnamese
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR5, for a visitor | The policy sits on the endpoint, so a scenario cannot reach it: a test in `tests/TpdTemplate.Api.Tests` has to prove that a visitor gets an answer, with the three settings and nothing else. |

## Edge Cases
- The time zone of the shop comes with the same answer, but it is no default: it waits for nobody, and nobody's choice takes its place (`SETTINGS:BR9`, `VISIT:BR10`).
- The defaults that a browser got before there was a time zone of the shop still count as the last ones (BR7).
- A browser that refuses to store anything has no last defaults; then "By device" applies when the API does not answer.
- With "By device", the site follows a device that turns dark in the evening, also on a page that is open: that is the device, not a changed default.
- A shop that offers one language is in that language, whatever the default is.
- A person cannot go back from light or dark to the default yet: the switch knows only the two. That comes with the settings of a user.
