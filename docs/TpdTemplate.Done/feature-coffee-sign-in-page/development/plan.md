# Development: action plan

Owner: `development-agent`. Specs approved at the commit named in the [feature page](../README.md).

**Architecture documents used:** [front-end quick guide](../../../TpdTemplate.Architecture/FrontEnd/quick-guide.md). **Reference code:** `SignInPage.vue`,
`router.ts`, `App.vue`, and the colour plugin of Nuxt UI.

Files are under `src/TpdTemplate.Client`.

## Rule to code

| Rule | Enforced in | Refusal code | State |
|---|---|---|---|
| `SHOP:BR1`, `BR2` | `src/shared/shop/shop.ts` (name, welcome text, picture), `src/shared/shop/colors.css` (colours) | | done |
| `SHOP:BR3` | `vite.config.ts:32` and `colors.css`; links and accents: `App.vue`, `OrdersPage.vue`, `OrderPage.vue`, `ProductsPage.vue`, `AdjustStockModal.vue` | | done |
| `SHOP:BR4` | the values in `colors.css`; `vite.config.ts:35`, a darker hover shade for the main button | | done |
| `SHOP:BR5` | `App.vue:27`, `router.ts:69`, `vite.config.ts:14` (the title before the router starts), `SignInPage.vue` | | done |
| `SHOP:BR6` | `src/shared/shop/README.md`: source and licence of the picture | | done |
| `SIGNIN:BR1`, `VR1` | existing: `GoogleSignInButton.vue` | | done |
| `SIGNIN:BR2`, `BR3` | `router.ts:65` sends to sign-in; `wantedPage.ts:9` accepts a path of this site only | | done |
| `SIGNIN:BR4` | existing: `session.ts` | | done |
| `SIGNIN:BR5` | `SignInPage.vue:10` loads `DevelopmentSignInForm.vue` in development only | | done |
| `SIGNIN:BR6` | `router.ts:64` | | done |
| `SIGNIN:BR7`, `BR8` | `SignInPage.vue:26`; `App.vue:14` leaves the menu out on a page with `fullPage` | | done |
| `SIGNIN:BR9` | standard buttons and fields; the picture has an empty `alt` | | done |
| `SIGNIN:VR2` | `SignInPage.vue:48` | | done |
| `SIGNIN:VR3`, `VR4` | `DevelopmentSignInForm.vue:13` | | done |

## Steps, in build order

| # | Layer or part | Files to add or change | State |
|---|---|---|---|
| 1 | Identity of the shop | `src/shared/shop/shop.ts`, `colors.css`, `picture.webp`, `README.md` (new) | done |
| 2 | Colours and title | `vite.config.ts`, `tsconfig.node.json`, `index.html`, `src/app/main.css` | done |
| 3 | Access and frame | `src/features/auth/wantedPage.ts` (new), `src/app/router.ts`, `src/app/App.vue` | done |
| 4 | Page | `SignInPage.vue`, `DevelopmentSignInForm.vue` (new), `GoogleSignInButton.vue`; `components.d.ts` (generated) | done |
| 5 | Links and accents | `OrdersPage.vue`, `OrderPage.vue`, `ProductsPage.vue`, `AdjustStockModal.vue` | done |
| 6 | Guide | the `README.md` of the client | done |

## Decisions

- **The details of the shop are in `src/shared/shop/`**, because both the header (`app`) and the sign-in page (`features`) need them.
- **The development form is a file of its own.** Before, a production build hid it but still contained its code; `SIGNIN:BR5` says it is not part of it.
- **Only the shades 400 and 500 of a colour are chosen**, for dark and for light mode. Nuxt UI wants eleven; the others are calculated from these two.
- **No header until the first page is known**, or it would flash before the sign-in page appears.

## Also needed

- **Schema or data:** none
- **Settings and permissions:** none
- **Parts no agent owns:** none

## Contract for the tests

| | |
|---|---|
| Details of the shop | `shop` in `@/shared/shop/shop`: `{ name, welcomeText, picture }`, all text |
| Wanted page | `wantedPage({ query })` in `@/features/auth/wantedPage` → a path; `/` when `redirect` is missing, given twice, or not a path of this site |
| Router | `createAppRouter(history?)`: a visitor who is not signed in → `sign-in` with `query.redirect`; signed in and opening `sign-in` → the wanted page. `meta.fullPage` is true for `sign-in` only. The tab title is `<page> · <name>` |
| `SignInPage.vue` | no props. Heading "Sign in", the name, the welcome text. Reads `import.meta.env.DEV` once, when the file is loaded, and `VITE_GOOGLE_CLIENT_ID` when the page is shown |
| `DevelopmentSignInForm.vue` | loaded asynchronously: wait for it. Emits `signedIn` with the token; fields "E-mail", "Name", "Administrator", button "Sign in" |
| `GoogleSignInButton.vue` | unchanged: prop `clientId`, emits `signedIn` with the token |

## Result

2026-12-26, on this tree:

| Check | Result |
|---|---|
| ESLint, type check, `vite build` | clean; built |
| `vitest run` | the 39 tests that existed before pass; for the new ones see [testing](../testing/plan.md) |
| Production build | no trace of the development form; the tab says "Coffee Shop"; without a client id: "No sign-in provider is configured yet." |
| Layout in a browser | two halves at 1440 and 1024 pixels, a banner at 1023 and 375. At 375 × 667 the Google button is visible and nothing scrolls. Light and dark |
| Contrast, measured | sign-in page (light), products (light and dark), cart (dark): no text below 4.5. Main button 7.4 |
| Signing in and out | back on the wanted page; already signed in → orders or products; `https://example.org` and `//example.org` → products; after signing out the sign-in page, without a menu |

**Open points**

- **Not run:** a real sign-in with Google: it needs a client id.
- The background and grey tones of Nuxt UI are bluish. In dark mode the app is navy, next to wood and green. `stone` as neutral colour would be warmer; no rule asks for it.
- For the owner of the front-end quick guide: §1 has no row for the details of the shop (`shared/shop/`) or for `meta.fullPage`.
- On a wide screen the page does not scroll when the window is at least about 620 pixels high with the development form, or 450 with the Google button only
  (lower was not tried). No rule says this.
