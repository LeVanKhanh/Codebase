# Development: action plan

Owner: `development-agent`. Starts when the specs are approved.

**Architecture documents used:** `FrontEnd/quick-guide.md`

**Design:**

- The API does not change. The list of products finds a part of a SKU, so the client looks for the product with exactly the SKU, on every page of the answer until it is there.
- The picture of a product, with its drawing and "Out of stock", is a component of its own now. The card on the menu and Home share it, so `MENU:BR3` and `HOME:BR6` cannot drift apart.
- The text of the opening lies on the dark background of the menu, 82 % opaque and as wide as the text. So it can be read on any picture, and the picture comes out beside it. Below the picture is the same colour, so the text can be read before the picture is there.

## Rule to code

Paths start at `src/TpdTemplate.Client/src/`.

| Rule | Enforced in | Refusal code | State |
|---|---|---|---|
| `HOME:BR1`, `NAV:BR1` | `app/router.ts`: was so already; `app/HomePage.vue` | | done |
| `HOME:BR2`, `BR3`, `BR9`, `BR10` | `app/HomePage.vue` | | done |
| `HOME:BR4` | `features/products/api.ts`: `getProductBySku`; `ProductOfToday.vue`; `shared/language/language.ts`: `shopTextInSentence` | | done |
| `HOME:BR5`, `BR6` | `features/products/ProductPicture.vue`, `ProductOfToday.vue` | | done |
| `HOME:BR7` | `app/HomePage.vue`: no SKU, or the answer is null | | done |
| `HOME:BR8` | `features/products/ProductOfToday.vue` | | done |
| `HOME:BR11` | `app/HomePage.vue`, `ProductOfToday.vue`; the focus ring of every button: `../vite.config.ts` | | done |
| `SHOP:BR1`, `BR2` | `shared/shop/shop.ts`: `sloganIntro`, `slogan`, `productOfToday`, `message` | | done |

## Steps, in build order

| # | Layer or part | Files to add or change | State |
|---|---|---|---|
| 1 | The shop and the texts | `shared/shop/shop.ts`, `shared/language/texts/` | done |
| 2 | Reading one product | `features/products/api.ts`, `queries.ts` | done |
| 3 | The blocks and the page | `ProductPicture.vue`, `ProductOfToday.vue` with stories, `ProductCard.vue`, `HomePage.vue` | done |
| 4 | Guides | `shared/shop/README.md`, the README of the client | done |

## Also needed

- **Schema or data:** none
- **Settings and permissions:** none
- **Parts no agent owns:** none

## Contract for the tests

- The heading of Home (`h1`) is the slogan, no longer "Home". The tab still says "Home".
- "Coffee of today" and "Message of the morning" are regions with these names. While the product is loading its region has `aria-busy="true"`.
- `shop.productOfToday`, `slogan`, `sloganIntro` and `message` can be changed in a test before the site is opened.
- `/products` now has two links on Home besides the one in the menu.

## Result

Build, type check, lint and the build of Storybook are clean (2026-12-31). The API and the database are not touched, so the .NET tests were not run again.

Looked at in a browser: 1360, 1024, 768, 700 and 375 pixels, light and dark, English and Vietnamese; sold out, without price and picture, loading and failed in Storybook. Two things
were changed after that: a faint line where two dark layers met in the opening, and a line of the poem that left one word alone on a phone. The review found that line again at 1024 pixels; the text now follows the width of its block, seen at 375, 690, 1024 and 1360 pixels.
