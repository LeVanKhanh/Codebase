# Feature: Read articles by topic

## Spec Links
- **Source Feature:** `feature-articles`
- **Depends on:** [`home-page-specs.md`](../Home/home-page-specs.md) (the newest articles and the suggested book, which lead here) · [`shop-identity-specs.md`](../Shop/shop-identity-specs.md) (topics, colours and font) · [`app-navigation-specs.md`](../Navigation/app-navigation-specs.md) (the item in the menu, and where a page starts) · [`site-language-specs.md`](../Languages/site-language-specs.md) (texts and dates) · [`product-menu-specs.md`](../Products/product-menu-specs.md) (the drawing in place of a picture)
- **Citation prefix:** `ART:` · **Scenario-id prefix:** `ART_ANY_PAG`
- **Last synced:** 2026-12-31

"Articles", with a capital, is the page with all of them. An article is something to read; a product is never called one here. The texts quoted here are the English ones (`LANG:BR2`), except those of the articles themselves (BR10).

## User Stories History (PO input)

| ID | Title | Summary (Purpose & Expectation) | Status | Date |
|---|---|---|---|---|
| `feature-articles` | Something to read | Whoever visits the site finds something to read about coffee, books and small things of the day, by topic, and can send an article to somebody else | Active | 2026-12-31 |

## Persona
- **Visitor**, not signed in: looks for something to read, or follows a link that somebody sent.
- **Signed-in user**, administrators included: sees the same pages.
- **Shop owner**, who takes the site over: writes the articles in the source of the site, not on a screen.

**Goal:** Give people a reason to stay a while, and to come back.

## Business Rules (PO input)
- **BR1:** Everybody can open Articles and every article, signed in or not, and sees the same content there. The item "Articles" of the menu and the button "Read articles" on Home lead to Articles. The item stands out on Articles and on the page of an article.
- **BR2:** An article has a title, one topic of the shop, a date, an opening sentence or two, a text, and a picture with its description or the cover of a book. It is written in one language, and says in which.
- **BR3:** Every article has an address of its own, which the owner sets with it: whoever opens that address sees the article. It does not change when the title does. An address that no article has shows the page "Page not found".
- **BR4:** Articles shows every article, the newest first. Articles of the same date are in the order of their titles.
- **BR5:** Each article is a card with its picture or cover, its topic, its reading time, its title, its opening and a link "Read on", which leads to the article. The cards are below each other. On a screen of 570 pixels or more the picture is on the left of the text, on a narrower one above it.
- **BR6:** The topics are a row of buttons above the cards: "All" first, then the topics in the order of the shop. A topic without an article has no button. One button is always chosen and stands out, not by its colour alone, and only the articles of that topic are shown.
- **BR7:** The chosen topic is in the address of Articles: a link, a reload and the Back button show the same articles. An address with a topic that has no button counts as "All". Choosing a topic does not move the page.
- **BR8:** The reading time is the number of words of the title, the opening and the text, at 200 words a minute, in whole minutes, rounded up. It is worked out, not typed.
- **BR9:** The page of an article has its topic, its title, its date, its reading time, its picture or cover, its opening and its text, and a link "All articles", which leads to Articles with "All" chosen. The title is the heading of the page, and is in the title of the browser tab.
- **BR10:** The title, the opening, the text and the description of the picture stay in the language they were written in, whatever the language of the site is, and the browser and screen readers are told which one that is. The topic, the date and the reading time are in the language of the site.
- **BR11:** The text of an article can have paragraphs, headings, lists, quotes, links, and words in bold or italics. Anything else in it, such as HTML, is shown as it was typed and never carried out.
- **BR12:** The site brings the articles and their pictures itself: opening Articles or an article asks no other site for anything. A link in an article to another site opens it in a new tab.
- **BR13:** The cover of a book is drawn in the colours of the site, with the title and the author that the article gives, so no picture of a real cover is needed. When a picture cannot be loaded, the drawing of `MENU:BR3` has its place, never an empty or broken one.
- **BR14:** When the shop has no article, nothing leads to Articles: the menu has no item for it, and Home has neither the button nor the articles. Whoever opens its address reads that there is no article yet.
- **BR15:** An article that lacks something BR2 asks for, or has both a picture and the cover of a book, a line at the top of its file that is not known, a topic that the shop does not have, a date that does not exist, or an address that another article has, stops the build of the site. The message names the article and what is wrong with it.
- **BR16:** Every text is easy to read in light and in dark mode: its contrast is at least 4.5 to 1. Everything can be reached and used with the keyboard, and every button, the links "Read on" and "All articles" included, can be touched on an area of at least 44 × 44 pixels. On a screen that is 375 pixels wide or more, every text is shown whole and the page does not move sideways.

## Target (Dev input)
- **API:** none. The articles are part of the web client.
- **Handler:** none. Pages `/articles` and `/articles/<address of the article>` of the web client, open to everybody

## Code Files (Dev input Context)
- **Pages, cards and topics:** `src/TpdTemplate.Client/src/features/articles/` · `src/TpdTemplate.Client/src/shared/ui/ChoiceButtons.vue` · `src/TpdTemplate.Client/src/shared/ui/PictureOrDrawing.vue`
- **The articles, one file each, and their pictures:** `src/TpdTemplate.Client/src/shared/shop/articles/`; how to write one is in `src/TpdTemplate.Client/src/shared/shop/README.md`
- **Reading and checking them in the build:** `src/TpdTemplate.Client/build/` · `src/TpdTemplate.Client/vite.config.ts`
- **Topics:** `src/TpdTemplate.Client/src/shared/shop/shop.ts`
- **Addresses of the pages:** `src/TpdTemplate.Client/src/app/router.ts`
- **Item in the menu:** `src/TpdTemplate.Client/src/app/AppMenu.vue`
- **Texts:** `src/TpdTemplate.Client/src/shared/language/texts/`
- **Tests:** `src/TpdTemplate.Client/src/app/site-tests/articles.test.ts` · `src/TpdTemplate.Client/build/articles.test.ts` · `src/TpdTemplate.Client/e2e/articles.spec.ts`

## Domain Dependencies
None.

## External Systems (Dev input)
None.

## Inputs (Dev input)
Nothing is typed on the page. The owner writes each article in a file of its own:

- **Address:** lower-case letters without accents, digits and hyphens, required, unique - the last part of the address of the page
- **Title:** text, required
- **Topic:** one of the topics of `SHOP:`, *Inputs*, required
- **Date:** a day, required - when it was published. It gives the order, and hides nothing
- **Language:** a short code such as `vi`, required
- **Opening:** one or two sentences, required - on the card, and at the start of the article
- **Picture:** a file name, with a description, or **cover:** the title and the author on the book; one of the two is required
- **Text:** Markdown, required

### The sample articles

By the requester, all in Vietnamese. Each has the opening and two paragraphs, together 76 to 105 words with the title, so all have a reading time of 1 minute.

| Address | Title | Topic | Date | Picture or cover |
|---|---|---|---|---|
| `ca-phe-sua-da` | "Có gì trong một ly cà phê sữa đá?" | Coffee | 2026-12-31 | the picture of "Cà phê sữa đá" |
| `khu-vuon-bi-mat` | "Khu vườn bí mật và niềm vui chăm chút" | Books | 2026-12-30 | cover "The Secret Garden", "F. H. Burnett" |
| `doc-xong-mot-chuong` | "Đọc xong một chương, bạn nhớ điều gì?" | Knowledge | 2026-12-29 | the picture of "Cappuccino" |
| `ban-nho-ben-cua-so` | "Bàn nhỏ bên cửa sổ" | Essays | 2026-12-28 | the picture of the croissant |

## Output (Dev input)
None.

## Validation Rules (Dev input)
None: the pages send nothing that could be refused. What the build refuses is in BR15.

## Scenario Matrix (Tester input)

Every scenario starts from the sample shop and its sample articles, with English as the language of the site. Alice is a customer and Root an administrator.

### Happy Path Scenarios

#### ART_ANY_PAG_HP_001: Articles is open to everybody
Validates: BR1, BR4, BR5
```gherkin
Given <person> opens Articles
Then they see the four sample articles, "Có gì trong một ly cà phê sữa đá?" first and "Bàn nhỏ bên cửa sổ" last
And each has its picture or cover, its topic, "1 min read", its title, its opening and "Read on"
And the item "Articles" stands out in the menu

Examples:
  | person                 |
  | somebody not signed in |
  | Alice                  |
  | Root                   |
```

#### ART_ANY_PAG_HP_002: Reading an article
Validates: BR1, BR2, BR5, BR9
```gherkin
Given Alice, who is not signed in, is on Articles
When she uses "Read on" of "Bàn nhỏ bên cửa sổ"
Then she sees "Essays", that title as the heading, the date Dec 28, 2026, "1 min read", the picture, the opening and both paragraphs
And the browser tab has "Bàn nhỏ bên cửa sổ"
And the item "Articles" stands out in the menu
When she uses "All articles"
Then she sees Articles, with "All" chosen
```

#### ART_ANY_PAG_HP_003: Only one topic
Validates: BR6
```gherkin
Given Alice opens Articles
Then the buttons are "All", "Coffee", "Books", "Knowledge" and "Essays", in this order, and "All" is chosen
When she chooses "Books"
Then she sees only "Khu vườn bí mật và niềm vui chăm chút", and "Books" is chosen
When she chooses "All"
Then she sees the four articles again
```

#### ART_ANY_PAG_HP_004: A link that somebody sent
Validates: BR1, BR3
```gherkin
Given Alice sent Bob, who has never been on the site, the address of "Có gì trong một ly cà phê sữa đá?"
When Bob opens it
Then he sees that article, without signing in
```

### Business Rule Scenarios

#### ART_ANY_PAG_BR_001: The topic is in the address
Validates: BR7
```gherkin
Given Alice is on Articles and chose "Books"
When she <action>
Then she sees only the articles of "Books", and "Books" is chosen

Examples:
  | action                                                   |
  | loads the page again                                     |
  | opens the article and goes back in the browser           |
  | sends the address to Bob, and he opens it                |
```

#### ART_ANY_PAG_BR_002: Choosing a topic does not move the page
Validates: BR7
```gherkin
Given Alice's screen is 375 × 667 pixels, and she has gone down a little on Articles, with the topics still in view
When she chooses "Coffee"
Then the row of topics is where it was
```

#### ART_ANY_PAG_BR_003: The language of the site and that of the article
Validates: BR10
```gherkin
Given Alice reads the site in <language>
When she opens "Bàn nhỏ bên cửa sổ"
Then she sees "<topic>", "<reading time>" and "<date>"
And the title, the opening and the text are the same Vietnamese ones
And a screen reader is told that they are in Vietnamese

Examples:
  | language   | topic   | reading time | date             |
  | English    | Essays  | 1 min read   | Dec 28, 2026     |
  | Vietnamese | Tản văn | 1 phút đọc   | 28 thg 12, 2026  |
```

#### ART_ANY_PAG_BR_004: The order of the articles
Validates: BR4
```gherkin
Given the shop has the articles "Trà" of 2026-12-30, "Bánh" of 2026-12-30 and "Đá" of 2026-12-31
When Alice opens Articles
Then she sees "Đá", "Bánh" and "Trà", in this order
```

#### ART_ANY_PAG_BR_005: What a text can have
Validates: BR11
```gherkin
Given an article has a heading, a list, a quote, a word in bold and a word in italics
When Alice opens it
Then she sees each of them as such, and no sign of how it was typed
```

#### ART_ANY_PAG_BR_006: HTML is not carried out
Validates: BR11
```gherkin
Given the text of an article has "<img src=x onerror=alert(1)>" in a paragraph
When Alice opens it
Then she reads "<img src=x onerror=alert(1)>" as text, and nothing else happens
```

#### ART_ANY_PAG_BR_007: Nothing from elsewhere
Validates: BR12
```gherkin
Given an article has a link to another site
When Alice opens Articles and then that article
Then no other site was asked for anything
When she uses the link
Then the other site opens in a new tab, and the article is still open in the first one
```

#### ART_ANY_PAG_BR_008: The cover of a book
Validates: BR13
```gherkin
Given Alice opens <page>
Then the article "Khu vườn bí mật và niềm vui chăm chút" has a drawn cover with "The Secret Garden" and "F. H. Burnett"

Examples:
  | page        |
  | Articles    |
  | the article |
```

#### ART_ANY_PAG_BR_009: No article yet
Validates: BR14
```gherkin
Given the owner deleted every article, and names no suggested book
When Alice opens Home
Then neither the menu nor Home leads to Articles
When she opens the address of Articles
Then she reads that there is no article yet
```

#### ART_ANY_PAG_BR_010: An article that is not complete
Validates: BR15
```gherkin
Given the owner adds the article "tra-dao" <mistake>
When they build the site
Then the build fails, and the message names "tra-dao" and <named>

Examples:
  | mistake                                          | named     |
  | without a title                                  | the title |
  | without a text                                   | the text  |
  | without a picture and without a cover            | the picture |
  | with a picture and with a cover                  | the picture and the cover |
  | with the line "titel: Tea" at its top            | that line |
  | with the topic "Travel", which the shop does not have | the topic |
  | with the date 2026-02-30                         | the date  |
```

#### ART_ANY_PAG_BR_011: Two articles with one address
Validates: BR3, BR15
```gherkin
Given the owner adds a second article with the address "ca-phe-sua-da"
When they build the site
Then the build fails, and the message names "ca-phe-sua-da"
```

### Boundary Scenarios

#### ART_ANY_PAG_EC_001: The reading time
Validates: BR8
```gherkin
Given an article has <words> words, its title and its opening included
When Alice opens Articles
Then its card says "<reading time>"

Examples:
  | words | reading time |
  | 3     | 1 min read   |
  | 200   | 1 min read   |
  | 201   | 2 min read   |
  | 400   | 2 min read   |
```

#### ART_ANY_PAG_EC_002: Addresses that lead to nothing
Validates: BR3, BR7
```gherkin
Given Alice opens <address>
Then she sees <result>

Examples:
  | address                                          | result                                |
  | an article that does not exist                   | the page "Page not found"             |
  | Articles with the topic "travel"                 | all articles, with "All" chosen       |
```

#### ART_ANY_PAG_EC_003: A topic without an article
Validates: BR6, BR7
```gherkin
Given the owner deleted the only article of "Knowledge"
When Alice opens Articles
Then the buttons are "All", "Coffee", "Books" and "Essays"
When she opens the address of Articles with the topic "Knowledge"
Then she sees all articles, with "All" chosen
```

#### ART_ANY_PAG_EC_004: The place of the picture
Validates: BR5
```gherkin
Given Alice has a screen that is <width> pixels wide
When she opens Articles
Then the picture of each article is <place> its text

Examples:
  | width | place          |
  | 569   | above          |
  | 570   | on the left of |
```

#### ART_ANY_PAG_EC_005: A picture is missing
Validates: BR13
```gherkin
Given the picture of "Bàn nhỏ bên cửa sổ" cannot be loaded
When Alice opens <page>
Then that article has the drawing in the colours of the shop, and no broken picture

Examples:
  | page        |
  | Articles    |
  | the article |
```

#### ART_ANY_PAG_EC_006: A small phone
Validates: BR16
```gherkin
Given Alice reads the site in <language> on a screen that is 375 pixels wide
When she opens <page>
Then the page does not move sideways, and every text is shown whole
And every button, "Read on" and "All articles" can be touched on an area of at least 44 × 44 pixels

Examples:
  | language   | page        |
  | English    | Articles    |
  | Vietnamese | Articles    |
  | English    | an article  |
  | Vietnamese | an article  |
```

#### ART_ANY_PAG_EC_007: Easy to read in both modes
Validates: BR16
```gherkin
Given Alice opens <page> in <mode> mode
Then every text has a contrast of at least 4.5 to 1, that on the cover of the book included

Examples:
  | page        | mode  |
  | Articles    | light |
  | Articles    | dark  |
  | an article  | light |
  | an article  | dark  |
```

#### ART_ANY_PAG_EC_008: With the keyboard only
Validates: BR16
```gherkin
Given Alice uses only the keyboard
When she goes through Articles
Then she reaches every topic and every "Read on", in the order in which she sees them, and always sees where she is
```

### Rules without a scenario

| Rule | What is missing |
|---|---|
| BR3 | That an address stays the same when the title changes: the two are set apart from each other, so there is nothing to see on the site. Checked in the review. |

## Edge Cases
- The date hides nothing: an article with a date in the future is on the site as soon as it is in the source, before all others.
- All articles are on one page, however many there are. A shop with hundreds of them needs pages, which do not exist yet.
- Words are counted between spaces. In Vietnamese that counts syllables, so its reading times are a little longer than they would be in English.
- An article exists once, in one language. The same article in a second language is a second article.
- An article cannot be saved for later, and there is no search for articles.
- Whoever changes the address of an article breaks the links that people have. The site does not lead them to the new one.
- An article with a claim about health should name its source (idea F2). The site does not check it.
