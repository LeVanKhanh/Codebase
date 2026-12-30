# Feature: Give the site the identity of the shop

## Spec Links
- **Source Feature:** `feature-languages`
- **Depends on:** [`site-language-specs.md`](../Languages/site-language-specs.md) (what a language offered means, and what happens when a text has no translation)
- **Citation prefix:** `SHOP:` · **Scenario-id prefix:** `SHP_ANY_SIT`
- **Last synced:** 2026-12-30

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-coffee-sign-in-page` | The identity of a coffee shop | The site looks like a coffee shop, and whoever takes it over makes it theirs by changing the details of the shop | Active | 2026-12-26 |
| `feature-coffee-sidebar` | The colours and words of the menu | The coffee sidebar and the pages wear the colours of the shop, and an owner replaces those and the words for the products and the bag in the same place | Active | 2026-12-27 |
| `feature-languages` | The languages of the shop | An owner decides which languages the site offers, and gives the shop's own texts in each of them, in the same place | Active | 2026-12-30 |

## Persona
- **Visitor**, signed in or not: sees whose shop it is on every page.
- **Shop owner**, who takes the site over: replaces the details below with their own. They do this in the source of the site, not on a screen.

**Goal:** Make the site look like one shop, and make that shop easy to replace.

## Business Rules (PO input)
- **BR1:** The identity of the shop is its name, its welcome text, its picture, its colours, its words for the list of products and for the bag, and the languages it offers with the main one among them. The colours are the primary and the secondary colour, the backgrounds of the pages and of the menu, and the colour of each icon in the menu.
- **BR2:** Each of them is set in one place. The welcome text and the two words have a value there for each language the shop offers; the name is the same in every language. Changing it there changes it everywhere it appears, and nothing else has to be changed.
- **BR3:** The colours apply to the whole site, in light and in dark mode. The primary colour, wood in the sample, marks the main action of a page and the current item of the menu; the secondary colour, coffee-garden green, marks links and small accents. The icons of the menu have colours of their own.
- **BR4:** Text in a colour of the shop, or on one, is easy to read in light and in dark mode: its contrast is at least 4.5 to 1. The text of a button that cannot be used is exempt.
- **BR5:** The name of the shop is on the sign-in page, in the header of every other page and in the title of the browser tab.
- **BR6:** Whoever takes the site over may use the sample picture: it is an own picture or in the public domain, and its source and licence are noted next to it.

## Target (Dev input)
- **API:** none. The identity is part of the web client.
- **Handler:** none

## Code Files (Dev input Context)
- **The one place with the details of the shop, its picture:** `src/TpdTemplate.Client/src/shared/shop/`: `shop.ts`, `colors.css`, `picture.webp`, and the guide in `README.md`
- **Menu and names of the pages:** see [`app-navigation-specs.md`](../Navigation/app-navigation-specs.md)
- **Where the two words are used:** `src/TpdTemplate.Client/src/app/AppMenu.vue`, `src/TpdTemplate.Client/src/features/products/ProductsPage.vue`, `src/TpdTemplate.Client/src/features/products/ProductTable.vue`, `src/TpdTemplate.Client/src/features/cart/CartPage.vue`, `src/TpdTemplate.Client/src/app/router.ts`
- **Colours:** `src/TpdTemplate.Client/vite.config.ts`, `src/TpdTemplate.Client/src/app/main.css`
- **Header and tab title:** `src/TpdTemplate.Client/src/app/App.vue`, `src/TpdTemplate.Client/src/app/router.ts`, `src/TpdTemplate.Client/index.html`
- **Tests:** `src/TpdTemplate.Client/src/app/App.test.ts` · `src/TpdTemplate.Client/src/app/languages.test.ts` · `src/TpdTemplate.Client/e2e/sign-in.spec.ts`

## Domain Dependencies
None.

## External Systems (Dev input)
None.

## Inputs (Dev input)
All are required. The values are those of the sample shop.

- **Name:** text - "Coffee Shop"
- **Welcome text:** text per language - "Sign in to see the menu and place your order."; in Vietnamese "Đăng nhập để xem thực đơn và đặt món."
- **Picture:** tall, at least about 1000 × 1300 pixels - coffee beans in a sack, in front of a coffee garden
- **Primary colour, wood:** `#7A4A2B` in light mode, with white text on it; `#D2A679` in dark mode, with dark text on it
- **Secondary colour, coffee-garden green:** `#3F6B3A` in light mode, `#8FBF85` in dark mode
- **Background of the pages:** cream `#F6EEE3` in light mode, dark roast `#1F140D` in dark mode. On the sign-in page with a soft gradient towards pale green
- **Background of the menu:** espresso `#2B1D14` in both modes. The current item is marked with the primary colour of dark mode, `#D2A679`, in both modes
- **Icons of the menu:** "Menu" `#FFC07F`, "My bag" `#E99678`, My orders `#B6CE91`, Home `#8EC7BD`
- **Word for the list of products:** text per language - "Menu"; in Vietnamese "Thực đơn"
- **Word for the bag:** text per language - "My bag"; in Vietnamese "Giỏ hàng"
- **Languages offered:** a list - English and Vietnamese
- **Main language:** one of them - English

## Output (Dev input)
None.

## Validation Rules (Dev input)
None: nobody types these details into the site.

## Scenario Matrix (Tester input)

### Happy Path Scenarios

#### SHP_ANY_SIT_HP_001: The name of the shop is everywhere
Validates: BR1, BR2, BR5
```gherkin
Given the name of the shop is set to "Garden Coffee"
When Alice opens the sign-in page
Then the page and the browser tab show "Garden Coffee"
When she signs in
Then the header and the browser tab show "Garden Coffee"
And "Coffee Shop" is shown nowhere
```

#### SHP_ANY_SIT_HP_002: The welcome text and the picture are the shop's own
Validates: BR1, BR2
```gherkin
Given the welcome text of the shop is set to "Good to see you."
And the picture of the shop is replaced
When Alice opens the sign-in page
Then she sees "Good to see you." and the new picture
```

#### SHP_ANY_SIT_HP_003: The colours reach every page
Validates: BR2, BR3
```gherkin
Given the primary colour of the shop is replaced by blue
When Alice opens the sign-in page, the products and her orders
Then the main action of each page is blue
And the current item of the menu is blue
And wood is used nowhere
```

#### SHP_ANY_SIT_HP_004: The words of the shop
Validates: BR1, BR2
```gherkin
Given the shop calls its list of products "Our books" and the bag "My basket"
And Alice is signed in
When she opens the list of products, adds a product and opens the bag
Then the menu, the titles of both pages and the browser tab show "Our books" and "My basket"
And no text on these pages says "Menu", "bag" or "cart"
```

#### SHP_ANY_SIT_HP_005: The colours of the menu and the pages
Validates: BR1, BR2, BR3
```gherkin
Given the backgrounds of the pages and of the menu, and the colour of the icon of Home, are replaced
When Alice opens Home in <mode> mode
Then the page, the menu and the icon have the new colours

Examples:
  | mode  |
  | light |
  | dark  |
```

#### SHP_ANY_SIT_HP_006: The texts of the shop in each language
Validates: BR1, BR2
```gherkin
Given the name of the shop is "Garden Coffee"
And its welcome text, its word for the list of products and its word for the bag are replaced, in English and in Vietnamese
When Alice opens the sign-in page, the list of products and her bag in <language>
Then she sees the welcome text and the two words that the shop set for <language>
And no other text on these pages uses the two words of the sample shop in <language>
And the name of the shop is "Garden Coffee"

Examples:
  | language   |
  | English    |
  | Vietnamese |
```

#### SHP_ANY_SIT_HP_007: The languages of the shop
Validates: BR1, BR2
```gherkin
Given the owner takes Vietnamese out of the languages offered
When Alice opens Home and the sign-in page
Then neither page offers Vietnamese
```

### Boundary Scenarios

#### SHP_ANY_SIT_EC_001: Text is easy to read in both modes
Validates: BR4
```gherkin
Given the site shows the sample shop in <mode> mode
When Alice opens the sign-in page, Home, the products, her bag and her orders
Then every text in a colour of the shop, or on one, the menu included, has a contrast of at least 4.5 to 1
And only the text of a button that cannot be used may have less

Examples:
  | mode  |
  | light |
  | dark  |
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR6 | Checked in the review: the source and the licence are noted next to the picture. |

## Edge Cases
- Colours that carry a meaning stay as they are: refusals, warnings and the status of an order. BR4 does not cover them.
- Google draws its own button, so the colours of the shop do not reach it.
- When the shop gives no value for one of its languages, the English one is shown (`LANG:BR7`).
- The welcome text is the owner's own sentence. In the sample it says "the menu", so whoever replaces the word for the list of products reads it again.
- BR4 holds for the sample colours. Whoever replaces them checks the contrast again.
