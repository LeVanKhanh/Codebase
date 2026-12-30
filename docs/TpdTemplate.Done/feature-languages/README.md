# Feature: Languages

- **Outcome for the user:** a visitor uses the site in English or in Vietnamese
- **From idea:** `coffee-shop-site.md`, part L1 · **Depends on:** none
- **Branch:** `feature/languages` · **Specs approved:** `3449546`, 2026-12-30, "Approved, but write it in English"; before that `95461a4`, "Approved, write the code"
- **Started:** 2026-12-30 · **State:** done, 2026-12-30

## Request

> Language: the main language is English, with multi-language support to translate into others; for my own shop that is Vietnamese.

> Do the languages first.

## Acceptance criteria

Confirmed by the requester on 2026-12-30: "Agreed, write the specs". The questions named here are in [specs/challenge.md](specs/challenge.md).

- [x] Every text that the site itself writes is there in English and in Vietnamese: pages, menu, buttons, messages, titles of the browser tab, and the texts only a screen reader
      reads.
- [x] A switch at the top of every page, next to the one for light and dark, changes the language at once. The page stays where it is, and nothing typed or put in the bag is lost. The
      sign-in page has the switch too.
- [x] The first time, the site has the language of the browser if the shop offers it, otherwise English (Q1). After that the browser remembers the choice, also after signing out.
- [x] Dates, numbers and amounts are written the way of the chosen language.
- [x] A refusal is shown in the chosen language when the site knows its error code; otherwise in the English of the API (Q2).
- [x] A text without a translation appears in English, never as an empty space or a technical name.
- [x] The welcome text and the words "Menu" and "My bag" have one value per language, set where the name of the shop is set. The name of the shop is the same in every language (Q3).
- [x] The guide next to the name of the shop says how to add a language and how to offer only one. With only one, there is no switch.
- [x] Vietnamese texts are longer: at a width of 375 pixels nothing is cut off or overlaps, in the narrow sidebar neither.
- [x] Screen readers and the browser are told which language the page has.

**Out of scope:** translating what the owner writes (names of products and categories, later descriptions and articles); the confirmation e-mail (Q4); the exported file; the
language in the address of a page; the form for signing in during development; the currency of the shop, which is part B10 of the idea.

## Progress

| Part | Owner | State | Evidence |
|---|---|---|---|
| [Specs](specs/plan.md) | `manage-specs-agent` | done | `95461a4`, `3449546` |
| [Development](development/plan.md) | `development-agent` | done | `cfb279a`, `a5e28b7`: [Result](development/plan.md#result) |
| [Testing](testing/plan.md) | `testing-agent`, `unit-test-agent` | done | `b7509e9`, `a5e28b7`: [Result](testing/plan.md#when-the-feature-was-closed) |
| Review | `code-review-agent` | done | Approve on `8c8506e`, 2026-12-30: no blocker, 4 minor findings, all solved afterwards: [Result](testing/plan.md#after-the-review) |

State: `not started`, `in progress`, `blocked: <why>` or `done`. Evidence: a commit, a real test result, a verdict.

## You must do

- [x] Confirm the acceptance criteria and the list of files in [specs/plan.md](specs/plan.md).
- [x] Answer Q1 to Q4 in [specs/challenge.md](specs/challenge.md).
- [x] Approve the text of the specs.
- [x] Agree to a new rule in the front-end quick guide, once development proposes it: no text directly in a component, and a translation for each new error code.
- [x] Read the Vietnamese texts before the feature is done: no test can say whether they sound right.

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-30 | English is the main language; others can be added; the first is Vietnamese | requester |
| 2026-12-30 | This feature goes before all other parts of the idea | requester: "Do the languages first" |
| 2026-12-30 | Q1: the language of the browser, otherwise English. Q2: refusals are translated by their code, the rest stays English. Q3: the welcome text and the two words have a value per language, the name does not. Q4: the e-mail stays English for now | requester: "Agreed, write the specs" |
| 2026-12-30 | The feature is complete. Accepted as not verified: the real Google button in Vietnamese, and other browsers than Edge | requester: "Agreed, close the feature" |
| 2026-12-30 | The Vietnamese texts are right as they are | requester: "vi.ts is fine" |
| 2026-12-30 | The front-end quick guide gets the rules about texts | requester: "Add the rule" |
| 2026-12-30 | The four findings of the review are solved. For that `LANG:BR11` also covers a refusal without a reason, with scenario `IN_005`, and `PRODUCT_STOCK_INSUFFICIENT` joins the codes of `BR9` | requester: "Solve all 4", and the text of the specs: "Approved, but write it in English" |
| 2026-12-30 | The specs are approved, the main language set by the shop (finding 19) included | requester: "Approved, write the code" |
