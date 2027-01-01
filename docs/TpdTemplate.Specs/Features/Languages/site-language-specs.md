# Feature: Use the site in one's own language

## Spec Links
- **Source Feature:** `feature-user-settings`
- **Depends on:** [`shop-identity-specs.md`](../Shop/shop-identity-specs.md) (the languages offered, and the texts of the shop in each of them) · [`site-settings-defaults-specs.md`](../Settings/site-settings-defaults-specs.md) (must stay consistent: the default language) · [`my-settings-change-specs.md`](../Settings/my-settings-change-specs.md) and [`my-settings-follow-specs.md`](../Settings/my-settings-follow-specs.md) (must stay consistent: the language of a signed-in user)
- **Citation prefix:** `LANG:` · **Scenario-id prefix:** `LNG_ANY_SIT`
- **Last synced:** 2027-01-01

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-languages` | English and Vietnamese | The site is in English and can be translated into other languages, Vietnamese first, so that guests read it in their own | Active | 2026-12-30 |
| `feature-site-settings` | A default language | Somebody who has not chosen gets the language that the administrator set, before the one of their browser | Active | 2026-12-31 |
| `feature-user-settings` | A language of one's own | The language of a signed-in user follows them to every device | Active | 2027-01-01 |

## Persona
- **Visitor**, signed in or not: reads the site in the language they choose.
- **Shop owner**, who takes the site over: decides which languages the site offers, and adds others. They do this in the source of the site, not on a screen.

**Goal:** Let everybody read the site in a language they know.

The specs quote the English texts of the site. In another language the site says the same.

## Business Rules (PO input)
- **BR1:** The site has English and Vietnamese. The shop sets which languages it offers, at least one, and which of them is its main language. The sample shop offers both, and its main language is English.
- **BR2:** Everything that the site itself writes is in the chosen language: pages, menu, buttons, messages, the status of an order, the title of the browser tab, and the texts that only a screen reader reads. What people entered stays as they wrote it: names of products, categories and persons, and the articles (`ART:BR10`).
- **BR3:** Everybody, signed in or not, can change the language on every page, the sign-in page included. Each language is listed under its own name: "English", "Tiếng Việt".
- **BR4:** A choice applies at once to everything on the screen, messages that are already there included. The user stays on the page, and nothing that they typed or put in the bag is lost. Only a confirmation that disappears by itself may keep the earlier language.
- **BR5:** Without an earlier choice, the site has the default language that an administrator set (`DEFAULTS:BR1`). When that is "By device", as long as nobody changes it, the site has the first of the languages set in the user's browser that the shop offers. A regional form, such as English of the United Kingdom, counts as its language. When the shop offers none of them, the site has the main language of the shop.
- **BR6:** The browser remembers the choice, whoever uses it and also after signing out. For a signed-in user their account remembers it too (`MYSET:BR5`), and the account comes first (`FOLLOW:BR1`). A signed-in user can also choose "By device" (`MYSET:BR2`): the site then has the language that BR5 gives for "By device", whatever the default is. A remembered language that the shop no longer offers counts as no choice.
- **BR7:** A text without a translation is shown in English, never as an empty place or a technical name.
- **BR8:** Dates, numbers and amounts are written the way of the chosen language. Only the writing changes, never the value or the currency.
- **BR9:** A refusal of the API is shown in the chosen language when it has an error code that a page of the site can receive. It says the same as the English text, and names the products that are short and the stock that is left when the English text does. A refusal without such a code is shown in the English of the API. The heading above a refusal is always in the chosen language.
- **BR10:** A limit that a form can check itself is checked before anything is sent, and the message is in the chosen language.
- **BR11:** When something fails and the API gives no reason, because it cannot be reached or has failed itself, the site says so in its own words, in the chosen language. When the API refuses something without saying why, the site says that it was refused, and does not advise to try again later.
- **BR12:** Each page tells the browser and screen readers which language it is in.
- **BR13:** A shop that offers one language has no way to change it on the page: there is nothing to choose.
- **BR14:** In every language the shop offers, no text of the site is cut off or overlaps another on a screen that is 375 pixels wide or more.
- **BR15:** Another language is added by adding its texts and naming it among the languages offered. No page has to be changed.

## Target (Dev input)
- **API:** none of its own. It answers in English, whatever the language of the site is, and with the same error codes. The default language comes from `DEFAULTS:`.
- **Handler:** none. The language is part of the web client.

## Code Files (Dev input Context)
- **Texts per language:** `src/TpdTemplate.Client/src/shared/language/texts/`
- **The choice of the user:** `src/TpdTemplate.Client/src/shared/language/language.ts`
- **Messages already on a form:** `src/TpdTemplate.Client/src/shared/language/useFormLanguage.ts`
- **Languages offered and the texts of the shop:** `src/TpdTemplate.Client/src/shared/shop/`
- **Dates, numbers and amounts:** `src/TpdTemplate.Client/src/shared/format.ts`
- **Refusals:** `src/TpdTemplate.Client/src/shared/api/apiError.ts` · `src/TpdTemplate.Client/src/shared/ui/ErrorAlert.vue`
- **Where to change the language:** `src/TpdTemplate.Client/src/shared/ui/LanguageSwitch.vue` · `src/TpdTemplate.Client/src/app/AppSwitches.vue` · `src/TpdTemplate.Client/src/features/auth/SignInPage.vue`
- **Title of the tab, language of the page:** `src/TpdTemplate.Client/src/app/router.ts` · `src/TpdTemplate.Client/src/app/App.vue` · `src/TpdTemplate.Client/index.html`
- **Every page and component with a text:** `src/TpdTemplate.Client/src/app/`, `src/TpdTemplate.Client/src/features/`
- **Tests:** `src/TpdTemplate.Client/src/app/site-tests/languages.test.ts` · `src/TpdTemplate.Client/src/app/startVisit.test.ts` · `src/TpdTemplate.Client/src/shared/ui/ErrorAlert.test.ts` · `src/TpdTemplate.Client/src/features/auth/GoogleSignInButton.test.ts` · `src/TpdTemplate.Client/e2e/languages.spec.ts`

## Domain Dependencies
None.

## External Systems (Dev input)
### Google
- Description: draws its own sign-in button (`SIGNIN:BR1`). The site asks for the chosen language where Google allows it; what the button says is up to Google.
- Code file: `src/TpdTemplate.Client/src/features/auth/GoogleSignInButton.vue`

## Inputs (Dev input)
- **Languages offered:** a list, set by the shop, at least one - English and Vietnamese in the sample
- **Main language:** one of them - English in the sample
- **Choice of the user:** kept in the browser, and for a signed-in user in their account; nothing is kept until they choose
- **Languages of the browser:** a list in the order the user prefers
- **Default language:** set by an administrator, "By device" at first (`SETTINGS:BR2`)

## Output (Dev input)
**Error codes that a page can receive today** (BR9). Their English texts are in the specs named here. A page that can receive another code adds it to this list, with its translations.

| Action of the user | Codes |
|---|---|
| Register as a customer | `CUSTOMER_EMAIL_MISSING`, `CUSTOMER_ALREADY_REGISTERED`, `CONCURRENCY_CONFLICT` (`CUST:`) |
| Place an order | `CUSTOMER_NOT_REGISTERED`, `PRODUCT_NOT_FOUND`, `ORDER_STOCK_INSUFFICIENT`, `PRODUCT_STOCK_INSUFFICIENT`, `ORDER_CURRENCY_NOT_SUPPORTED`, `EXTERNAL_SERVICE_FAILED`, `CONCURRENCY_CONFLICT` (`PLACE:`) |
| Read an order | `ORDER_NOT_FOUND` (`QUERY:`) |
| Cancel an order | `ORDER_NOT_FOUND`, `ORDER_NOT_ELIGIBLE`, `CONCURRENCY_CONFLICT` (`STATUS:`) |
| Adjust the stock | `PRODUCT_NOT_FOUND`, `PRODUCT_ADJUSTMENT_EXCEEDS_STOCK`, `PRODUCT_STOCK_TOO_HIGH`, `CONCURRENCY_CONFLICT` (`STOCK:`) |
| Change the site settings | `CONCURRENCY_CONFLICT` (`SETTINGS:`) |
| Change one's own settings | `CONCURRENCY_CONFLICT` (`MYSET:`) |

`PRODUCT_STOCK_INSUFFICIENT` comes only when the stock changes while the order is being placed (Edge Cases of `PLACE:`), and without the numbers behind it. So its translation names neither the
product nor the stock: it says that the stock has just changed, and to place the order again, which succeeds.

## Validation Rules (Dev input)
None: the site refuses no language. A language that is not offered cannot be chosen, and a remembered one falls back (BR6).

## Scenario Matrix (Tester input)

In all scenarios the shop offers English and Vietnamese, with English as its main language, and the default language is "By device", unless a scenario says otherwise.
What another default does is in the scenarios of `DEFAULTS:`.

### Happy Path Scenarios

#### LNG_ANY_SIT_HP_001: Changing the language
Validates: BR1, BR3, BR4
```gherkin
Given Alice reads Home in English
When she opens the list of languages
Then it has "English" and "Tiếng Việt"
When she chooses "Tiếng Việt"
Then she is still on Home
And the menu, the title of the page and the title of the browser tab are in Vietnamese
```

#### LNG_ANY_SIT_HP_002: The whole site is translated
Validates: BR2
```gherkin
Given Alice is signed in and has chosen Vietnamese
And there is a product "Cappuccino" in the category "Coffee"
And she has a pending order
When she opens <page>
Then every text that the site writes there is in Vietnamese, for a screen reader too
And "Cappuccino" and "Coffee" are shown unchanged where they appear

Examples:
  | page                       |
  | Home                       |
  | the list of products       |
  | her bag, empty             |
  | her bag, with a cappuccino |
  | her orders                 |
  | her pending order          |
  | an address that is unknown |
```

#### LNG_ANY_SIT_HP_003: The first visit
Validates: BR5
```gherkin
Given Lan opens the site for the first time
And her browser prefers <languages>, in this order
When she opens Home
Then the site is in <language>

Examples:
  | languages                                 | language   |
  | Vietnamese                                | Vietnamese |
  | English of the United Kingdom, Vietnamese | English    |
  | French, Vietnamese, English               | Vietnamese |
  | French, German                            | English    |
```

#### LNG_ANY_SIT_HP_004: Dates, numbers and amounts
Validates: BR8
```gherkin
Given an order of 1234.50 euros was placed on 30 December 2026
And a product has 1200 units in stock
When Alice reads them in <language>
Then the amount is written "<amount>"
And the stock is written "<stock>"
And the date is written the way of <language>

Examples:
  | language   | amount     | stock |
  | English    | €1,234.50  | 1,200 |
  | Vietnamese | 1.234,50 € | 1.200 |
```

### Business Rule Scenarios

#### LNG_ANY_SIT_BR_001: On every page, for everybody
Validates: BR3
```gherkin
Given Alice is <state>
When she opens <page>
Then she can change the language there

Examples:
  | state         | page                       |
  | not signed in | Home                       |
  | not signed in | the sign-in page           |
  | not signed in | an address that is unknown |
  | signed in     | her orders                 |
```

#### LNG_ANY_SIT_BR_002: Nothing is lost
Validates: BR4
```gherkin
Given Alice is signed in, but not registered as a customer
And she has 2 cappuccinos in her bag
And she typed "Alice Martin" as her full name there, without sending it
When she chooses "Tiếng Việt"
Then she is still on her bag, with 2 cappuccinos
And the field still has "Alice Martin"
```

#### LNG_ANY_SIT_BR_003: A message that is already there
Validates: BR4, BR10
```gherkin
Given Alice reads the site in English
And the form to register says "Enter your full name."
When she chooses "Tiếng Việt"
Then the message on the field is in Vietnamese
```

#### LNG_ANY_SIT_BR_004: The choice is remembered
Validates: BR6
```gherkin
Given Alice's browser prefers English
And she is signed in and has chosen Vietnamese
When she signs out
And she loads the page again
Then the site is in Vietnamese
When Bob, whose account has no settings, signs in with the same browser
Then the site is in Vietnamese
```

#### LNG_ANY_SIT_BR_005: A remembered language that is gone
Validates: BR6
```gherkin
Given Alice chose Vietnamese, and her browser prefers French
And the shop now offers English only
When she opens Home
Then the site is in English
```

#### LNG_ANY_SIT_BR_006: A text without a translation
Validates: BR7
```gherkin
Given the text of the button "Browse products" has no Vietnamese translation
And Alice is signed in, has an empty bag and has chosen Vietnamese
When she opens her bag
Then the button says "Browse products"
```

#### LNG_ANY_SIT_BR_007: The currency stays
Validates: BR8
```gherkin
Given a cappuccino costs 3.50 euros
When Alice changes the language from English to Vietnamese
Then the price is still 3.50 euros, written "3,50 €"
```

#### LNG_ANY_SIT_BR_008: The language of the page
Validates: BR12
```gherkin
Given Alice reads the site in English
Then the page says that it is in English
When she chooses "Tiếng Việt"
Then the page says that it is in Vietnamese
```

#### LNG_ANY_SIT_BR_009: A shop with one language
Validates: BR1, BR5, BR13
```gherkin
Given the shop offers <language> only
And Alice's browser prefers French
When she opens <page>
Then the site is in <language>
And there is nothing to change the language with

Examples:
  | language   | page             |
  | English    | Home             |
  | Vietnamese | Home             |
  | Vietnamese | the sign-in page |
```

#### LNG_ANY_SIT_BR_010: Another language
Validates: BR15
```gherkin
Given the texts of a third language are added, and it is named among the languages offered
And no page was changed
When Alice opens the list of languages
Then she can choose it
And the site is in that language
```

#### LNG_ANY_SIT_BR_011: Another main language
Validates: BR1, BR5
```gherkin
Given the main language of the shop is Vietnamese, and it also offers English
And Alice's browser prefers French
When she opens the site for the first time
Then the site is in Vietnamese
```

### Field Validation Scenarios

#### LNG_ANY_SIT_FV_001: A form says it in the language of the user
Validates: BR10
```gherkin
Given Test User is signed in as an administrator and has chosen Vietnamese
When they adjust the stock of the cappuccino by 0
Then the message on the field is in Vietnamese
And nothing was sent
```

### Integration Scenarios

#### LNG_ANY_SIT_IN_001: A refusal with a code
Validates: BR9
```gherkin
Given Alice is a customer and has chosen Vietnamese
And her bag has 4 units of "CAPPU", of which 3 are left
When she places the order
Then the order is refused with a message in Vietnamese
And the message names "CAPPU"
```

#### LNG_ANY_SIT_IN_002: Every code of a page has its text
Validates: BR9
```gherkin
Given Alice has chosen Vietnamese
When an action of a page is refused with <code>, for every code listed under Output
Then the message is in Vietnamese
```

#### LNG_ANY_SIT_IN_003: A refusal without a known code
Validates: BR9
```gherkin
Given Alice has chosen Vietnamese
When the API refuses an action with "FullName must be at most 128 characters long." and no code
Then she sees "FullName must be at most 128 characters long."
And the heading above it is in Vietnamese
```

#### LNG_ANY_SIT_IN_004: The API gives no reason
Validates: BR11
```gherkin
Given Alice is signed in and has chosen Vietnamese
And the API <failure>
When she opens her orders
Then she sees in Vietnamese that it did not work
And she can try again

Examples:
  | failure             |
  | cannot be reached   |
  | fails with a 500    |
```

#### LNG_ANY_SIT_IN_005: A refusal without a reason
Validates: BR11
```gherkin
Given Test User adjusts the stock of the cappuccino in <language>
And they have just lost the role of administrator
When the API refuses it with a 403 and nothing else
Then they see in <language> that they are not allowed to do this
And they are not advised to try again later

Examples:
  | language   |
  | English    |
  | Vietnamese |
```

### Boundary Scenarios

#### LNG_ANY_SIT_EC_001: Longer texts on a small phone
Validates: BR14
```gherkin
Given Alice's screen is 375 × 667 pixels
And the site is in <language>
When she opens <page>
Then no text of the site is cut off or overlaps another

Examples:
  | language   | page                                |
  | English    | each page of LNG_ANY_SIT_HP_002     |
  | Vietnamese | each page of LNG_ANY_SIT_HP_002     |
  | Vietnamese | the sign-in page                    |
  | Vietnamese | the menu, opened                    |
  | Vietnamese | the dialog to adjust the stock      |
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR2 | That the Vietnamese texts are correct and sound natural: a person who speaks the language reads them. |

## Edge Cases
- The confirmation e-mail (`PLACE:BR8`) and the exported file (`QUERY:BR8`) stay English, also for a user whose account has another language.
- The form for signing in during development (`SIGNIN:BR5`) stays English: only developers see it.
- The address of a page does not say the language. Whoever opens a link reads the page in their own.
- A browser that refuses to store anything forgets the choice when the page is loaded again; then BR5 applies.
- A second tab that is already open shows the new language at the latest when it is loaded again.
- The language does not decide the time zone: the time an order was placed is shown as `FOLLOW:BR6` says.
- The regions and cities in the list of time zones, and of the time zone on First visit, have their English names in every language (Edge Cases of `MYSET:` and `VISIT:`).
