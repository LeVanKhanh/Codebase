# Feature: Sign in

## Spec Links
- **Source Feature:** `feature-languages`
- **Depends on:** [`shop-identity-specs.md`](../Shop/shop-identity-specs.md) (name, welcome text, picture and colours) · [`app-navigation-specs.md`](../Navigation/app-navigation-specs.md) (Home, the start page, and the way to sign in from the menu) · [`site-language-specs.md`](../Languages/site-language-specs.md) (changing the language) · the identity in the access token
- **Citation prefix:** `SIGNIN:` · **Scenario-id prefix:** `SIN_ANY_USR`
- **Last synced:** 2026-12-30
- **Provenance:** BR3, BR4 and the validation rules are `[inferred-from-code]`: the site did this before the page was redesigned.

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-coffee-sign-in-page` | A coffee-shop sign-in page | The first page a visitor sees looks like a coffee shop; signing in works as before | Active | 2026-12-26 |
| `feature-coffee-sidebar` | The site starts on Home | Whoever signs in without a page in mind gets Home, the start page, instead of the products | Active | 2026-12-27 |
| `feature-languages` | The language on the sign-in page | A visitor can change the language before signing in | Active | 2026-12-30 |

## Persona
- **Visitor**, not signed in: signs in with their Google account, and becomes a signed-in user.
- **Developer**: signs in as anybody, on their own machine only.

**Goal:** Welcome the visitor to the shop and let them in with one click.

The texts quoted here are the English ones (`LANG:BR2`).

## Business Rules (PO input)
- **BR1:** A visitor signs in with their Google account. The shop has no accounts or passwords of its own.
- **BR2:** A visitor who opens a page that needs a sign-in gets the sign-in page first. After signing in they are on the page they wanted, or on Home if they wanted none.
- **BR3:** After signing in, the visitor is always still on this site, whatever the link they followed says. `[inferred-from-code]`
- **BR4:** A sign-in is valid in one browser tab, until the token from Google expires. Then the user signs in again, as soon as they want a page that needs it. `[inferred-from-code]`
- **BR5:** The development form, which signs in anybody without proof, is never part of a production site.
- **BR6:** Somebody who is already signed in does not see the sign-in page: they go straight to the page they wanted, or to Home.
- **BR7:** On a wide screen the page is one large rounded card in two halves: on the left the name of the shop, the title "Sign in", the welcome text and the sign-in button; on the right the picture of the shop. The page has no app menu. The switch for the language, when the shop offers more than one, and the switch between light and dark are together in a corner. "Wide" is 1024 pixels or more.
- **BR8:** On a narrower screen the picture is a banner above the rest, and the Google button is visible without scrolling. The smallest screen this holds for is 375 × 667 pixels.
- **BR9:** Everything on the page can be reached and used with the keyboard.

## Target (Dev input)
- **API:** none of its own. The token from Google goes with every later request, and the API checks it there. In development only: `POST /dev/token` → 200, `[AllowAnonymous]`
- **Handler:** none. The page is `/sign-in` of the web client, open to everybody.

## Code Files (Dev input Context)
- **Page:** `src/TpdTemplate.Client/src/features/auth/SignInPage.vue` · `src/TpdTemplate.Client/src/features/auth/GoogleSignInButton.vue` · `src/TpdTemplate.Client/src/features/auth/DevelopmentSignInForm.vue`
- **Session:** `src/TpdTemplate.Client/src/features/auth/session.ts`
- **Access to pages:** `src/TpdTemplate.Client/src/app/router.ts` · `src/TpdTemplate.Client/src/app/expiredSignIn.ts` · `src/TpdTemplate.Client/src/features/auth/wantedPage.ts`
- **App menu:** `src/TpdTemplate.Client/src/app/AppMenu.vue`
- **Tests:** `src/TpdTemplate.Client/src/app/App.test.ts` · `src/TpdTemplate.Client/src/features/auth/SignInPage.test.ts` · `src/TpdTemplate.Client/src/features/auth/wantedPage.test.ts` · `src/TpdTemplate.Client/e2e/sign-in.spec.ts` · `src/TpdTemplate.Client/src/features/auth/GoogleSignInButton.test.ts` · `src/TpdTemplate.Client/src/features/auth/session.test.ts` · `src/TpdTemplate.Client/src/app/router.test.ts` · `src/TpdTemplate.Client/e2e/order.spec.ts`

## Domain Dependencies
None: signing in stores nothing. Becoming a customer is a step of its own, `CUST:BR1`.

## External Systems (Dev input)
### Google
- Description: proves who the visitor is and gives a token. It draws its own button. When it cannot be loaded: VR1.
- Code file: `src/TpdTemplate.Client/src/features/auth/GoogleSignInButton.vue`

## Inputs (Dev input)

### Development form
- **E-mail:** text, required - The person to sign in as
- **Name:** text, required
- **Administrator:** yes or no, no unless chosen

## Output (Dev input)
None: the visitor is signed in, and on the page BR2 names.

## Validation Rules (Dev input)
All are messages of the page itself.

- **VR1:** Google's button can be loaded. Otherwise, in its place: "Google sign-in could not be loaded. Check your connection or your ad blocker."
- **VR2:** The production site is connected to Google. Otherwise, in place of the button: "No sign-in provider is configured yet."
- **VR3:** Development form: the e-mail address is valid. Message: "Enter a valid e-mail address."
- **VR4:** Development form: the name is provided. Message: "Enter a name."

## Scenario Matrix (Tester input)

### Happy Path Scenarios

#### SIN_ANY_USR_HP_001: Back to the page the visitor wanted
Validates: BR1, BR2
```gherkin
Given Alice is not signed in
When she opens her orders
Then she sees the sign-in page
When she signs in with Google
Then she sees her orders
```

#### SIN_ANY_USR_HP_002: Home, when no page was wanted
Validates: BR2
```gherkin
Given Alice is not signed in
When she opens the sign-in page
And she signs in with Google
Then she sees Home
```

#### SIN_ANY_USR_HP_003: The page on a computer
Validates: BR7
```gherkin
Given Alice is not signed in
And her screen is <width> × 800 pixels
When she opens the sign-in page
Then the picture is <place>
And she sees the name of the shop, the title "Sign in", the welcome text and the sign-in button
And she can change the language, and switch between light and dark
And there is no app menu

Examples:
  | width | place              |
  | 1440  | in the right half  |
  | 1024  | in the right half  |
  | 1023  | above the rest     |
```

#### SIN_ANY_USR_HP_004: The page on a small phone
Validates: BR8
```gherkin
Given Alice is not signed in
And her screen is 375 × 667 pixels
And the site is in <language>
When she opens the sign-in page
Then the picture is above the rest
And the Google button is visible without scrolling
And nothing has to be scrolled sideways

Examples:
  | language   |
  | English    |
  | Vietnamese |
```

### Business Rule Scenarios

#### SIN_ANY_USR_BR_001: A link cannot lead to another site
Validates: BR3
```gherkin
Given Alice opened a sign-in link that names "https://example.org" as the page to return to
When she signs in with Google
Then she is still on the site of the shop
```

#### SIN_ANY_USR_BR_002: An expired sign-in
Validates: BR4
```gherkin
Given Alice signed in, and her token has expired
When she opens her orders
Then she sees the sign-in page
```

#### SIN_ANY_USR_BR_003: Somebody who is already signed in
Validates: BR6
```gherkin
Given Alice is signed in
When she opens the sign-in page
Then she sees Home
```

#### SIN_ANY_USR_BR_004: Already signed in, with a wanted page
Validates: BR6
```gherkin
Given Alice is signed in
When she opens a sign-in link that names her orders as the page to return to
Then she sees her orders
```

### Permission Scenarios

#### SIN_ANY_USR_PM_001: No development form in production
Validates: BR5
```gherkin
Given the site was built for production
When Alice opens the sign-in page
Then there is no form to sign in as somebody else
```

#### SIN_ANY_USR_PM_002: The development form on a developer's machine
Validates: BR5
```gherkin
Given the site runs in development
When a developer signs in as "Test User" with "user@example.com"
Then they are signed in as "Test User"
```

### Field Validation Scenarios

#### SIN_ANY_USR_FV_001: The development form is incomplete
Validates: VR3, VR4
```gherkin
Given the site runs in development
When a developer signs in with <field> "<value>"
Then the form says "<message>" on that field
And nobody is signed in

Examples:
  | field  | value  | message                        |
  | e-mail | a user | Enter a valid e-mail address.  |
  | name   |        | Enter a name.                  |
```

### Integration Scenarios

#### SIN_ANY_USR_IN_001: Google cannot be loaded
Validates: VR1
```gherkin
Given Alice's browser blocks Google's button
When she opens the sign-in page
Then she sees "Google sign-in could not be loaded. Check your connection or your ad blocker."
```

#### SIN_ANY_USR_IN_002: The site is not connected to Google
Validates: VR2
```gherkin
Given the site was built for production without a Google client id
When Alice opens the sign-in page
Then she sees "No sign-in provider is configured yet."
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR4 | That a second tab asks for a sign-in again: no scenario opens two tabs. |
| BR9 | Checked by hand: a test cannot press a key inside the button that Google draws. |

## Edge Cases
- When Google accepts the visitor but the API refuses the token (Google is not enabled there, or for another client id), the visitor stays a visitor and
  is not told why: on Home when no page was wanted, or back on the sign-in page (`NAV:BR17`).
- A picture that does not load leaves a coloured area. No text is on the picture, so nothing is lost.
- On a phone the development form may need scrolling: it is longer than the button.
- Signing out is part of the menu: `NAV:BR5` and `NAV:BR17`.
