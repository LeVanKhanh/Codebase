# Feature: Home

- **Outcome for the user:** the first page shows the shop
- **From idea:** `coffee-shop-site.md` (A3, and one quote of F1) · **Depends on:** none in progress; `feature-menu-cards` is done
- **Branch:** `feature/home` · **Specs approved:** `5ae43dc`, 2026-12-31: "Approved, start coding"
- **Started:** 2026-12-31 · **State:** done, 2026-12-31

## Request

The requester brought their own design of Home, an interactive page. It is not stored here: what counts is written below and in the specs.

> Home is settled. And here is the page First visit, which I have designed again.
>
> Note: my design of Home and First visit does not affect the sidebar.

To the proposal that the shop names one coffee of today, which stays and says "Out of stock" when it is sold out, and that Home starts with one quote that has its right source, such
as two lines of the poem "Nhàn", in place of the one in the design:

> Start Home.

## Acceptance criteria

Confirmed by the requester on 2026-12-31, together with the specs: "Approved, start coding".

- [x] Everybody sees the same Home, signed in or not. The sidebar and the top of the page are as before.
- [x] The opening has the picture of the shop, the line "Coffee & Books", the slogan in two lines and a button to the menu.
- [x] The coffee of today has its picture, name, description and price from the catalogue, and a button to the menu. Sold out or without a price, it stays and says so.
- [x] Without a coffee of today, or when the server cannot be reached, the rest of Home is there.
- [x] The message has its text, its author and its work.
- [x] The slogan, the coffee of today and the message are set in one place, next to the name of the shop, for each language.
- [x] Coffee of today and message are side by side on a wide screen. On a phone of 375 pixels nothing is cut off.
- [x] The text on the picture is easy to read in light and in dark mode, also with another picture.

**Out of scope:** the page "First visit" and the button to it; articles, the suggested book and the button "Read articles"; a quote for each day; an own screen to change what Home
shows; the further items of the menu, the search and the bag at the top, and the bar at the bottom of a phone that the design draws.

## Progress

| Part | Owner | State | Evidence |
|---|---|---|---|
| [Specs](specs/plan.md) | `manage-specs-agent` | done | approved, 2026-12-31 |
| [Development](development/plan.md) | `development-agent` | done | build, type check and lint clean, 2026-12-31; `5387d1f`, `b6f1c25`, `1030017` |
| [Testing](testing/plan.md) | `testing-agent`, `unit-test-agent` | done | on `1030017`, 2026-12-31: .NET 179, Vitest 233 and Playwright 88 passed |
| Review | `code-review-agent` | done | Approve for `5387d1f` and again for `b6f1c25`, 2026-12-31, by an agent that did not write the code. `1030017` corrects one line after that and was not reviewed |

State: `not started`, `in progress`, `blocked: <why>` or `done`. Evidence: a commit, a real test result, a verdict.

## Review

Verdict for `5387d1f`: **Approve**, with 3 minor findings and 3 nits. The reviewer ran Vitest, the type check and lint, but not Playwright. The requester agreed to correct all but finding 4.
The corrections came after the verdict.

| # | Finding | Result |
|---|---|---|
| 1 | "View" made the first letter of any word of the shop small: "View bBQ & Grill", and a German noun | corrected: a word with more capitals and a German word stay as the shop wrote them |
| 2 | No test saw where the message goes when the shop names no product | a browser test added |
| 3 | The ring around the button that has the keyboard was too faint, 1.5 to 1.7 : 1. It was so on every page | corrected in `vite.config.ts` for every button; the test asks for 3 : 1 |
| 4 | A word of the shop with 52 letters runs out of a screen of 375 pixels; one with 36 fits | left: such a word is unlikely |
| 5 | At 1024 pixels the poem left one word alone on a line | corrected: the size of the text follows the width of its block |
| 6 | 16 tests failed when the slogan was changed, as they had a copy of it | corrected: they read it from `shop.ts` |

The second review, of `b6f1c25`, found the five solved and two more:

| # | Finding | Result |
|---|---|---|
| 7 | minor: a capital anywhere later in the word of the shop kept the first one: "View Đồ uống Huế" | corrected in `1030017`: only the first word decides, and the shop guide says what happens to a name with one capital. Proven by a test, not reviewed again |
| 8 | nit: in the confirmation of the bag, the line that runs down covers the lower edge of the ring around the close button | left: the other three sides are clear |

## You must do

- [x] Confirm the acceptance criteria and approve the specs in [specs/plan.md](specs/plan.md).

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-31 | The split: Home first, then "First visit", then articles | requester: "Agreed, write it down" |
| 2026-12-31 | The design does not change the sidebar | requester |
| 2026-12-31 | The shop names one coffee of today; one quote with its right source | requester: "Start Home", to the proposal of both |
| 2026-12-31 | The specs and the acceptance criteria are approved, the findings marked **to see** and the slogan as it is in the design included | requester: "Approved, start coding" |
| 2026-12-31 | Findings 1, 2, 3, 5 and 6 of the review are corrected, 4 is left as it is | requester: "Agreed, correct them" |
| 2026-12-31 | The feature is complete. Left as they are: findings 4 and 8 of the review; a name with one capital, such as "Spotify", gets a small letter in "View ..."; the ring of fields, the checkbox and links to an order is still the faint one of the library, older than this feature | requester: "Confirmed, do it", to the proposal to correct finding 7, close the feature and merge it |
