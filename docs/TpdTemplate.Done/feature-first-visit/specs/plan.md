# Specs: action plan

Owner: `manage-specs-agent`. Lists what changes in the [specs](../../../TpdTemplate.Specs/Features/README.md). The rules are written there, on this branch, not here.

## Live rules touched

**Rules read:** 210, all of `main` at `e20273d`, 2026-12-31

| Rule | Effect | Why |
|---|---|---|
| `VISIT:BR1` to `BR13` | new | the page |
| `HOME:BR3` | change | a second button in the opening |
| `SHOP:BR1`, `BR2` | change | what First visit shows joins the identity, with a value for each language |
| `NAV:BR18` | new, after the review | the first long page made it visible: another page started in the middle |
| `NAV:BR3`, `BR6` | keep | no new item in the menu, nothing new at the top of the page |
| `NAV:BR7` | keep | First visit has no item, so none stands out |
| `SHOP:BR3`, `BR4`, `BR8` | keep | colours, contrast and font of the shop hold for the page |
| `SHOP:BR6`, `BR9` | keep | the new pictures get their source and licence; the site brings them itself |
| `LANG:BR2`, `BR4`, `BR8`, `BR14` | keep | texts and times follow the language; 375 pixels |

No conflict. Nothing under *Always true* in `product.md` is broken: its "A day is a UTC day" is about orders and prices, and the opening hours are times of the day at the shop.

## Spec files

| # | File under `TpdTemplate.Specs` | New or change | What and why | Rules added or superseded | State |
|---|---|---|---|---|---|
| 1 | `Features/FirstVisit/first-visit-page-specs.md` | new | the page | `VISIT:BR1`–`BR13` | approved |
| 2 | `Features/Home/home-page-specs.md` | change | the button to it | `HOME:BR3`; a scenario | approved |
| 3 | `Features/Shop/shop-identity-specs.md` | change | what First visit says is set with the shop | `SHOP:BR1`, `BR2`; a scenario | approved |
| 4 | `Features/README.md` | change | row 16, graph, gaps | | approved |
| 5 | `product.md`, `Support/glossary.md` | change | who opens it, what the owner sets | | approved |
| 6 | `Features/Navigation/app-navigation-specs.md` | change, after the review | where a page starts | `NAV:BR18`; two scenarios | approved |

**Collision:** none, no other feature is in progress.

State: `to do`, `drafted` or `approved`.

## Steps

- [x] Read the product page and all live rules
- [x] Challenge the request: [challenge.md](challenge.md)
- [x] The requester confirmed this list of files, with the approval, 2026-12-31
- [x] Write or change each file above
- [x] Update the Spec Map
- [x] Challenge the drafts again, as the developer and as the tester
- [x] Approval, recorded in [README.md](../README.md)

## For the development and the tests

- The design is an interactive page of the requester, not stored here. The movement of the fish is to be taken over from it as it is.
- The guide of the shop (`src/shared/shop/README.md`) needs the new texts and pictures, and the four pictures in its table of sources.
- The picture of the pond is a PNG of 2.2 MB, the three corners are WebP of 330 to 390 kB each.
- The tests set the clock and the time zone of the browser: the computer they run on must not matter.
