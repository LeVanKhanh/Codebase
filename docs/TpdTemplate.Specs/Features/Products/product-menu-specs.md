# Feature: Choose from the menu

## Spec Links
- **Source Feature:** `feature-menu-cards`
- **Depends on:** [`product-maintenance-specs.md`](product-maintenance-specs.md) (what the catalogue answers, the search and the categories) · [`product-stock-adjust-specs.md`](product-stock-adjust-specs.md) (the action of an administrator) · [`shop-identity-specs.md`](../Shop/shop-identity-specs.md) (colours, headings, pictures, currencies) · [`app-navigation-specs.md`](../Navigation/app-navigation-specs.md) (the way to the page and to the bag) · [`site-language-specs.md`](../Languages/site-language-specs.md) (texts and amounts)
- **Citation prefix:** `MENU:` · **Scenario-id prefixes:** `MEN_ANY_PRD`, `MEN_ADM_PRD`
- **Last synced:** 2026-12-31

"The menu" in this file is the page with the list of products, which the sample shop calls "Menu". The menu of the site is in `NAV:`.

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-menu-cards` | A menu with pictures | Everybody, signed in or not, sees what the shop sells as cards with a picture, and finds a drink by its category or by a word | Active | 2026-12-30 |

## Persona
- **Visitor**, not signed in: looks at the menu and fills the bag.
- **Customer**: the same, and places the order.
- **Administrator**: the same, and keeps an eye on the stock.

**Goal:** Make people want something on the menu, and let them put it in the bag at once.

## Business Rules (PO input)
- **BR1:** Everybody can open the menu, signed in or not, and sees the same products at the same prices.
- **BR2:** Each product is a card with its picture, its name, its description when it has one, its price of today in the currency of the product, and a button that adds it to the bag.
- **BR3:** All pictures have the same shape and fill it. A product without a picture, or whose picture cannot be loaded, has a drawing in the colours of the shop in its place, never an empty or broken one.
- **BR4:** The cards are in two columns on a screen narrower than 800 pixels, in three from 800 pixels and in four from 1650 pixels.
- **BR5:** The categories are a row of buttons above the cards: "All" first, then every category by name. One of them is always chosen and stands out, not by its colour alone. The row can be moved sideways when it is wider than the screen, and the chosen category is then in view. An address with a category that does not exist counts as "All".
- **BR6:** A search field above the cards finds products as `MAINT:BR6` and `MAINT:BR13` say. It works together with the chosen category. Changing one of them keeps the other and goes back to the first page.
- **BR7:** The chosen category, the search and the page are in the address: a link, a reload and the Back button show the same list. `[inferred-from-code]`
- **BR8:** A page of the menu has at most 12 products. Whoever goes to another page sees its first products, not its end.
- **BR9:** The button of a card adds one unit to the bag. The site confirms it with the name of the product, and the user stays where they are.
- **BR10:** A product that cannot be ordered stays on the menu, and its button cannot be used. Without a price of today the card says "No price yet" in place of the price; otherwise it says "Out of stock".
- **BR11:** What a visitor put in the bag is still there after they sign in. Signing out empties the bag, and so does a sign-in that has expired: nothing of one user is shown to the next one.
- **BR12:** Only an administrator also sees on each card the SKU, the exact stock and the action to adjust it.
- **BR13:** The button that adds a product and the chosen category have the primary colour of the shop. The prices have the secondary colour.
- **BR14:** Everything on the page can be reached and used with the keyboard. The button of a card tells a screen reader which product it adds. Every button can be touched on an area of at least 44 × 44 pixels.
- **BR15:** On a screen that is 375 pixels wide or more, every name, description and price is shown whole, and only the row of categories moves sideways.
- **BR16:** While the products load, placeholders have the place of the cards. When nothing is found, the page says so. When loading fails, it says so and offers to try again.

## Target (Dev input)
- **API:** `GET /api/v1/products` and `GET /api/v1/categories`, both of `MAINT:`
- **Handler:** none of its own. Page `/products` of the web client, open to everybody

## Code Files (Dev input Context)
- **Page, filters, requests:** `src/TpdTemplate.Client/src/features/products/`: `ProductsPage.vue`, `filters.ts`, `api.ts`, `queries.ts`
- **The cards and the categories:** `src/TpdTemplate.Client/src/features/products/`: `ProductList.vue`, `ProductCard.vue`, `ProductPicture.vue`, `CategoryButtons.vue`; what articles use as well is in `src/TpdTemplate.Client/src/shared/ui/`: `ChoiceButtons.vue`, `PictureOrDrawing.vue`
- **Access to the page:** `src/TpdTemplate.Client/src/app/router.ts`
- **The bag, and when it is emptied:** `src/TpdTemplate.Client/src/features/cart/cart.ts`, `src/TpdTemplate.Client/src/app/userChange.ts`
- **Sample products:** `src/TpdTemplate.Infrastructure/DataAccessor/DatabaseInitializer.cs`
- **Tests:** `src/TpdTemplate.Client/src/app/site-tests/products.test.ts` · `src/TpdTemplate.Client/e2e/products.spec.ts` · `src/TpdTemplate.Client/e2e/order.spec.ts`

## Domain Dependencies
### Product
- Description: name, description, picture, stock and the price in force.
- Code file: `src/TpdTemplate.Domain/Products/Product.cs`

## External Systems (Dev input)
None.

## Inputs (Dev input)
- **Category:** optional, one of the existing ones - "All" when none is chosen, or when the address has one that does not exist
- **Search:** text, optional, at most 100 characters (`MAINT:VR14`) - the field takes no more, and an address with more counts as no search
- **Page:** number, optional, 1 or more - an address with something else shows the first page

### The sample menu
The products of a new development database. Names, categories and descriptions are data of the shop, so they are in the language of its guests (`LANG:BR2`). Each has 50 units and a price in VND.

| SKU | Name | Category | Description | Price | Picture |
|---|---|---|---|---|---|
| `CF-SALT` | Cà phê muối | Cà phê | Cà phê phin, kem muối | 35000 | `ca-phe-muoi.webp` |
| `CF-MILK` | Cà phê sữa đá | Cà phê | Cà phê phin, sữa đặc | 30000 | `ca-phe-sua-da.webp` |
| `CF-CAPPU` | Cappuccino | Cà phê | Espresso, bọt sữa nóng | 40000 | `cappuccino.webp` |
| `MT-LATTE` | Matcha Latte | Matcha | Matcha Nhật, sữa tươi | 45000 | `matcha-latte.webp` |
| `TE-PEACH` | Trà đào | Trà trái cây | Trà đen, đào, hương thảo | 40000 | `tra-dao.webp` |
| `TE-HIBIS` | Trà dâu hibiscus | Trà trái cây | Atisô đỏ, dâu tươi, bạc hà | 45000 | `tra-dau-hibiscus.webp` |
| `CK-CROIS` | Croissant bơ | Bánh ngọt | Bánh sừng bò bơ Pháp | 32000 | `croissant-bo.webp` |
| `CK-MATCH` | Cheesecake matcha | Bánh ngọt | Phô mai, matcha Nhật | 55000 | `cheesecake-matcha.webp` |
| `CK-BROWN` | Brownie | Bánh ngọt | Sô cô la đen, bơ | 38000 | `brownie.webp` |

## Output (Dev input)
None of its own.

## Validation Rules (Dev input)
None of its own: the page sends nothing that the API could refuse because of what the user typed.

## Scenario Matrix (Tester input)

Every scenario starts from the sample menu above, with English as the language of the site. Alice is a customer and Root an administrator.

### Happy Path Scenarios

#### MEN_ANY_PRD_HP_001: The menu is open to everybody
Validates: BR1, BR2
```gherkin
Given Alice <signed in>
When she opens the menu
Then she sees the nine products of the sample
And the card of "Trà đào" has its picture, "Trà đen, đào, hương thảo" and the price of 40000 VND

Examples:
  | signed in        |
  | is not signed in |
  | is signed in     |
```

#### MEN_ANY_PRD_HP_002: Choose a category
Validates: BR5, BR7
```gherkin
Given Alice opens the menu
Then the buttons above the cards are "All" and the four categories by name, and "All" is chosen
When she chooses "Trà trái cây"
Then she sees "Trà dâu hibiscus" and "Trà đào", and no other product
And a screen reader reads "Trà trái cây" as the chosen one
When she reloads the page
Then she sees the same two products
```

#### MEN_ANY_PRD_HP_003: Search within a category
Validates: BR6, BR7
```gherkin
Given Alice has chosen "Bánh ngọt"
When she searches for "matcha"
Then she sees "Cheesecake matcha", and no other product
When she chooses "All"
Then she sees "Cheesecake matcha" and "Matcha Latte", and "matcha" is still in the search field
```

#### MEN_ANY_PRD_HP_004: Put something in the bag
Validates: BR9
```gherkin
Given Alice's bag is empty
When she adds "Cappuccino" twice
Then each time the site confirms "Cappuccino"
And she is still on the menu
And her bag has 2 units of "Cappuccino"
```

#### MEN_ANY_PRD_HP_005: From the menu to an order, without losing the bag
Validates: BR1, BR11
```gherkin
Given Alice is not signed in, and has put 1 "Trà đào" in the bag
When she opens her bag
Then she is asked to sign in
When she signs in
Then she sees her bag with 1 "Trà đào"
```

### Business Rule Scenarios

#### MEN_ANY_PRD_BR_001: A product without a usable picture
Validates: BR3
```gherkin
Given "Brownie" <picture>
When Alice opens the menu
Then the card of "Brownie" has a drawing in the colours of the shop, in the shape of the other pictures

Examples:
  | picture                             |
  | has no picture                      |
  | names a picture that does not exist |
```

#### MEN_ANY_PRD_BR_002: A product that cannot be ordered
Validates: BR10
```gherkin
Given "Brownie" <state>
When Alice opens the menu
Then the card of "Brownie" says "<text>"
And its button cannot be used

Examples:
  | state                                | text         |
  | has no units left                    | Out of stock |
  | has a price that starts tomorrow only | No price yet |
```

#### MEN_ANY_PRD_BR_003: More products than one page holds
Validates: BR6, BR7, BR8
```gherkin
Given the shop has 13 products
When Alice opens the menu
Then she sees 12 products
When she goes to the second page
Then she sees the last product, from the top of the list
When she goes back in the browser
Then she sees the first 12 products
When she goes to the second page and chooses "Matcha"
Then she sees the first page of "Matcha"
```

#### MEN_ANY_PRD_BR_004: The bag does not pass to the next user
Validates: BR11
```gherkin
Given Alice is signed in, and has 1 "Trà đào" in the bag
When <event>
Then the bag is empty

Examples:
  | event                   |
  | she signs out           |
  | her sign-in has expired |
```

#### MEN_ANY_PRD_BR_005: The colours of the shop
Validates: BR13
```gherkin
Given the primary colour of the shop is replaced by blue, and the secondary by orange
When Alice opens the menu in <mode> mode
Then the chosen category and the buttons that add a product are blue
And the prices are orange

Examples:
  | mode  |
  | light |
  | dark  |
```

### Permission Scenarios

#### MEN_ADM_PRD_PM_001: What only an administrator sees
Validates: BR12, STOCK:BR7
```gherkin
Given <person> opens the menu
Then the card of "Trà đào" <shows> "TE-PEACH", a stock of 50 and the action to adjust it

Examples:
  | person                 | shows         |
  | Root                   | shows         |
  | Alice                  | does not show |
  | somebody not signed in | does not show |
```

### Boundary Scenarios

#### MEN_ANY_PRD_EC_001: The columns
Validates: BR4
```gherkin
Given Alice has a screen that is <width> pixels wide
When she opens the menu
Then the cards are in <columns> columns

Examples:
  | width | columns |
  | 375   | 2       |
  | 799   | 2       |
  | 800   | 3       |
  | 1649  | 3       |
  | 1650  | 4       |
```

#### MEN_ANY_PRD_EC_002: A small phone
Validates: BR5, BR14, BR15
```gherkin
Given Alice reads the site in <language> on a screen that is 375 pixels wide
When she opens the menu with "Trà trái cây" chosen
Then the page does not move sideways
And "Trà trái cây" is in view
And every name, description and price is shown whole
And every button can be touched on an area of at least 44 × 44 pixels
When she adds "Trà đào"
Then the button that closes the confirmation can be touched on an area of that size too
When she opens the menu again and the server cannot be reached
Then so can the button "Try again"

Examples:
  | language   |
  | English    |
  | Vietnamese |
```

#### MEN_ANY_PRD_EC_003: With the keyboard only
Validates: BR14
```gherkin
Given Alice uses only the keyboard
When she searches, chooses a category and adds "Matcha Latte"
Then her bag has 1 "Matcha Latte"
And a screen reader read "Matcha Latte" on the button she used
```

#### MEN_ANY_PRD_EC_004: Loading, nothing and failure
Validates: BR16
```gherkin
Given <situation>
When Alice opens the menu
Then she sees <result>

Examples:
  | situation                         | result                                              |
  | the products are still loading    | placeholders in place of the cards                  |
  | nothing matches the search        | "No products match your search."                    |
  | the server cannot be reached      | what went wrong, and a button "Try again"           |
```

#### MEN_ANY_PRD_EC_005: An address that makes no sense
Validates: BR5, BR6, BR7
```gherkin
Given Alice has a link to the menu with <address>
When she opens it
Then "All" is chosen
And she sees the nine products of the sample, and the search field is empty

Examples:
  | address                          |
  | a category that does not exist   |
  | a search of 101 characters       |
```

### Rules without a scenario
None.

## Edge Cases
- The bag lives in the open page: a reload empties it, for a visitor as for a customer. Where Google's sign-in leaves the page, BR11 still has to hold.
- What is in the bag is checked again when the order is placed (`PLACE:`): a product may be sold out by then.
- When the categories cannot be loaded, the site cannot tell whether the one in the address exists: the products are then shown as the address asks, and only "All" is offered.
- A product priced in another currency than the shop's shows its own currency. Prices are not converted on the menu.
- A visitor can open the menu and fill the bag, but the bag itself still asks for a sign-in (`NAV_ANY_MNU_PM_003`).
