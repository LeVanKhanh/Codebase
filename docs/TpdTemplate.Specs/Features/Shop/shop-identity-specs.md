# Feature: Give the site the identity of the shop

## Spec Links
- **Source Feature:** `feature-coffee-sign-in-page`
- **Depends on:** —
- **Citation prefix:** `SHOP:` · **Scenario-id prefix:** `SHP_ANY_SIT`
- **Last synced:** 2026-12-26

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-coffee-sign-in-page` | The identity of a coffee shop | The site looks like a coffee shop, and whoever takes it over makes it theirs by changing the details of the shop | Active | 2026-12-26 |

## Persona
- **Visitor**, signed in or not: sees whose shop it is on every page.
- **Shop owner**, who takes the site over: replaces the details below with their own. They do this in the source of the site, not on a screen.

**Goal:** Make the site look like one shop, and make that shop easy to replace.

## Business Rules (PO input)
- **BR1:** The identity of the shop is its name, its welcome text, its picture and its two colours.
- **BR2:** Each of them is set in one place. Changing it there changes it everywhere it appears, and nothing else has to be changed.
- **BR3:** The colours apply to the whole site. The primary colour, wood in the sample, marks the main action of a page; the secondary colour, coffee-garden green, marks links and small accents.
- **BR4:** Text in a colour of the shop, or on one, is easy to read in light and in dark mode: its contrast is at least 4.5 to 1.
- **BR5:** The name of the shop is on the sign-in page, in the header of every other page and in the title of the browser tab.
- **BR6:** Whoever takes the site over may use the sample picture: it is an own picture or in the public domain, and its source and licence are noted next to it.

## Target (Dev input)
- **API:** none. The identity is part of the web client.
- **Handler:** none

## Code Files (Dev input Context)
- **The one place with the details of the shop, its picture:** `src/TpdTemplate.Client/src/shared/shop/`: `shop.ts`, `colors.css`, `picture.webp`, and the guide in `README.md`
- **Colours:** `src/TpdTemplate.Client/vite.config.ts`, `src/TpdTemplate.Client/src/app/main.css`
- **Header and tab title:** `src/TpdTemplate.Client/src/app/App.vue`, `src/TpdTemplate.Client/src/app/router.ts`, `src/TpdTemplate.Client/index.html`
- **Tests:** `src/TpdTemplate.Client/src/app/App.test.ts` · `src/TpdTemplate.Client/e2e/sign-in.spec.ts`

## Domain Dependencies
None.

## External Systems (Dev input)
None.

## Inputs (Dev input)
All are required. The values are those of the sample shop.

- **Name:** text - "Coffee Shop"
- **Welcome text:** text - "Sign in to see the menu and place your order."
- **Picture:** tall, at least about 1000 × 1300 pixels - coffee beans in a sack, in front of a coffee garden
- **Primary colour, wood:** `#7A4A2B` in light mode, with white text on it; `#D2A679` in dark mode, with dark text on it
- **Secondary colour, coffee-garden green:** `#3F6B3A` in light mode, `#8FBF85` in dark mode
- **Background of the sign-in page:** cream `#F6EEE3` in light mode, with a soft gradient towards pale green; dark roast `#1F140D` in dark mode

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
And wood is used nowhere
```

### Boundary Scenarios

#### SHP_ANY_SIT_EC_001: Text is easy to read in both modes
Validates: BR4
```gherkin
Given the site shows the sample shop in <mode> mode
When Alice opens the sign-in page, the products, her cart and her orders
Then every text in a colour of the shop, or on one, has a contrast of at least 4.5 to 1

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
- BR4 holds for the sample colours. Whoever replaces them checks the contrast again.
