# Feature: Have one's own settings on every device

## Spec Links
- **Source Feature:** `feature-user-settings`
- **Depends on:** [`my-settings-change-specs.md`](my-settings-change-specs.md) (must stay consistent: which settings there are) · [`site-settings-defaults-specs.md`](site-settings-defaults-specs.md) (must stay consistent: what counts without a choice, and the wait before the first page) · [`site-language-specs.md`](../Languages/site-language-specs.md) (must stay consistent: the language that the browser remembers) · [`sign-in-specs.md`](../Auth/sign-in-specs.md) (when somebody is signed in) · [`order-queries-specs.md`](../Orders/order-queries-specs.md) (the time an order was placed)
- **Citation prefix:** `FOLLOW:` · **Scenario-id prefix:** `MSF_ANY_SET`
- **Last synced:** 2027-01-01

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-user-settings` | The same site on every device | Whoever signs in gets their own language, light or dark, and time zone, whatever device they use | Active | 2027-01-01 |

## Persona
- **Signed-in user**: uses the site on more than one device, or on one that others use too.

**Goal:** Let nobody set up the site again on each device.

## Business Rules (PO input)
- **BR1:** What the account of a signed-in user has comes first, before what the browser remembers (`LANG:BR6`, `DEFAULTS:BR3`), also when somebody chose it there a moment ago. Each setting is decided separately. "Default of the site" in the account means what an administrator set (`DEFAULTS:BR1`), and "By device" what `DEFAULTS:BR4` says.
- **BR2:** A setting that the account does not have leaves the site as this browser has it. What the browser remembers never gets into the account by itself: on a shared computer it can be the choice of somebody else.
- **BR3:** The site asks for the settings of the account when the user signs in, before the page they wanted appears, and each time a signed-in user loads the site, before the first page appears. Together with the wait for the defaults (`DEFAULTS:BR7`) this takes at most 1 second. When the settings are not there by then, or cannot be loaded, the site goes on with what this browser remembers and gives no message. An answer that comes later does not change the language or the brightness on the screen; it counts from the next time the site is loaded. So the site never changes them on that screen in the middle of a visit by itself. Another tab that is open in the same browser does take on the new brightness, as after every choice.
- **BR4:** The browser remembers a language, light or dark, and "By device" from the account as if they had been chosen in it. "Default of the site" takes away what it remembered. So after signing out the site stays as it is on the screen.
- **BR5:** A change that was saved on one device counts on another from the next time the user loads the site or signs in there. It does not change a page that is already open.
- **BR6:** "My orders" and the page of one order show when an order was placed in the time zone of the user. Without one in their account, or with "By device", it is the time zone of the device. When the settings come late, these times follow as soon as they are there. Nothing else goes by this time zone: the opening hours go by the shop (`VISIT:BR10`), and the days of prices and of the export are UTC days (`PRICE:BR2`, `QUERY:BR7`). The browser does not remember it: after signing out it is the time zone of the device again.
- **BR7:** A language in the account that the shop does not offer counts as one that the account does not have. A time zone that the browser does not know counts as "By device".
- **BR8:** Visitors, and users whose account has no settings, see the site as before: what they chose in this browser, then the default of the site, then the device (`DEFAULTS:BR1`).

## Target (Dev input)
- **API:** `GET /api/v1/users/me/settings` → 200. Policy: any authenticated user (fallback policy).
- **Handler:** `GetMySettings.Handler`

## Code Files (Dev input Context)
- **Handler:** `src/TpdTemplate.Application/Features/Settings/Queries/GetMySettings.cs`
- **Controller:** `src/TpdTemplate.Api/Controllers/UsersController.cs`
- **Web client:** `src/TpdTemplate.Client/src/features/settings/mySettings.ts` · `src/TpdTemplate.Client/src/app/startVisit.ts` · `src/TpdTemplate.Client/src/app/userChange.ts` · `src/TpdTemplate.Client/src/features/auth/SignInPage.vue` · `src/TpdTemplate.Client/src/shared/language/language.ts` · `src/TpdTemplate.Client/src/shared/appearance.ts` · `src/TpdTemplate.Client/src/shared/timeZone.ts` and `src/TpdTemplate.Client/src/shared/format.ts` (BR6)
- **Tests:** `tests/TpdTemplate.Application.Tests/Features/Settings/GetMySettings.feature` · `tests/TpdTemplate.Application.Tests/Steps/Settings/GetMySettingsSteps.cs` · `tests/TpdTemplate.Api.Tests/AuthenticationTests.cs` · of the web client `src/app/startVisit.test.ts`, `src/app/site-tests/my-settings.test.ts` and `e2e/my-settings.spec.ts`

## Domain Dependencies
### UserSettings
- Description: the settings of one identity. Who has never changed any has none.
- Code file: `src/TpdTemplate.Domain/Settings/UserSettings.cs`

## External Systems (Dev input)
None.

## Inputs (Dev input)
- **Request:** none. Whose settings they are comes from the sign-in (`MYSET:BR1`).
- **What the browser remembers:** a language, and light or dark, each of which can also be "By device" (`LANG:BR6`, `DEFAULTS:BR3`)

## Output (Dev input)
Each is empty when the account does not have it. That is not the same as "Default of the site" (BR2, BR4).
- **Language:** string, optional - `site`, `device`, or the short code of a language
- **Appearance:** `UserAppearance`, optional - `BySite`, `ByDevice`, `Light` or `Dark`
- **TimeZone:** string, optional - `device`, or the IANA name of a time zone

## Validation Rules (Dev input)
None of its own. A request without a valid sign-in is refused with 401 before it gets here.

## Scenario Matrix (Tester input)

In all scenarios the shop offers English and Vietnamese, the defaults of the site are "By device", and the browser prefers English on a device that asks for light, unless a scenario says otherwise.

### Happy Path Scenarios

#### MSF_ANY_SET_HP_001: Reading one's own settings
Validates: BR2, MYSET:BR1
```gherkin
Given Bob is signed in
And his own setting "Language" has been changed to "vi"
When <Who> reads their own settings
Then the own setting "Language" is "<Language>"
And the own settings "Appearance" and "TimeZone" are not set
Examples:
  | Who                     | Language |
  | Bob                     | vi       |
  | Root, an administrator  | not set  |
```

#### MSF_ANY_SET_HP_002: On another device
Validates: BR1, BR3
```gherkin
Given Alice saved "Tiếng Việt" and "Dark" in My settings on her computer
And her phone has never been on the site
When she signs in on her phone, on the way to "My bag"
Then her bag appears in Vietnamese, and dark
When she loads the page again
Then it appears in Vietnamese, and dark, from the start
```

#### MSF_ANY_SET_HP_003: The time of an order
Validates: BR6
```gherkin
Given Alice placed an order on 31 December 2026 at 18:30 UTC
And the time zone of her device is that of London, and her account has <time zone>
When she opens <page>
Then the order was placed on <day> at <time>

Examples:
  | time zone           | page          | day             | time  |
  | nothing             | My orders     | 31 December 2026 | 18:30 |
  | "By device"         | My orders     | 31 December 2026 | 18:30 |
  | Asia / Ho Chi Minh  | My orders     | 1 January 2027   | 01:30 |
  | Asia / Ho Chi Minh  | the order     | 1 January 2027   | 01:30 |
  | America / New York  | the order     | 31 December 2026 | 13:30 |
```

### Business Rule Scenarios

#### MSF_ANY_SET_BR_001: The account before the browser
Validates: BR1, BR2, BR4
```gherkin
Given this browser remembers <browser>, and the default of the site for light or dark is dark
And the account of Alice has <account> for light or dark
When she signs in
Then the site is <signed in>
When she signs out, and loads the page again
Then the site is <signed in>

Examples:
  | browser  | account               | signed in |
  | Dark     | Light                 | light     |
  | Light    | Dark                  | dark      |
  | Light    | "Default of the site" | dark      |
  | Dark     | "By device"           | light     |
  | nothing  | "By device"           | light     |
  | Light    | nothing               | light     |
  | nothing  | nothing               | dark      |
```

#### MSF_ANY_SET_BR_002: Each setting for itself
Validates: BR1, BR2
```gherkin
Given this browser remembers Vietnamese and dark
And the account of Alice has "English" and nothing else
When she signs in
Then the site is in English, and dark
```

#### MSF_ANY_SET_BR_003: A shared computer
Validates: BR2, BR4
```gherkin
Given the account of Alice has "Tiếng Việt", and that of Bob has no settings
When Alice signs in and signs out again
And Bob signs in with the same browser
Then the site is in Vietnamese
And the account of Bob still has no settings
```

#### MSF_ANY_SET_BR_004: Chosen on the sign-in page
Validates: BR1
```gherkin
Given the account of Alice has "English"
And she chooses "Tiếng Việt" on the sign-in page
When she signs in
Then the site is in English
```

#### MSF_ANY_SET_BR_005: A page that is open stays as it is
Validates: BR5
```gherkin
Given Alice reads Home in English on her computer, signed in
When she saves "Tiếng Việt" on her phone
And she goes to "Menu" on the computer
Then the site is still in English there
When she loads the page again
Then the site is in Vietnamese
```

#### MSF_ANY_SET_BR_006: What goes by another clock
Validates: BR6
```gherkin
Given the account of Alice has the time zone America / New York
When she opens First visit
Then the opening hours, and whether the shop is open now, are those of the shop
```

#### MSF_ANY_SET_BR_007: The time zone goes with the user
Validates: BR6
```gherkin
Given the account of Alice has the time zone Asia / Tokyo, and that of Bob has no settings
And the time zone of the device is that of London
When Alice signs in and signs out again
And Bob signs in with the same browser, and opens his orders
Then their times are those of London
```

#### MSF_ANY_SET_BR_008: A value that is gone
Validates: BR7
```gherkin
Given the account of Alice has the language "<language>" and the time zone "<time zone>"
And this browser remembers Vietnamese, and its device has the time zone of London
When she signs in, and opens her orders
Then the site is in Vietnamese, and the times are those of London

Examples:
  | language | time zone  |
  | fr       | Mars/Base  |
```

#### MSF_ANY_SET_BR_009: Without settings
Validates: BR8
```gherkin
Given the default language of the site is Vietnamese, and this browser remembers <browser>
When <who> opens Home
Then the site is in <language>

Examples:
  | who                                          | browser | language   |
  | a visitor                                    | nothing | Vietnamese |
  | a visitor                                    | English | English    |
  | a signed-in user whose account has no settings | nothing | Vietnamese |
  | a signed-in user whose account has no settings | English | English    |
```

### Integration Scenarios

#### MSF_ANY_SET_IN_001: The settings are late or do not come
Validates: BR3, DEFAULTS:BR7
```gherkin
Given Alice is signed in, and her account has "Tiếng Việt"
And this browser remembers English
When she loads Home, and her settings <answer>
Then Home appears in <language>, <when>
And it stays in <language>
And there is no message about it

Examples:
  | answer                | language   | when                   |
  | come after 0.5 second | Vietnamese | once they are there    |
  | come after 3 seconds  | English    | after 1 second         |
  | cannot be loaded      | English    | without waiting longer |
```

#### MSF_ANY_SET_IN_002: A late answer counts the next time
Validates: BR3
```gherkin
Given Alice signed in, and "Tiếng Việt" from her account came too late, so she reads the site in English
When she loads the page again, and her settings cannot be loaded
Then the site is in Vietnamese
```

#### MSF_ANY_SET_IN_003: A late answer comes too late for more
Validates: BR3, MYSET:BR5
```gherkin
Given Alice is signed in, and her settings, with "Light", are still on their way after 1 second
When she <does>, and then her settings arrive
Then <result>

Examples:
  | does                                     | result                                                          |
  | switches to dark at the top of the page  | the site is dark, and is dark the next time she loads it        |
  | signs out                                | the site, and what this browser remembers, stay as they are     |
```

#### MSF_ANY_SET_IN_004: Signing in does not wait for long
Validates: BR3
```gherkin
Given Alice's settings come after 3 seconds
When she signs in, on the way to "My bag"
Then she sees her bag after 1 second
```

#### MSF_ANY_SET_IN_005: The time zone comes late
Validates: BR6
```gherkin
Given the time zone of Alice's device is that of London, and her account has Asia / Ho Chi Minh
And her settings come after 3 seconds
When she loads My orders
Then the times of her orders are those of London at first
And they are those of Ho Chi Minh once her settings are there
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| `MYSET:BR1`, for a visitor | The policy sits on the endpoint, so a scenario cannot reach it: a test in `tests/TpdTemplate.Api.Tests` has to prove 401 without a sign-in. |

## Edge Cases
- A browser that refuses to store anything has nothing from the account after signing out; then `DEFAULTS:BR1` applies.
- When the settings came too late, "My settings" shows what the account has, which is not yet what is on the screen. Loading the site again settles it, also after signing out.
- A new tab starts as a visitor (`SIGNIN:BR4`). It shows what the browser remembers, which is what the account brought.
- Another tab that is open in the same browser shows a new brightness at once, and a new language when it is loaded again, as after every choice. This also holds for an answer that came late (BR3), and when somebody else is signed in in that tab: what a browser remembers belongs to the browser.
- The same person who signs in with two Google accounts has two sets of settings (`CUST:BR3`).
- A choice of a switch that could not be saved is replaced by the one of the account the next time the site is loaded, when the account has one. The message of `MYSET:BR5` said so.
- The time of an order follows summer time of the chosen zone on the day it was placed.
