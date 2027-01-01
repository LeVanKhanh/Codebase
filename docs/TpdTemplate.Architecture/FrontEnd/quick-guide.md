# Quick guide: change the web client

`profile:architecture-index`, `profile:code-conventions` and `profile:test-conventions` for `src/TpdTemplate.Client`. **Read this, then the one reference file nearest
to your change.** To install, run and publish it: [its README](../../../src/TpdTemplate.Client/README.md).

Vue 3 with `<script setup lang="ts">`, Nuxt UI and Tailwind CSS, Vue Query, Pinia, Zod. For what the API does, see the [back-end guide](../BackEnd/quick-guide.md).

## 1. Where it goes, and what to copy

Paths are under `src/`; `<f>` is `features/<area>`. Imports point one way: `app` → `features` → `shared`.

| I add… | Where | Copy the shape of |
|---|---|---|
| a call to the API | `<f>/api.ts`: Zod schema, inferred type, request | `orders/api.ts` |
| reading or changing server data | `<f>/queries.ts`: keys, `useQuery`, `useMutation` | `orders/queries.ts` |
| a list with filters | `<f>/<Name>sPage.vue`, `<f>/filters.ts` | `products/ProductsPage.vue`; paging only: `orders/OrdersPage.vue` |
| a detail with an action | `<f>/<Name>Page.vue` | `orders/OrderPage.vue` |
| a form | `<f>/<Verb><Name>Form.vue`, its schema in `api.ts` | `customers/RegisterCustomerForm.vue`, and §3 |
| an action for administrators only | on the page that shows the thing: `useCurrentUser().isAdmin`, passed down as a prop | `products/ProductsPage.vue` |
| a page for administrators only | also the group "Admin" in `app/AppMenu.vue`. The page asks `useCurrentUser()` itself, and shows `ErrorAlert` when nobody can tell | `settings/SiteSettingsPage.vue` |
| a form that edits existing values | keep only what the user changed, apart from what is saved, and send only that | `settings/SiteSettingsPage.vue` |
| a change whose page may be left before the answer | `useSave` reports a failure on whatever page is open by then, until the message is closed | `settings/save.ts` |
| a form in a dialog, sent once | `<f>/<Verb><Name>Modal.vue` | `products/AdjustStockModal.vue`, `useAdjustStock` |
| a list, a card or a part of a page | `<f>/<Name>.vue`: props in, events out, no request | `products/ProductList.vue`, `products/ProductCard.vue` |
| state that only the browser knows | `<f>/<name>.ts`, a Pinia setup store | `cart/cart.ts` |
| a page | also a lazy route with a `title` in `app/router.ts`, and the menu in `app/AppMenu.vue` | the `orders` route |
| something without business meaning | `shared/` | `shared/format.ts`, `shared/ui/ErrorAlert.vue` |

Build in that order: `api.ts` → `queries.ts` → components → page → route.

## 2. Rules the code does not tell you

**Data**
- Server data lives in Vue Query, browser data in Pinia. Never copy an answer into a store: the cart keeps a product only to display it.
- Every answer goes through its schema, so a changed contract fails there. A nullable field of the API is `.nullable()`, with a comment saying what null means.
- Keys start with the feature (`orderKeys.all`). A mutation returns the invalidation of **everything** it changed, in other features too: an order also changes stock.
- An expected refusal can be an answer: `getMyCustomer` returns `null` for `CUSTOMER_NOT_REGISTERED`.
- **A new store that holds something of the user is cleared in `app/userChange.ts`**, or the next person to sign in sees it.
- Filters and page number live in the URL, and are parsed with a fallback, because a URL is user input. A new filter goes back to page 1.

**Features**
- Only a page combines features. Elsewhere, import a type or the `queries` of another feature. Never import a page.

**Security**
- The API decides who may do what. Hiding a button is a courtesy, never the protection.
- A route needs a signed-in user unless its `meta` says `allowAnonymous`.
- Never `v-html`: the token is in `sessionStorage`, where injected script could read it. No secret in a `VITE_…` variable: it ends up in the browser.

**Style**
- Functions are imported explicitly; only `U…` components are automatic. `components.d.ts` is generated: commit it.
- Numbers, money and dates go through `shared/format.ts`: they follow the language, and the API sends UTC. Use the semantic classes (`text-muted`, `text-highlighted`), not fixed colours, so that dark mode works.

ESLint checks the import direction, the use of other features, direct `fetch` and `v-html`. Do not switch a rule off to pass.

## 3. What every screen owes the user

| Situation | Do |
|---|---|
| loading | `USkeleton`, or `:loading` on the table. When paging, keep the previous rows (`placeholderData`) |
| nothing found | a sentence that says so, and the next step if there is one |
| loading failed | `ErrorAlert` with `@retry`, in place of the content |
| an action failed | `ErrorAlert` next to the action; what the user typed stays |
| an action is running | `:loading` on its button, which also prevents a second click |
| an action cannot be undone by the user | ask first, in a `UModal` that names the thing and the consequence. The button names the action ("Cancel order"), not "OK" |

**Forms**
- Client validation only saves a round trip: same limits as the `Validator` of the API, with a comment naming it. The answer of the API always wins.
- Show a refusal **on its field**, with `setErrors` of the `UForm`, from `ApiError.fieldErrors`. The API names fields in Pascal case (`FullName`), the form in camel case
  (`fullName`): convert. `setErrors` silently drops a name the form does not have, so keep an `ErrorAlert` for the rest.
- Branch on `ApiError.code`, never on the message.

**Texts**
- No text directly in a component: add it to `shared/language/texts/en.ts` and to each other language, and show it with `t('…')`. Never keep the result of `t` in a
  constant, where it stays in the old language: use it in the template or in a `computed`.
- A page that can receive another error code adds it to `RefusalCode`, with its text in each other language (`LANG:BR9`).
- A form on a page calls `useFormLanguage`, so that messages already on its fields change with the language. A form in a dialog does not need it.

**Accessibility**
- Everything works with the keyboard. Every input has a `UFormField` label or an `aria-label`; an icon button has an `aria-label` that names its object
  ("Remove Lamp").
- One `h1` per page. Colour is never the only sign. Check the page at phone width.

## 4. Tests

| I prove… | Write |
|---|---|
| logic: a filter, a store, a format, the retry rule | Vitest next to the file: `products/filters.test.ts` |
| what a component emits, disables or requests | the page with route and API: `orders/OrdersPage.test.ts` |
| a feature together with the menu, signing in or other pages | the whole site: `app/site-tests/products.test.ts` |
| how each state looks | a story: `products/ProductList.stories.ts` |
| a journey that matters, against the real API | Playwright: `e2e/order.spec.ts` |

**Where a test file goes**
- **Next to the file it tests, with its name** (`HomePage.vue`, `HomePage.test.ts`), in `app`, `features`, `shared` and `build` alike. This includes
  Home, First visit and the menu: their components are in `app`, so their tests are there too, although they open the whole site.
- **In `app/site-tests/`** when it tests a feature through the whole site. It cannot be in the folder of the feature: it needs `open` of `app/testing.ts`, and a feature
  never imports from `app`. Name it after the folder of the feature (`products.test.ts`), or after the subject when it covers many (`languages.test.ts`).
- **In `e2e/`** when it needs a real browser. Use the same name as in `site-tests`: `products.spec.ts`.
- What several tests share is in the `testing.ts` of that folder: `app/testing.ts`, `features/auth/testing.ts`, `e2e/testing.ts`. `site-tests` uses that of `app`.
- **To find all tests of a feature**, read the *Tests* line of its spec. Correct that line when you add, move or rename a test file.

**How to write it**
- Find elements as a user does, by role, label or text, never by CSS class. Fake `fetch`, not your own modules: the schema is then tested too.
- Do not test again a rule the API owns; test that its refusal is **shown**.
- A test must fail when the behaviour is removed. Neither jsdom nor a story proves the layout: look at the page.

## 5. What has no example yet

`OrderPage` cancels without asking, and `RegisterCustomerForm` shows a refusal only above the form: both are older than §3, so do not copy that part. The first
feature that needs something without an example decides its shape: propose it in the plan, then add it here.

Say in the hand-over which case this guide does not cover. If it and the code disagree, the code says what exists; report the difference.
