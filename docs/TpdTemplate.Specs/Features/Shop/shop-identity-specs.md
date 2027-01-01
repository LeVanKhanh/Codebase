# Feature: Give the site the identity of the shop

## Spec Links
- **Source Feature:** `feature-shop-time-zone`
- **Depends on:** [`site-language-specs.md`](../Languages/site-language-specs.md) (what a language offered means, and what happens when a text has no translation)
- **Citation prefix:** `SHOP:` · **Scenario-id prefix:** `SHP_ANY_SIT`
- **Last synced:** 2027-01-01

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-coffee-sign-in-page` | The identity of a coffee shop | The site looks like a coffee shop, and whoever takes it over makes it theirs by changing the details of the shop | Active | 2026-12-26 |
| `feature-coffee-sidebar` | The colours and words of the menu | The coffee sidebar and the pages wear the colours of the shop, and an owner replaces those and the words for the products and the bag in the same place | Active | 2026-12-27 |
| `feature-languages` | The languages of the shop | An owner decides which languages the site offers, and gives the shop's own texts in each of them, in the same place | Active | 2026-12-30 |
| `feature-menu-cards` | The money and the letters of the shop | An owner decides in which currencies the shop sells; the headings look like the shop in every language; the pictures of the products may be used again | Active | 2026-12-30 |
| `feature-home` | What the first page says | An owner gives Home its slogan, its product of today and its message, in the same place | Active | 2026-12-31 |
| `feature-first-visit` | What the page for a first visit says | An owner gives First visit its pond, its corners and its steps, and says where the shop is and when it is open, in the same place | Active | 2026-12-31 |
| `feature-articles` | What the shop has to read | An owner chooses the topics, suggests a book, and puts their own articles in place of those of the sample | Active | 2026-12-31 |
| `feature-shop-time-zone` | The time zone is a setting | The time zone of the shop is no longer set in the source: an administrator sets it on the site | Active | 2027-01-01 |

## Persona
- **Visitor**, signed in or not: sees whose shop it is on every page.
- **Shop owner**, who takes the site over: replaces the details below with their own. They do this in the source of the site, not on a screen.

**Goal:** Make the site look like one shop, and make that shop easy to replace.

## Business Rules (PO input)
- **BR1:** The identity of the shop is its name, its welcome text, its picture, its colours, its words for the list of products and for the bag, the languages it offers with the main one among them, the currencies it sells in with the main one among them, the font of its headings, what Home shows, what First visit shows, the topics of its articles, and the articles (`ART:BR2`). Home shows the slogan in two lines with a line above it, the product of today with its title, the message with its author and work, and the suggested book with its title, its author and its article. First visit shows the picture of the pond, the corners, each with a picture and its description, a name and a sentence, the steps, each with a title and a sentence, and the address, the opening and the closing time, the phone number and the place on the map. The colours are the primary and the secondary colour, the backgrounds of the pages and of the menu, and the colour of each icon in the menu.
- **BR2:** Each of them is set in one place. The welcome text, the two words, the slogan with the line above it, the title of the product of today, the message with its author and work, the texts of the corners and of the steps, the address, the names of the topics, and the title and the author of the suggested book have a value there for each language the shop offers; the name is the same in every language, and an article has one language only. Changing it there changes it everywhere it appears, and nothing else has to be changed.
- **BR3:** The colours apply to the whole site, in light and in dark mode. The primary colour, wood in the sample, marks the main action of a page and the current item of the menu; the secondary colour, coffee-garden green, marks links and small accents. The icons of the menu have colours of their own.
- **BR4:** Text in a colour of the shop, or on one, is easy to read in light and in dark mode: its contrast is at least 4.5 to 1. The text of a button that cannot be used is exempt.
- **BR5:** The name of the shop is on the sign-in page, in the header of every other page and in the title of the browser tab.
- **BR6:** Whoever takes the site over may use the sample pictures, those of the sample products included, the sample articles and the font: each was made for this site, is in the public domain, or has a licence that lets others use it and pass it on. Its source and licence are noted next to it.
- **BR7:** The shop sets in which currencies a customer can place an order, at least one, and which of them is the main one. The bag proposes the main one. When there is only one, the bag names it and there is nothing to choose. The sample shop sells in Vietnamese dong (VND) only.
- **BR8:** The headings of the pages, the name of the shop and the names of the products have the font of the headings. It has every letter of the languages the shop offers, so no accent is separated from its letter.
- **BR9:** The site brings its fonts and the pictures of its products itself. Nobody else learns from them who visits the shop.

## Target (Dev input)
- **API:** none. The identity is part of the web client.
- **Handler:** none

## Code Files (Dev input Context)
- **The one place with the details of the shop, its picture:** `src/TpdTemplate.Client/src/shared/shop/`: `shop.ts`, `colors.css`, `picture.webp`, and the guide in `README.md`
- **Menu and names of the pages:** see [`app-navigation-specs.md`](../Navigation/app-navigation-specs.md)
- **Currencies:** the same folder; used in `src/TpdTemplate.Client/src/features/cart/CartPage.vue`
- **Pictures of the sample products, font of the headings:** the same folder: `products/`, `productPictures.ts`, `heading-font/`, `font.css`; source and licence in its `README.md`
- **Where the two words are used:** `src/TpdTemplate.Client/src/app/AppMenu.vue`, `src/TpdTemplate.Client/src/features/products/ProductsPage.vue`, `src/TpdTemplate.Client/src/features/products/ProductCard.vue`, `src/TpdTemplate.Client/src/features/cart/CartPage.vue`, `src/TpdTemplate.Client/src/app/router.ts`, `src/TpdTemplate.Client/src/app/HomePage.vue`
- **What First visit shows:** see [`first-visit-page-specs.md`](../FirstVisit/first-visit-page-specs.md)
- **The articles:** see [`article-read-specs.md`](../Articles/article-read-specs.md)
- **Colours:** `src/TpdTemplate.Client/vite.config.ts`, `src/TpdTemplate.Client/src/app/main.css`
- **Header and tab title:** `src/TpdTemplate.Client/src/app/App.vue`, `src/TpdTemplate.Client/src/app/router.ts`, `src/TpdTemplate.Client/index.html`
- **Tests:** `src/TpdTemplate.Client/src/app/App.test.ts` · `src/TpdTemplate.Client/src/app/HomePage.test.ts` · `src/TpdTemplate.Client/src/app/site-tests/articles.test.ts` · `src/TpdTemplate.Client/src/app/site-tests/languages.test.ts` · `src/TpdTemplate.Client/src/app/site-tests/products.test.ts` · `src/TpdTemplate.Client/e2e/sign-in.spec.ts` · `src/TpdTemplate.Client/e2e/products.spec.ts`

## Domain Dependencies
None.

## External Systems (Dev input)
None.

## Inputs (Dev input)
All are required, except the product of today with its title (`HOME:BR7`), the suggested book (`HOME:BR13`) and the articles (`ART:BR14`). The values are those of the sample shop.

- **Name:** text - "Coffee Shop"
- **Welcome text:** text per language - "Sign in to place your order and follow it."; in Vietnamese "Đăng nhập để đặt món và theo dõi đơn hàng."
- **Picture:** tall, at least about 1000 × 1300 pixels - coffee beans in a sack, in front of a coffee garden. Home shows a wide part of it, a little below the middle
- **Primary colour, wood:** `#7A4A2B` in light mode, with white text on it; `#D2A679` in dark mode, with dark text on it
- **Secondary colour, coffee-garden green:** `#3F6B3A` in light mode, `#8FBF85` in dark mode
- **Background of the pages:** cream `#F6EEE3` in light mode, dark roast `#1F140D` in dark mode. On the sign-in page with a soft gradient towards pale green
- **Background of the menu:** espresso `#2B1D14` in both modes. The current item is marked with the primary colour of dark mode, `#D2A679`, in both modes
- **Icons of the menu:** "Menu" `#FFC07F`, "My bag" `#E99678`, My orders `#B6CE91`, Home `#8EC7BD`, Articles `#93BED9`
- **Word for the list of products:** text per language - "Menu"; in Vietnamese "Thực đơn"
- **Word for the bag:** text per language - "My bag"; in Vietnamese "Giỏ hàng"
- **Languages offered:** a list - English and Vietnamese
- **Main language:** one of them - English
- **Currencies:** a list of three-letter ISO 4217 codes, the first is the main one - VND
- **Font of the headings:** a serif with Vietnamese letters, in the weight of the headings - Lora, under the SIL Open Font License
- **Line above the slogan:** text per language - "Coffee & Books" in both
- **Slogan:** two lines of text per language - "The shop without a name, without sorrow," and "The shop with you, with love"; in Vietnamese "Quán Không tên không muộn phiền," and "Quán có bạn có tình yêu"
- **Product of today:** the SKU of a product - `CF-SALT`
- **Title of the product of today:** text per language - "Coffee of today"; in Vietnamese "Cà phê hôm nay"
- **Message:** text per language - "Foolish, I look for a quiet place; / the wise, they go where the crowd is.", translated for this site; in Vietnamese "Ta dại, ta tìm nơi vắng vẻ, / Người khôn, người đến chốn lao xao."
- **Author and work of the message:** text per language - "Nguyễn Bỉnh Khiêm" and "Nhàn" in both. A poem of the 16th century, so everybody may use it
- **Picture of the pond:** wide, at least about 1900 × 780 pixels, calm in the middle, where the fish swim - an underwater garden with roots, moss and stones
- **Corners:** a list, at least one, three in the sample. Each has a picture 3 wide to 2 high, and texts per language:

  | Name | Sentence | Description of the picture |
  |---|---|---|
  | "A table by the pond, outdoors"; "Bàn cạnh hồ, ngoài trời" | "A desk right beside the planted pond. Look up from your screen and see the fish swim."; "Bàn làm việc đặt sát hồ thủy sinh. Ngẩng lên khỏi màn hình là thấy cá bơi." | "A wooden table with a laptop and an iced coffee, beside a planted pond in the garden"; "Bàn gỗ với laptop và cà phê đá cạnh hồ thủy sinh giữa vườn" |
  | "The reading room, air-conditioned"; "Phòng đọc máy lạnh" | "There are books on the shelves. Put your phone away for a while, if you like."; "Sách có sẵn trên kệ. Gác điện thoại một chút nhé, không bắt buộc đâu." | "A green armchair at the window, a reading table and wooden shelves"; "Ghế bành xanh cạnh cửa sổ, bàn đọc sách và kệ gỗ" |
  | "The corner with flowers of the season"; "Góc hoa theo mùa" | "Each season the shop has other flowers. Now it is yellow chrysanthemums: take as many photos as you like."; "Mỗi mùa quán bày một kiểu hoa mới. Mùa này là cúc vàng, bạn cứ chụp ảnh thoải mái." | "A vase of yellow chrysanthemums on a coffee table at the window"; "Bình cúc vàng trên bàn cà phê bên cửa sổ" |

- **Steps:** a list, at least one, three in the sample. Texts per language:

  | Title | Sentence |
  |---|---|
  | "Choose what you like"; "Chọn món bạn thích" | "Cakes and drinks that are ready: take them from the shelf. Coffee: order it at the counter, and we make it for you."; "Bánh và nước có sẵn thì tự lấy trên kệ. Cà phê thì gọi ở quầy, quán pha cho bạn." |
  | "Pay at the counter"; "Trả tiền ở quầy" | "Cash or bank transfer, both are fine."; "Tiền mặt hoặc chuyển khoản đều được." |
  | "Find a seat"; "Tìm chỗ ngồi" | "Outdoors by the pond, or in the air-conditioned reading room."; "Ngoài trời cạnh hồ, hoặc trong phòng đọc máy lạnh." |

- **Address:** text per language - "12 Sample Street, Sample Ward"; in Vietnamese "12 Đường Mẫu, Phường Mẫu". Invented
- **Opening hours:** the opening and the closing time, the same every day, the closing time later than the opening time - 7:00 and 21:00
- **Phone number:** text, as people write it - "0900 000 000". Invented
- **Place on the map:** a link to Google Maps - a search for the sample address
- **Topics of the articles:** a list, in the order of the buttons, each with a name per language - "Coffee", "Books", "Knowledge" and "Essays"; in Vietnamese "Cà phê", "Sách", "Tri thức" and "Tản văn"
- **Suggested book:** the address of an article, and texts per language - the article `khu-vuon-bi-mat`; "The Secret Garden" and "Frances Hodgson Burnett"; in Vietnamese "Khu vườn bí mật" and "Frances Hodgson Burnett"
- **Articles:** see `ART:`, *Inputs*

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

#### SHP_ANY_SIT_HP_008: One currency
Validates: BR1, BR2, BR7
```gherkin
Given the sample shop, and Alice is a customer with 2 "Trà đào" at 40000 VND in her bag
When she opens her bag
Then it says that the order is in VND, and offers no other currency
When she places the order
Then the order is in VND, with a total of 80000
```

#### SHP_ANY_SIT_HP_009: Several currencies
Validates: BR1, BR2, BR7
```gherkin
Given the owner sets the currencies to EUR and USD, in this order
And Alice is a customer with a product in her bag
When she opens her bag
Then EUR is proposed, and she can choose USD
And VND is not offered
```

#### SHP_ANY_SIT_HP_010: What Home says
Validates: BR1, BR2
```gherkin
Given the owner replaces the line above the slogan, the slogan, the title of the product of today and the message with its author and work, in English and in Vietnamese
And names "TE-PEACH" as the product of today
When Alice opens Home in <language>
Then she sees the texts that the shop set for <language>, and "Trà đào" as the product of today
And none of the texts that the sample shop has there

Examples:
  | language   |
  | English    |
  | Vietnamese |
```

#### SHP_ANY_SIT_HP_011: What First visit says
Validates: BR1, BR2
```gherkin
Given the owner replaces the picture of the pond, the address, the phone number and the place on the map, in English and in Vietnamese where they are texts
And sets two corners and four steps of their own, in English and in Vietnamese
And sets the hours to 9:00 and 17:00
And an administrator set the time zone of the shop to Europe / Paris
When Alice opens First visit in <language>, while it is 16:00 in Paris
Then she sees the picture, the two corners, the four steps, the address, the hours and the number that the shop set for <language>
And the page says that the shop is open now
And none of the texts that the sample shop has there

Examples:
  | language   |
  | English    |
  | Vietnamese |
```

#### SHP_ANY_SIT_HP_012: The topics, the articles and the book of the shop
Validates: BR1, BR2
```gherkin
Given the owner deleted the sample articles, and set the topics "Tea" and "Travel", in Vietnamese "Trà" and "Du lịch"
And wrote an article of each topic, and suggests a book of their own with one of them
When Alice opens Home and Articles in <language>
Then she sees the two topics as the shop set them for <language>, the two articles and the book
And none of the topics, articles and books that the sample shop has

Examples:
  | language   |
  | English    |
  | Vietnamese |
```

### Boundary Scenarios

#### SHP_ANY_SIT_EC_002: Vietnamese headings
Validates: BR8, BR9
```gherkin
Given the name of the shop is "Quán Nước Ngọt"
When Alice opens the menu in Vietnamese
Then "Quán Nước Ngọt", "Thực đơn", "Cà phê muối" and "Trà dâu hibiscus" are written in the font of the headings, every letter included
And no font and no picture of a product was asked for from another site
```

#### SHP_ANY_SIT_EC_001: Text is easy to read in both modes
Validates: BR4
```gherkin
Given the site shows the sample shop in <mode> mode
When Alice opens the sign-in page, Home, First visit, Articles, an article, the products, her bag and her orders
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
| BR6 | Checked in the review: the source and the licence are noted next to each picture, next to the sample articles and next to the font. |

## Edge Cases
- The time zone of the shop is not part of its identity: an administrator sets it on the site (`SETTINGS:BR2`). It starts as that of the sample shop, so whoever takes the site over for a shop elsewhere changes it there before the first order.
- Colours that carry a meaning stay as they are: refusals, warnings and the status of an order. BR4 does not cover them.
- Google draws its own button, so the colours of the shop do not reach it.
- When the shop gives no value for one of its languages, the English one is shown (`LANG:BR7`).
- The welcome text is the owner's own sentence. The sample does not use the word for the list of products, so replacing that word leaves it true.
- The currencies of BR7 are what the bag offers. The API still accepts an order in any currency that `PLACE:` allows.
- The currency of a product comes from its price (`ADD:BR3`), not from here. A shop that changes its currency gives its products new prices; the bag converts the others (`PLACE:BR5`).
- VND has no smaller unit, but amounts are kept with 2 decimals (`PLACE:BR5`). A price converted to VND can therefore differ by one dong from what is shown. It cannot happen in the sample, where every price is a whole number of VND.
- BR4 holds for the sample colours. Whoever replaces them checks the contrast again.
