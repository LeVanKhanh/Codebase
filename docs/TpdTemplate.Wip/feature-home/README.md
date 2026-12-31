# Feature: Home

- **Outcome for the user:** the first page shows the shop
- **From idea:** `coffee-shop-site.md` (A3, and one quote of F1) · **Depends on:** none in progress; `feature-menu-cards` is done
- **Branch:** `feature/home` · **Specs approved:** `5ae43dc`, 2026-12-31: "Approved, start coding"
- **Started:** 2026-12-31 · **State:** in progress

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

- [ ] Everybody sees the same Home, signed in or not. The sidebar and the top of the page are as before.
- [ ] The opening has the picture of the shop, the line "Coffee & Books", the slogan in two lines and a button to the menu.
- [ ] The coffee of today has its picture, name, description and price from the catalogue, and a button to the menu. Sold out or without a price, it stays and says so.
- [ ] Without a coffee of today, or when the server cannot be reached, the rest of Home is there.
- [ ] The message has its text, its author and its work.
- [ ] The slogan, the coffee of today and the message are set in one place, next to the name of the shop, for each language.
- [ ] Coffee of today and message are side by side on a wide screen. On a phone of 375 pixels nothing is cut off.
- [ ] The text on the picture is easy to read in light and in dark mode, also with another picture.

**Out of scope:** the page "First visit" and the button to it; articles, the suggested book and the button "Read articles"; a quote for each day; an own screen to change what Home
shows; the further items of the menu, the search and the bag at the top, and the bar at the bottom of a phone that the design draws.

## Progress

| Part | Owner | State | Evidence |
|---|---|---|---|
| [Specs](specs/plan.md) | `manage-specs-agent` | done | approved, 2026-12-31 |
| [Development](development/plan.md) | `development-agent` | done | build, type check and lint clean, 2026-12-31; commit "Build the Home page of the shop" |
| [Testing](testing/plan.md) | `testing-agent`, `unit-test-agent` | done | Vitest 230 passed; Playwright 86 passed, 2026-12-31 |
| Review | `code-review-agent` | not started | |

State: `not started`, `in progress`, `blocked: <why>` or `done`. Evidence: a commit, a real test result, a verdict.

## You must do

- [x] Confirm the acceptance criteria and approve the specs in [specs/plan.md](specs/plan.md).

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-31 | The split: Home first, then "First visit", then articles | requester: "Agreed, write it down" |
| 2026-12-31 | The design does not change the sidebar | requester |
| 2026-12-31 | The shop names one coffee of today; one quote with its right source | requester: "Start Home", to the proposal of both |
| 2026-12-31 | The specs and the acceptance criteria are approved, the findings marked **to see** and the slogan as it is in the design included | requester: "Approved, start coding" |
