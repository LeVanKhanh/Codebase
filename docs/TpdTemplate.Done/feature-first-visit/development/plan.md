# Development: action plan

Owner: `development-agent`. Starts when the specs are approved.

**Architecture documents used:** `FrontEnd/quick-guide.md`

**Design:**

- The API does not change. Everything the page says comes from `shop.ts` and the texts of the site.
- `pond.ts` draws and moves the fish on a canvas and knows nothing of Vue. `FishPond.vue` connects it to the page: touch, keys, size, less motion. The pond rests while nobody can see it.
- Without a canvas there is still the picture of the pond, and the rest of the page works.
- "Open now" compares the clock at the shop, from the browser's own data on time zones, with the hours. The page looks at the clock every ten seconds.
- **For the whole site:** the router now starts another page at its top, and Back returns to where one was. Before, leaving a long page by the menu landed in the middle of the next one. A filter or a page number still leaves the place alone.

## Rule to code

Paths start at `src/TpdTemplate.Client/src/`.

| Rule | Enforced in | Refusal code | State |
|---|---|---|---|
| `VISIT:BR1` | `app/router.ts`, `app/HomePage.vue` | | done |
| `VISIT:BR2`, `BR6`, `BR7`, `BR8`, `BR9` | `app/FirstVisitPage.vue` | | done |
| `VISIT:BR3`, `BR5` | `app/pond.ts`, `app/FishPond.vue` | | done |
| `VISIT:BR4` | `app/FishPond.vue` | | done |
| `VISIT:BR10` | `app/openingHours.ts`; `shared/format.ts`: `formatTime`, `minutesOfDay` | | done |
| `VISIT:BR11` | the pictures are files of the site; the map is only a link | | done |
| `VISIT:BR12`, `BR13` | `app/FirstVisitPage.vue`, `app/FishPond.vue` | | done |
| `HOME:BR3` | `app/HomePage.vue` | | done |
| `NAV:BR18` | `app/router.ts`: `scrollBehavior`; the products page goes to the top of its list by itself | | done |
| `SHOP:BR1`, `BR2` | `shared/shop/shop.ts`: `pondPicture`, `corners`, `steps`, `address`, `openingHours`, `phone`, `map` | | done |

## Steps, in build order

| # | Layer or part | Files to add or change | State |
|---|---|---|---|
| 1 | The shop, its pictures and the texts | `shared/shop/shop.ts`, `shared/shop/first-visit/`, `shared/language/texts/` | done |
| 2 | Times | `shared/format.ts`, `app/openingHours.ts` | done |
| 3 | The pond | `app/pond.ts`, `app/FishPond.vue` | done |
| 4 | The page and the way to it | `app/FirstVisitPage.vue`, `app/router.ts`, `app/HomePage.vue` | done |
| 5 | Guide | `shared/shop/README.md` | done |

## Also needed

- **Schema or data:** none
- **Settings and permissions:** none
- **Parts no agent owns:** none

## Contract for the tests

- The four blocks are regions, each named by its heading. The heading of the page (`h1`) is "Watch the fish"; the tab says "First visit".
- The pond is a button named "A pond with a shoal of fish: drop food". Food has the colour `#ffca64`, which nothing else in the pond has over an area.
- `shop` can be changed in a test before the site is opened. The page reads the clock with `Date`, so a test can set it.

## Result

Type check, lint and build are clean (2026-12-31). The API and the database are not touched. The four pictures came with 3.3 MB and have 570 kB now. The code of the page is 13 kB and is loaded only with it.

Looked at in a browser: First visit at 1360 pixels in light and in dark mode, at 768 pixels in light mode, and at 375 pixels in both; feeding the fish; Home at 375 pixels.

Corrected after the review of `137004f`, 2026-12-31:

- A screen reader hears the numbers of the steps, and takes the steps and the corners for lists.
- A click without a place, as assistive technology sends it, drops the food in the middle instead of in a corner.
- The picture of the pond has the place of the design, 43 % from the left. It had been 43 % from the top, seen on a phone. The guide was right.
- The fish stay sharp when the window moves to a sharper screen.
- A time with a typing error, such as `7.00`, is refused by the type check, so by the build. In the dev server the page would still break.
- The guides: every text with `en` and `vi` needs a new language, how to write a phone number, closing at midnight, and what the folder of the shop holds.
