# Development: action plan

Owner: `development-agent`. Starts when the specs are approved.

**Architecture documents used:** `FrontEnd/quick-guide.md`. The change is in the web client only (`src/TpdTemplate.Client/src/`); the paths below start there.

**Design:** no library for translations. The site needs texts with values in them, one fallback and one choice: a small module, `shared/language/`, holds that. It is a module and not a store,
because the router and the schemas of the forms need texts outside a component.

## Rule to code

| Rule | Enforced in | Refusal code | State |
|---|---|---|---|
| `LANG:BR1`, `SHOP:BR1`, `SHOP:BR2` | `shared/shop/shop.ts` (`languages`, the first is the main one; a value per language), `shopText` in `shared/language/language.ts` | | done |
| `LANG:BR2` | `shared/language/texts/`, `t` in every component; Nuxt UI's own texts through `:locale` in `app/App.vue` | | done |
| `LANG:BR3`, `NAV:BR6`, `SIGNIN:BR7` | `shared/ui/LanguageSwitch.vue`, in `app/App.vue` and `features/auth/SignInPage.vue` | | done |
| `LANG:BR4` | `t` reads the language each time; `shared/language/useFormLanguage.ts` for the messages on fields; the title of the tab in `app/App.vue` | | done |
| `LANG:BR5`, `LANG:BR6` | `firstLanguage`, `chooseLanguage` in `shared/language/language.ts` | | done |
| `LANG:BR7` | `t` and `shopText` in `shared/language/language.ts` | | done |
| `LANG:BR8` | `shared/format.ts` | | done |
| `LANG:BR9` | `refusalText` in `shared/language/language.ts`, `shared/ui/ErrorAlert.vue`, `refusals` in `shared/language/texts/vi.ts` | the 13 codes of the spec, as the type `RefusalCode` | done |
| `LANG:BR10` | `features/customers/api.ts`, `features/products/api.ts` | | done |
| `LANG:BR11` | `shared/api/apiError.ts` (an empty message means: no reason given), `shared/ui/ErrorAlert.vue` | | done |
| `LANG:BR12` | `app/App.vue` | | done |
| `LANG:BR13` | `shared/ui/LanguageSwitch.vue` | | done |
| `LANG:BR14` | `features/orders/OrdersPage.vue`, `features/products/ProductTable.vue`: cells wrap on a phone | | done |
| `LANG:BR15` | `shared/language/texts/index.ts`; the steps are in `shared/shop/README.md` | | done |

## Steps, in build order

| # | Layer or part | Files to add or change | State |
|---|---|---|---|
| 1 | Language core and texts | `shared/language/`, `shared/shop/shop.ts`, `shared/format.ts` | done |
| 2 | Failures | `shared/api/apiError.ts`, `shared/ui/ErrorAlert.vue` | done |
| 3 | The switch | `shared/ui/LanguageSwitch.vue`, `app/App.vue`, `features/auth/SignInPage.vue` | done |
| 4 | Every text of the pages | `app/`, `features/` | done |
| 5 | Guides | `shared/shop/README.md`, the README of the client | done |

## Also needed

- **Schema or data:** none
- **Settings and permissions:** none
- **Parts no agent owns:** the front-end quick guide belongs to a person. Proposed for its §3, not added:

  > **Texts**
  > - No text directly in a component: add it to `shared/language/texts/en.ts` and to each other language, and show it with `t('…')`. Never keep the result of `t` in a constant: use it in the
  >   template or in a `computed`.
  > - A page that can receive another error code adds it to `RefusalCode`, with its text in each other language.
  > - A form on a page calls `useFormLanguage`, so that messages already on its fields change with the language.
  > - Write numbers, amounts and dates with `shared/format.ts`.

## Contract for the tests

- `shared/language/language.ts`: `language` (read only), `startLanguage()`, `chooseLanguage(code)`, `offeredLanguages()`, `languageName(code)`, `t(key, values?)`, `shopText(text)`,
  `refusalText(code, values)`. The language is shared by the whole module: a test that changes it sets it back.
- Mounting `App.vue` starts a visit: it reads `localStorage['tpdtemplate.language']`, then `navigator.languages`, then the first of `shop.languages`. jsdom's browser is `en-US`.
- `shop.languages`, `shop.welcomeText`, `shop.productsName` and `shop.bagName` can be changed in a test. A plain text counts for all languages.
- The switch: a button "Change language", in Vietnamese `language.change` of `vi.ts`, with items of role `menuitemcheckbox` "English" and "Tiếng Việt". It reads the offered languages when it is mounted.
- `ApiError.message` is empty when the API gave no reason. `ErrorAlert` then writes the text.
- Headings of a refusal, with a reason or without: 403 "Not allowed", 404 "Not found", 409 "Changed in the meantime", other 4xx "Not possible". 5xx with a reason "Not available right now",
  without "Something went wrong"; no answer "No connection".
- In English the text of a refusal is the one of the API, unchanged. In Vietnamese a refusal whose text needs a value that the API did not give shows the API's text.

## Result

2026-12-30, on `cfb279a`:

- `vitest run`: 110 of 110 passed, none changed. `vue-tsc --build`: 0 errors. `eslint . --max-warnings 0`: 0 problems. `vite build`: succeeded.
- Playwright in Edge, on a copy of the client with the same source: 42 of 42 passed, none changed.
- Looked at in the browser in Vietnamese, at 375 × 667 and 1280 × 800: each page, the sign-in page, the menu, the dialog for the stock, refusals. In English at 375 × 667: the sign-in page, products,
  an order and the orders. No text of the site is outside the screen or cut off.
- Tried by hand-written scripts that are not kept: a French browser, a remembered choice, a remembered language that is not offered, one language, Vietnamese as the main one, a missing
  text, no connection.

**Found on the way and solved:** the table of orders did not fit a phone, in English neither. The Vietnamese message for the stock says "10000" without a separator, because the field reads
"10.000" as 10.

**Not verified**

- The real Google button in Vietnamese. It gets `locale: 'vi'` and is drawn again on a change, which a stand-in confirmed. Google's page documents the option with "zh_CN" as its only
  example, and does not say whether a button may be drawn twice in one place.
- Whether the Vietnamese texts sound right: a person reads them (`texts/vi.ts`).

**Open points**

- There are no automated tests for the new rules yet: `testing-agent` and `unit-test-agent`.
- A field message that comes from the API itself has no code and stays in English (`LANG:BR9`). The forms check the same limits first, so it is rare.
- The specs still say "to be created" under Code Files: `manage-specs-agent` fills in `shared/language/` when the feature is closed.
