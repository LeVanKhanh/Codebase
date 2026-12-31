# Feature: See the first page of the shop

## Spec Links
- **Source Feature:** `feature-first-visit`
- **Depends on:** [`product-menu-specs.md`](../Products/product-menu-specs.md) (how a product is shown, and one that cannot be ordered) · [`product-maintenance-specs.md`](../Products/product-maintenance-specs.md) (what the catalogue answers) · [`shop-identity-specs.md`](../Shop/shop-identity-specs.md) (picture, slogan, product of today, message, colours) · [`app-navigation-specs.md`](../Navigation/app-navigation-specs.md) (the menu and the top of the page) · [`first-visit-page-specs.md`](../FirstVisit/first-visit-page-specs.md) (where the button "First visit" leads) · [`site-language-specs.md`](../Languages/site-language-specs.md) (texts and amounts)
- **Citation prefix:** `HOME:` · **Scenario-id prefix:** `HOM_ANY_PAG`
- **Last synced:** 2026-12-31

"Menu", with a capital and in quotes, is the page with the list of products, as the sample shop calls it. The texts quoted here are the English ones (`LANG:BR2`).

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-home` | The first page shows the shop | Whoever opens the site sees at once what kind of place the shop is, what it recommends today and a thought for the day | Active | 2026-12-31 |
| `feature-first-visit` | The way to First visit | Whoever does not know the shop yet finds from Home how a visit works | Active | 2026-12-31 |

## Persona
- **Visitor**, not signed in: gets a first impression, and goes on to "Menu".
- **Signed-in user**, administrators included: sees the same page.

**Goal:** Let people feel what the shop is like, and lead them to what it sells.

## Business Rules (PO input)
- **BR1:** Everybody can open Home, signed in or not, and sees the same content there.
- **BR2:** Home has three blocks, in this order: the opening, the product of today and the message. The product of today and the message are side by side, the product on the left, on a screen of 680 pixels or more; on a narrower one they are below each other.
- **BR3:** The opening is the picture of the shop with, on it, the line above the slogan, the slogan in its two lines, and two buttons: one with the shop's word for the list of products, which leads there and stands out, and "First visit", which leads to First visit (`VISIT:BR1`). The slogan is the heading of the page.
- **BR4:** The product of today is the one that the shop names by its SKU. The block has the title that the shop gives it, the picture, the name, the description when there is one, and the price of today in the currency of the product, all as "Menu" shows them at that moment. Its button says "View" with the shop's word for the list of products, such as "View menu", and leads there. Nothing on Home puts a product in the bag.
- **BR5:** A product of today that cannot be ordered stays on Home. Without a price of today the block says "No price yet" in place of the price; otherwise it says "Out of stock".
- **BR6:** A product of today without a picture, or whose picture cannot be loaded, has the same drawing as on "Menu" (`MENU:BR3`).
- **BR7:** When the shop names no product of today, or one that is not in the catalogue, the block is left out and the message has the whole width. Nothing says that something is missing.
- **BR8:** While the product of today loads, a placeholder has its place. When loading fails, the block says so and offers to try again. The opening and the message never wait for it.
- **BR9:** The message is a short text with the name of its author and the work it comes from. All three are shown, under the title "Message of the morning".
- **BR10:** Every text on the picture is easy to read, in light and in dark mode, on a phone and on a wide screen, whatever picture the shop has: its contrast is at least 4.5 to 1.
- **BR11:** Everything on Home can be reached and used with the keyboard, and every button can be touched on an area of at least 44 × 44 pixels. On a screen that is 375 pixels wide or more, every text is shown whole and the page does not move sideways.

## Target (Dev input)
- **API:** `GET /api/v1/products` of `MAINT:`, for the product of today
- **Handler:** none of its own. Page `/` of the web client, open to everybody

## Code Files (Dev input Context)
- **Page:** `src/TpdTemplate.Client/src/app/HomePage.vue`
- **What the shop sets:** `src/TpdTemplate.Client/src/shared/shop/shop.ts`
- **The product and its picture:** `src/TpdTemplate.Client/src/features/products/`: `ProductOfToday.vue`, `ProductPicture.vue`, `api.ts`, `queries.ts`; `src/TpdTemplate.Client/src/shared/shop/productPictures.ts`
- **Texts:** `src/TpdTemplate.Client/src/shared/language/texts/`
- **Tests:** `src/TpdTemplate.Client/src/app/home.test.ts` · `src/TpdTemplate.Client/e2e/home.spec.ts`

## Domain Dependencies
### Product
- Description: SKU, name, description, picture, whether it can be ordered, and the price in force.
- Code file: `src/TpdTemplate.Domain/Products/Product.cs`

## External Systems (Dev input)
None.

## Inputs (Dev input)
Nothing is typed. What the shop sets is in `SHOP:`, *Inputs*.

## Output (Dev input)
None.

## Validation Rules (Dev input)
None: the page sends nothing that could be refused.

## Scenario Matrix (Tester input)

Every scenario starts from the sample shop and its sample menu (`MENU:`, *The sample menu*), with English as the language of the site. The product of today is `CF-SALT`, "Cà phê muối". Alice is a customer and Root an administrator.

### Happy Path Scenarios

#### HOM_ANY_PAG_HP_001: Home shows the shop to everybody
Validates: BR1, BR2, BR3, BR9
```gherkin
Given <person> opens the address of the site
Then they see, in this order, the opening, "Coffee of today" and "Message of the morning"
And the opening has the picture of the shop, "Coffee & Books" and the two lines of the slogan
And the message has its text, "Nguyễn Bỉnh Khiêm" and "Nhàn"

Examples:
  | person                 |
  | somebody not signed in |
  | Alice                  |
  | Root                   |
```

#### HOM_ANY_PAG_HP_002: The coffee of today
Validates: BR4
```gherkin
Given Alice opens Home
Then "Coffee of today" has the picture of "Cà phê muối", its name, "Cà phê phin, kem muối" and the price of 35000 VND
And nothing on Home adds a product to the bag
```

#### HOM_ANY_PAG_HP_003: On to the list of products
Validates: BR3, BR4
```gherkin
Given Alice, who is not signed in, opens Home
When she uses the button "<button>" of <block>
Then she sees the list of products

Examples:
  | button    | block           |
  | Menu      | the opening     |
  | View menu | Coffee of today |
```

#### HOM_ANY_PAG_HP_004: On to First visit
Validates: BR3
```gherkin
Given <person> opens Home
When they use the button "First visit" of the opening
Then they see First visit

Examples:
  | person                 |
  | somebody not signed in |
  | Alice                  |
```

### Business Rule Scenarios

#### HOM_ANY_PAG_BR_001: The same as on the menu
Validates: BR4
```gherkin
Given an administrator renamed "Cà phê muối" to "Cà phê kem muối" and removed its description
And a new price of 39000 VND is in force since today
When Alice opens Home
Then "Coffee of today" has "Cà phê kem muối" and the price of 39000 VND, and no description
```

#### HOM_ANY_PAG_BR_002: A coffee of today that cannot be ordered
Validates: BR5
```gherkin
Given "Cà phê muối" <state>
When Alice opens Home
Then "Coffee of today" has "Cà phê muối" and says "<text>"

Examples:
  | state                                | text         |
  | has no units left                    | Out of stock |
  | has a price that starts tomorrow only | No price yet |
```

#### HOM_ANY_PAG_BR_003: Without a usable picture
Validates: BR6
```gherkin
Given "Cà phê muối" <picture>
When Alice opens Home
Then "Coffee of today" has the drawing in the colours of the shop

Examples:
  | picture                             |
  | has no picture                      |
  | names a picture that does not exist |
```

#### HOM_ANY_PAG_BR_004: No product of today
Validates: BR7
```gherkin
Given <situation>
When Alice opens Home
Then she sees the opening and the message, and the message has the whole width
And she sees neither "Coffee of today" nor an error

Examples:
  | situation                                                                           |
  | the shop names no product of today                                                  |
  | an administrator deleted "Cà phê muối"                                              |
  | the shop names the SKU "CF-SAL", which no product has although "CF-SALT" contains it |
```

#### HOM_ANY_PAG_BR_005: Found among similar ones
Validates: BR4
```gherkin
Given the shop also sells "Cà phê muối đá" with the SKU "A-CF-SALT" and "Cà phê muối lớn" with the SKU "CF-SALT-L"
When Alice opens Home
Then "Coffee of today" has "Cà phê muối", with the price of 35000 VND
```

### Boundary Scenarios

#### HOM_ANY_PAG_EC_001: Side by side
Validates: BR2
```gherkin
Given Alice has a screen that is <width> pixels wide
When she opens Home
Then "Coffee of today" and the message are <place>

Examples:
  | width | place            |
  | 679   | below each other |
  | 680   | side by side     |
  | 1024  | side by side     |
```

#### HOM_ANY_PAG_EC_002: Loading and failure
Validates: BR8
```gherkin
Given <situation>
When Alice opens Home
Then she sees the opening and the message
And in the place of "Coffee of today" she sees <result>

Examples:
  | situation                          | result                                    |
  | the product of today is loading    | a placeholder                             |
  | the server cannot be reached       | what went wrong, and a button "Try again" |
```

#### HOM_ANY_PAG_EC_003: It works again
Validates: BR8
```gherkin
Given Alice opened Home while the server could not be reached
When the server is there again and she uses "Try again"
Then she sees "Cà phê muối" in "Coffee of today"
```

#### HOM_ANY_PAG_EC_004: Text on a bright picture
Validates: BR10
```gherkin
Given the picture of the shop is replaced by one that is white all over
When Alice opens Home in <mode> mode on a screen that is <width> pixels wide
Then every text on the picture has a contrast of at least 4.5 to 1

Examples:
  | mode  | width |
  | light | 375   |
  | dark  | 375   |
  | light | 1440  |
  | dark  | 1440  |
```

#### HOM_ANY_PAG_EC_005: A small phone
Validates: BR11
```gherkin
Given Alice reads the site in <language> on a screen that is 375 pixels wide
When she opens Home
Then the page does not move sideways, and every text is shown whole
And every button can be touched on an area of at least 44 × 44 pixels

Examples:
  | language   |
  | English    |
  | Vietnamese |
```

#### HOM_ANY_PAG_EC_006: With the keyboard only
Validates: BR11
```gherkin
Given Alice uses only the keyboard
When she goes through Home
Then she reaches the two buttons of the opening, "Menu" first, then the button of "Coffee of today", and always sees where she is
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR9 | That the author and the work are the right ones for the text: checked in the review, for the sample message. |

## Edge Cases
- Prices change at the start of a UTC day (`PRICE:BR5`), so "today" on Home is the "today" of "Menu", also when the visitor's own day has changed already.
- The name and the description of the product are in the language in which the shop entered them (`LANG:BR2`).
- The message is not chosen by the time of the day: "of the morning" is its title, and it is there in the evening too.
- What is sold out while Home is open may be seen only when the page is opened again. "Menu" and the order check it anyway (`PLACE:VR6`).
- Articles and a suggested book are not on Home yet, so nothing on it leads to them.
