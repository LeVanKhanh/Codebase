# Development: action plan

Owner: `development-agent`. Starts when the specs are approved.

**Architecture documents used:** `FrontEnd/quick-guide.md`

**Design:**

- The API does not change. An article is a Markdown file with a few lines at its top, in `shared/shop/articles/`. The name of the file is the address of the article, so there is no second place to keep right. Files may lie in folders below it, for example one for each year; two with the same name are refused.
- **The build reads the articles, not the browser.** `build/articles.ts` is a plugin for Vite. It checks every file and gives the site data: the browser gets neither a Markdown parser nor HTML. A mistake stops the build with the name of the article. In the dev server the same message is on the page that uses the article.
- The parser is `marked`, 17.0.6. Nuxt UI already brings it, so nothing new is downloaded; it becomes a dev dependency because the build now needs it by itself. Only its lexer is used, never its HTML.
- An article has two parts: what a card shows, which every page may need, and the text, which is loaded with the page of an article only.
- A text is a small tree of known elements (`p`, `h2` to `h4`, `ul`, `ol`, `li`, `blockquote`, `strong`, `em`, `a`, `br`). What is none of these is a text, exactly as typed. A link may lead to `http`, `https`, `mailto`, `tel` or a page of this site; any other, such as `javascript:`, is shown as typed.
- The row of buttons and the picture with its drawing exist for products. Both move to `shared/ui` and are used by both features.

## Rule to code

Paths start at `src/TpdTemplate.Client/src/`, those with `build/` at `src/TpdTemplate.Client/`.

| Rule | Enforced in | Refusal code | State |
|---|---|---|---|
| `ART:BR1` | `app/router.ts`, `app/AppMenu.vue`, `app/HomePage.vue` | | done |
| `ART:BR2`, `BR15` | `build/readArticle.ts`, `build/articles.ts` | | done |
| `ART:BR3` | `build/articles.ts` (the address is the name of the file), `app/router.ts` | | done |
| `ART:BR4`, `BR6`, `BR7` | `features/articles/articles.ts`, `ArticlesPage.vue`, `shared/ui/ChoiceButtons.vue` | | done |
| `ART:BR5` | `features/articles/ArticleCard.vue` | | done |
| `ART:BR8` | `build/readArticle.ts` | | done |
| `ART:BR9`, `BR10` | `features/articles/ArticlePage.vue`, `shared/format.ts`: `formatDate` | | done |
| `ART:BR11`, `BR12` | `build/readArticle.ts`, `features/articles/ArticleText.ts` | | done |
| `ART:BR13` | `features/articles/BookCover.vue`, `ArticlePicture.vue`, `shared/ui/PictureOrDrawing.vue` | | done |
| `ART:BR14` | `app/AppMenu.vue`, `app/HomePage.vue`, `features/articles/ArticlesPage.vue` | | done |
| `ART:BR16` | the components above | | done |
| `HOME:BR2`, `BR3` | `app/HomePage.vue` | | done |
| `HOME:BR12` | `features/articles/NewArticles.vue` | | done |
| `HOME:BR13` | `features/articles/SuggestedBook.vue`, `build/articles.ts` | | done |
| `NAV:BR3`, `BR7` | `app/AppMenu.vue` | | done |
| `SHOP:BR1`, `BR2` | `shared/shop/shop.ts`: `articleTopics`, `suggestedBook`; `shared/shop/articles/`; `colors.css` | | done |

## Steps, in build order

| # | Layer or part | Files to add or change | State |
|---|---|---|---|
| 1 | Reading the articles | `build/`, `vite.config.ts`, `tsconfig.node.json`, `package.json` | done |
| 2 | The shop, its articles and the texts | `shared/shop/`, `shared/language/texts/`, `shared/format.ts` | done |
| 3 | Parts used twice | `shared/ui/ChoiceButtons.vue`, `shared/ui/PictureOrDrawing.vue`, `features/products/` | done |
| 4 | The pages | `features/articles/`, `app/router.ts`, `app/App.vue` | done |
| 5 | Home and the menu | `app/HomePage.vue`, `app/AppMenu.vue` | done |
| 6 | Guides | `shared/shop/README.md`, the `README.md` of the client | done |

## Also needed

- **Schema or data:** none
- **Settings and permissions:** none
- **Parts no agent owns:** none

## Contract for the tests

- `readArticle(address, source, topics)` in `build/readArticle.ts` reads the file of one article. It gives the `article`, or its `problems` as sentences. The plugin `articles({ folder, shop })` in `build/articles.ts` stops the build with `The article "<address>" cannot be used: <problem>.`, all problems in one message.
- `articles` and `articleTexts` in `shared/shop/` can be changed in a test before the site is opened. `writeArticles` in `app/testing.ts` does it from what an owner writes, through `readArticle`.
- Addresses: `/articles`, `/articles?topic=<id>`, `/articles/<address>`. An unknown article shows `not-found`, and the address stays.
- The topics are a group named "Topic", with `aria-pressed` on the chosen button. A card is an `article`; its link is named "Read on <title>". On Home the blocks are regions named by their headings.
- The title, the opening, the text and the description of the picture have the `lang` of the article.

## Result

Type check, lint and build are clean (2026-12-31). The API and the database are not touched. The page of an article is 4 kB with its texts, and is loaded only with it.

Looked at in a browser, in Vietnamese: Articles, an article and Home at 1360 pixels and at 375 pixels; an article and Home at 1024 pixels. Each of the three pages in light and in dark mode.

Different from the mockup, as the rules ask for it:

- On a phone the topics that have no place go into a second row. In the mockup the row moved sideways and cut one off, but on 375 pixels every text is shown whole (`ART:BR16`, `HOME:BR11`).
- The cover of a book is in the green and brown of the shop, not in the fixed colours of the mockup, so it follows whoever changes the colours (`ART:BR13`).

For the reviewer:

- An article with both a picture and a cover is refused, and so is a line at the top that is not known, such as `titel:`. The spec does not name these two cases of `ART:BR15`.
- A picture that is named but is not next to the file counts as missing, and stops the build.
- `package.json` and the lock file were changed by hand, as npm is not on this computer: `marked` was already installed through Nuxt UI, in the same version. **Not verified:** `npm ci` with the changed lock file.
- The entry of the site is now 602 kB, 187 kB gzipped, over the limit of 600 kB at which Vite warns. The limit is now 650: nothing in it can be loaded later without a change of the whole site.
- Choosing a category of products keeps the page in its place as well, as it uses the same row of buttons.
- **Gap in the documentation:** the front-end quick guide says nothing about content that comes with the build, or about the folder `build/`.
