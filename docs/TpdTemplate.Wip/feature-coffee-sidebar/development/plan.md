# Development: action plan

Owner: `development-agent`. Starts when the specs are approved.

**Architecture documents used:** the [front-end quick guide](../../../TpdTemplate.Architecture/FrontEnd/quick-guide.md). References: `App.vue`, the `orders` route,
`shared/shop/`.

## Rule to code

Paths are under `src/TpdTemplate.Client/src`. Nothing here refuses a request, so there are no refusal codes.

| Rule | Enforced in | State |
|---|---|---|
| `NAV:BR1` | `app/router.ts:18`, `app/HomePage.vue` | done |
| `NAV:BR2` | `app/App.vue:11` (`hasFrame`) | done |
| `NAV:BR3`, `BR7` | `app/AppMenu.vue:32` (groups), `:53` and `:88` (current item) | done |
| `NAV:BR4` | `app/AppMenu.vue:61`, `:65` | done |
| `NAV:BR5` | `app/AppMenuUser.vue:16`, `:49`, `:24` | done |
| `NAV:BR6`, `SHOP:BR5` | `app/App.vue:82`, `:83` | done |
| `NAV:BR8`, `BR9` | `app/App.vue:14`, `:27`, `:42` | done |
| `NAV:BR10` | the `UTooltip` and the `sr-only` texts in `app/AppMenu.vue` and `app/AppMenuUser.vue` | done |
| `NAV:BR11`, `BR15` | `app/App.vue:51` (`USlideover`), closed by `choose` | done |
| `NAV:BR12` | `app/AppMenu.vue:99` | done |
| `NAV:BR13` | `app/AppMenu.vue:89`, `shared/shop/colors.css:25` | done |
| `NAV:BR14`, `SHOP:BR3`, `BR4` | `app/AppMenu.vue:58`, `shared/shop/colors.css:24`, `:35` | done |
| `NAV:BR16` | `app/App.vue:28`, `:55` | done |
| `NAV:BR17` | `app/AppMenuUser.vue:26`; for an expired sign-in `app/router.ts:71` and `app/expiredSignIn.ts` | done |
| `SHOP:BR1`, `BR2` | `shared/shop/shop.ts:6`, `shared/shop/colors.css`, `shared/shop/README.md` | done |
| `SIGNIN:BR2`, `BR6` | `wantedPage.ts`, unchanged: it leads to `/`, which is Home now | done |

## Steps, in build order

| # | Layer or part | Files to add or change | State |
|---|---|---|---|
| 1 | identity of the shop | `shared/shop/colors.css`, `shop.ts`, `README.md` | done |
| 2 | words in pages and messages | `ProductsPage.vue`, `ProductTable.vue`, `CartPage.vue` | done |
| 3 | Home, routes and titles | `HomePage.vue`, `router.ts` | done |
| 4 | signing out and expiry | `main.ts` | done |
| 5 | menu and frame | `AppMenuUser.vue`, `AppMenu.vue`, `App.vue` | done |

## Choices

- **Own `aside` instead of `USidebar`.** On a narrow screen that component writes "closed" into the same value that remembers full or narrow (`NAV:BR9`), so a visit on a
  small window would make the sidebar narrow on a wide one. The menu of a phone is `USlideover`, which holds the keyboard and gives it back.
- **The menu carries the class `dark`**, so every component in it uses the values of dark mode, in both modes.
- **The background of the pages is `--ui-bg`**, so that fields, dialogs and lists follow. The grey of secondary texts is one shade darker in light mode: on cream the
  standard one has a contrast of only 4.1.
- **The greys are warm** (`neutral: 'stone'` in `vite.config.ts`): the standard ones look blue on cream and on dark roast.
- **An expired sign-in** ends in the guard of the router for a page that is about to open, and in `app/expiredSignIn.ts` for the page that is open: when the API refuses
  the sign-in, and whenever a navigation has ended, also one that failed. Both leave a page that everybody may open as it is, for a
  visitor, and lead to the sign-in page from any other. This happens no longer from the change of the token, which also happens when somebody signs out.

## Also needed

- **Schema or data:** none
- **Settings and permissions:** none
- **Parts no agent owns:** the front-end quick guide says that the menu is in `app/App.vue`; it will be in `app/AppMenu.vue`

## Contract for the tests

- **Components:** `app/App.vue` (frame), `app/AppMenu.vue` (prop `narrow`, event `choose`, slot `toggle`), `app/AppMenuUser.vue` (prop `narrow`, event `choose`),
  `app/HomePage.vue`. The sidebar is an `aside`, the menu of a small screen a dialog; both contain `nav[aria-label="Main"]`.
- **Names for people and tests:** buttons "Show names in the sidebar" (with `aria-expanded`), "Open navigation" and "Close navigation"; link "Sign in"; menu item
  "Sign out". The current item has `aria-current="page"`. The dot on the bag reads "not empty". The button in the list of products is "Add <product>", the message
  "<product> added".
- **Words of the shop:** `shop.productsName` and `shop.bagName`. The router reads them when it is created.
- **What the browser remembers:** `localStorage`, key `tpdtemplate.sidebar-narrow`, `true` or `false`.
- **Colours:** `--shop-menu-background`, `--shop-icon-home`, `--shop-icon-products`, `--shop-icon-bag`, `--shop-icon-orders`, `--shop-background`.
- **Route:** `/`, name `home`, open to everybody. Choosing "Sign out" leads there; the reaction to an expired sign-in is in `router.ts` and
  `expiredSignIn.ts`, whose `handleExpiredSignIn(router)` returns what `main.ts` passes on as `onUnauthorized`.

## Result

2026-12-27, on the working tree:

- type check, lint (`--max-warnings 0`) and build: exit code 0
- Seen in the browser with a user and with a visitor: 1280, 1024, 1023 and 375 pixels, light and dark. The menu of the small screen closes with Escape, a tap beside it, a
  choice and the choice of the current page; Escape returns the focus to its button. The narrow sidebar is remembered after signing out. "Sign out" leads to Home; an
  answer 401 leads to the sign-in page with the page to return to. Items are 48 pixels high.
- Not seen: reduced motion, and a screen reader.
- After the first review: `features/cart/cart.ts` counts a line with an empty quantity as no units (`NAV:BR12`); the menu on the name is dark in both modes; fixed colours
  became semantic classes; `app/AppMenu.stories.ts` shows the states of the menu. Type check, lint, build and Storybook build: exit code 0.
- M1, with the keyboard only, on a wide screen (full and narrow) and on a phone: everything can be reached, the focus can be seen, an open menu on a phone keeps it, and
  signing out works. Once, the menu on the name was still open a second after Escape; five more tries closed it, and the cause is not known.
- For a person: the row "a page" of the front-end quick guide still names `app/App.vue` for the menu.
