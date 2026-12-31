# Feature: Menu with pictures

- **Outcome for the user:** everybody chooses from a menu with pictures, priced in the money of the shop
- **From idea:** `coffee-shop-site.md` (B1, B10, and the picture and description of B3) · **Depends on:** none
- **Branch:** `feature/menu-cards` · **Specs approved:** `30925eb`, 2026-12-31: "Approved, have it reviewed again"; before that `c3c528b`, 2026-12-30: "Approved, start coding"
- **Started:** 2026-12-30 · **State:** done, 2026-12-31

## Request

> Look at this design of mine to make the page products/menu.

It came with an interactive page, "Garden Coffee": cards with a photo of each drink, rounded buttons for the categories, a search field, hearts for favourites, a dialog with
size and ice. The page is not stored here; what counts is written below and in [specs/challenge.md](specs/challenge.md). To the proposal to split it:

> Agreed, start.
>
> I have some more information:
>
> * Currency of the shop: it can be configured; now add VND and design it for me.
> * Green for the + button and the chosen category: it should follow the tone of the page. As a secondary colour, a green like the garden can be added.
> * Sample prices: change to VND.

## Acceptance criteria

Confirmed by the requester on 2026-12-30, together with the specs: "Approved, start coding".

- [x] Everybody can open the menu without signing in. The exact stock and the SKU are shown to an administrator only.
- [x] Each product is a card with a picture, its name, its description and its price. Without a picture there is a drawing in the colours of the shop.
- [x] There are two columns on a phone, three on a wider screen and four on a very wide one. On a phone of 375 pixels nothing is cut off.
- [x] The categories are a row of buttons, with "All" first. Category and search work together, and a reload keeps both.
- [x] The search finds "Cà phê sữa đá" with "ca phe sua da".
- [x] The + button and the chosen category have the wood colour of the page, the prices the garden green, in light and in dark mode.
- [x] + puts one unit in the bag. What a visitor put there is still there after they sign in.
- [x] What is sold out, or has no price yet, says so and cannot be added.
- [x] An administrator still adjusts the stock from this page.
- [x] The currencies of the shop are set in one place, next to its name. The sample sells in VND only, and its bag no longer offers EUR, USD and GBP.
- [x] A new development database has the nine products of the design, with their pictures and prices in VND.
- [x] Vietnamese headings are whole: "muối" does not fall apart. The site loads no font from another company.

**Out of scope:** favourites; size, ice and other options; the label "Best seller"; an icon for each category; a page or dialog for one product; a screen to edit
products and upload pictures (B2, B3); a bag that opens without signing in; the look of Home and of the other pages.

## Progress

| Part | Owner | State | Evidence |
|---|---|---|---|
| [Specs](specs/plan.md) | `manage-specs-agent` | done | approved, 2026-12-31 |
| [Development](development/plan.md) | `development-agent` | done | build and lint without a problem, 2026-12-30 |
| [Testing](testing/plan.md) | `testing-agent`, `unit-test-agent` | done | 30 scenarios passed, 2026-12-31 |
| Review | `code-review-agent` | done | on `30925eb`, 2026-12-31: approved, with 2 remarks that do not block. Before that on `83cc710`: changes requested, all corrected |

State: `not started`, `in progress`, `blocked: <why>` or `done`. Evidence: a commit, a real test result, a verdict.

## You must do

- [x] Confirm the acceptance criteria and approve the specs in [specs/plan.md](specs/plan.md).
- [x] After the build: recreate the development database. Done on 2026-12-31, with a backup of the old one. The sample products are only added to an empty one, so an old one keeps its books and keyboards.

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-30 | The split: this feature first, then favourites; options later | requester: "Agreed, start" |
| 2026-12-30 | The nine pictures of the design may be used again by others | requester: "Agreed", to the question that asked for it |
| 2026-12-30 | The main action and the chosen category follow the tone of the page, wood; garden green is the second colour | requester |
| 2026-12-30 | The currency of the shop can be configured; the sample and its prices are in VND. So B10 is part of this feature | requester |
| 2026-12-31 | After the review: an address with an unknown category shows everything, with "All" chosen; a search has at most 100 characters | requester: "Fix all", to the proposal of both |
| 2026-12-31 | The text of the rules and scenarios added after the review is approved; Q1 and Q2 stay as they are, option a | requester: "Approved, have it reviewed again", to the text of the rules and the proposal for both questions |
| 2026-12-31 | The feature is complete. Left for later: the dialog to adjust the stock has buttons of 32 pixels, older than this feature, and `MENU:BR14` is not applied to it. Left as they are, the two remarks of the review: a few rare letters become longer without their accents, which may be too much for a product whose texts all have the greatest length; the migration keeps the accent of "ǎ" and "ǐ" | requester: "Agreed, close the feature" |
