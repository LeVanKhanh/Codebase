# Testing: action plan

Owner: `testing-agent` plans; `unit-test-agent` fills in the automated tests. The steps of a scenario live in the Scenario Matrix of its spec. This plan only
says how each one is proven.

## Planned test cases

*Web*: Vitest with the whole client mounted, in `src/app/languages.test.ts` unless another file is named. jsdom has no layout, so everything about size and place is *browser*:
Playwright, `e2e/`.

Two ways to judge a text, so that somebody may still improve the wording: a text is "in Vietnamese" when it has letters that only Vietnamese has, and a page is translated when no text on it is the
same in English and in Vietnamese, except what people entered.

| Scenario id | Title | Validates | Proven by | State |
|---|---|---|---|---|
| `LNG_ANY_SIT_HP_001` | Changing the language | `LANG:BR1`, `BR3`, `BR4` | web | passed |
| `LNG_ANY_SIT_HP_002` | The whole site is translated | `LANG:BR2` | web | passed |
| `LNG_ANY_SIT_HP_003` | The first visit | `LANG:BR5` | web | passed |
| `LNG_ANY_SIT_HP_004` | Dates, numbers and amounts | `LANG:BR8` | web | passed |
| `LNG_ANY_SIT_BR_001` | On every page, for everybody | `LANG:BR3` | web | passed |
| `LNG_ANY_SIT_BR_002` | Nothing is lost | `LANG:BR4` | web | passed |
| `LNG_ANY_SIT_BR_003` | A message that is already there | `LANG:BR4`, `BR10` | web | passed |
| `LNG_ANY_SIT_BR_004` | The choice is remembered | `LANG:BR6` | web | passed |
| `LNG_ANY_SIT_BR_005` | A remembered language that is gone | `LANG:BR6` | web | passed |
| `LNG_ANY_SIT_BR_006` | A text without a translation | `LANG:BR7` | web | passed |
| `LNG_ANY_SIT_BR_007` | The currency stays | `LANG:BR8` | web | passed |
| `LNG_ANY_SIT_BR_008` | The language of the page | `LANG:BR12` | web | passed |
| `LNG_ANY_SIT_BR_009` | A shop with one language | `LANG:BR1`, `BR5`, `BR13` | web | passed |
| `LNG_ANY_SIT_BR_010` | Another language | `LANG:BR15` | web | passed |
| `LNG_ANY_SIT_BR_011` | Another main language | `LANG:BR1`, `BR5` | web | passed |
| `LNG_ANY_SIT_FV_001` | A form says it in the language of the user | `LANG:BR10` | web | passed |
| `LNG_ANY_SIT_IN_001` | A refusal with a code | `LANG:BR9` | web | passed |
| `LNG_ANY_SIT_IN_002` | Every code of a page has its text | `LANG:BR9` | web, `src/shared/ui/ErrorAlert.test.ts` | passed |
| `LNG_ANY_SIT_IN_003` | A refusal without a known code | `LANG:BR9` | web | passed |
| `LNG_ANY_SIT_IN_004` | The API gives no reason | `LANG:BR11` | web | passed |
| `LNG_ANY_SIT_IN_005` | A refusal without a reason | `LANG:BR11` | web | passed |
| `LNG_ANY_SIT_EC_001` | Longer texts on a small phone | `LANG:BR14` | browser, `e2e/languages.spec.ts` | passed |
| `SHP_ANY_SIT_HP_006` | The texts of the shop in each language | `SHOP:BR1`, `BR2` | web | passed |
| `SHP_ANY_SIT_HP_007` | The languages of the shop | `SHOP:BR1`, `BR2` | web | passed |
| `NAV_ANY_MNU_BR_002` | The top of the page | `NAV:BR6` | web, `src/app/AppMenu.test.ts`: existed, with the language added | passed |
| `SIN_ANY_USR_HP_003` | The page on a computer | `SIGNIN:BR7` | web and browser: existed, with the language and the corner added | passed |
| `SIN_ANY_USR_HP_004` | The page on a small phone | `SIGNIN:BR8` | browser: existed, with Vietnamese added | passed |
| M1 | The Vietnamese texts are right and sound natural | `LANG:BR2` | by hand: the requester reads `src/shared/language/texts/vi.ts` | passed |

State: `planned`, `written`, `passed` or `failed: <cause>`.

## Audit of the matrix

An audit, not a design: the code was there first. Every rule from `LANG:BR1` to `BR15`, and every changed rule of `SHOP:`, `NAV:` and `SIGNIN:`, has a scenario. Three parts of a rule have none.
They get a test named after the rule, and the matrix, which is approved, stays as it is:

- `LANG:BR9`, the stock that is left: `IN_001` only names the product. Also a refusal whose numbers the API did not give.
- `LANG:BR10`, the longest name: `FV_001` and `BR_003` try a quantity of 0 and an empty name.
- `LANG:BR7`, a text of the shop itself without a translation.

## Rules without a test case

| Rule | Why | Who can close it | Accepted by |
|---|---|---|---|
| `LANG:BR2`, that the texts are correct | no test can judge it | a person who speaks the language: M1 | |

What the real Google button says is up to Google. A test shows that the site asks for the chosen language.

## Steps

- [x] Every rule in scope has a case above or a named gap
- [x] The Scenario Matrix in the spec is complete, but for the three parts named in the audit
- [x] Automated tests written and green
- [x] Live or manual checks done: M1, 2026-12-30, "vi.ts is fine"

## Result

2026-12-30, product code of `cfb279a` with the tests of `b7509e9`:

- `vitest run`: 174 of 174 passed, 64 of them new. `vue-tsc --build` and `eslint . --max-warnings 0`: 0 errors. `vite build`: succeeded.
- Playwright in Edge, against the API of this repo with a database of its own: 63 of 63 passed, 21 of them new.
- No product code was changed.

**Can the tests fail?** Each rule was broken once in a throwaway copy, and a test that names it turned red each time: `LANG:BR1` to `BR15`, `SHOP:BR1` and `BR2` (one break), `NAV:BR6`,
`SIGNIN:BR7` (one break with `LANG:BR3`). `LANG:BR14` was broken in the browser, the others in Vitest. `SIGNIN:BR8` was not broken: its rule did not change.

**Product defects:** none.

**Finding, no defect:** `features/products/AdjustStockModal.vue` calls `useFormLanguage`, but nobody can change the language while the dialog is open: neither a click nor the Tab key reaches the
switch (tried in the browser). So that call, and the part of `shared/language/useFormLanguage.ts` that keeps messages of the API, are never used today. For `development-agent`: remove both, or say
why they stay. Solved after the review.

**Not proven**

- That the Vietnamese texts are correct: M1.
- What the real Google button does. A stand-in shows that the site asks for one button, in the chosen language.
- Other browsers than Edge. Only the sizes named in the specs were tried.

**For `manage-specs-agent`, when the feature is closed:** the Tests line of the languages spec is `src/app/languages.test.ts` · `src/shared/ui/ErrorAlert.test.ts` · `e2e/languages.spec.ts`; the
shop spec also gets `src/app/languages.test.ts`.

### After the review

2026-12-30, the four minor findings of the review are solved:

| Finding | Solved by | Proven by |
|---|---|---|
| `PRODUCT_STOCK_INSUFFICIENT` had no translation | a text in `vi.ts`, and the code in the spec | `IN_002` |
| A refusal with an empty body advised to try again later | `ErrorAlert.vue` says that it was refused | `IN_005`, `LANG:BR11` for 403, 404, 422 and 500 |
| "This product is gone" for an order with several products | the text in `vi.ts` no longer points at one | M1: a test cannot judge it |
| Code that nobody could reach | removed from `AdjustStockModal.vue` and `useFormLanguage.ts` | `BR_003` still passes |

The new tests for the first two were red before the change and green after it.

- `vitest run`: 181 of 181 passed. `vue-tsc --build` and `eslint . --max-warnings 0`: 0 errors. `vite build`: succeeded.
- Playwright in Edge: 63 of 63 passed.
- The review also ran the tests of the API on `8c8506e`: 143 of 143 passed. Nothing of the API changed since.

### When the feature was closed

2026-12-30, on the code and tests of `a5e28b7`; only documents changed after it:

- `vitest run`: 181 of 181 passed. `vue-tsc --build` and `eslint . --max-warnings 0`: 0 errors. `vite build`: succeeded.
- `dotnet test TpdTemplate.sln`: 143 of 143 passed (83 and 60).
- Playwright in Edge: 63 of 63 passed.
- By a script that is not kept, in Vietnamese at 1024 and 1440 pixels: no text of the site is cut off with the sidebar full, narrow, or with the name of an item beside its icon. A long name of a
  user is shortened in the full sidebar, as before.
