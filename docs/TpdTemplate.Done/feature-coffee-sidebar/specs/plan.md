# Specs: action plan

Owner: `manage-specs-agent`. Lists what changes in the [specs](../../../TpdTemplate.Specs/Features/README.md). The rules are written there, on this branch, not here.

## Live rules touched

**Rules read:** 137, all of `main` at `6d20a1e`, 2026-12-27

| Rule | Effect | Why |
|---|---|---|
| `NAV:BR1` to `NAV:BR17` | new | the menu of the app and the start page have no spec |
| `SHOP:BR1` | change | the colours of the menu, its icons and the pages, and two words, join the identity |
| `SHOP:BR3` | change | the primary colour also marks the current item of the menu; the icons of the menu have their own |
| `SIGNIN:BR2`, `SIGNIN:BR6` | change | without a wanted page, Home instead of the products |
| `SHOP:BR2` | keep | one place for each detail; it now covers more details, and so forbids the two words in messages |
| `SHOP:BR4` | change | the text of a button that cannot be used is exempt (Q9); icons get a rule of their own |
| `SIGNIN:BR4` | change | an expired sign-in asks for a new one only on a page that needs it (Q8) |
| `SHOP:BR5` | keep | the name stays at the top of every page |
| `SIGNIN:BR7` | keep | the sign-in page has no app menu |
| `CUST:BR1`, `USER:BR3` | keep | the name on top comes from the sign-in, registered or not |
| `USER:BR1`, `USER:BR2` | keep | used to show "Administrator"; not asked for a visitor |
| `QUERY:BR3` | keep | "My orders" stays one's own orders, for an administrator too |
| `STOCK:BR7` | keep | the stock is still adjusted in the product list |
| `MAINT:BR1`, `MAINT:BR5` | keep **here** | they conflict with visitors who see products: a later feature |
| `PLACE:BR1` | keep **here** | it conflicts with visitors who order without an account: Q7, a later feature |

Conflict: the old and the new cannot both hold, so it is a question in [challenge.md](challenge.md). Keep: looks affected, and is not.

## Spec files

| # | File under `TpdTemplate.Specs` | New or change | What and why | Rules added or superseded | State |
|---|---|---|---|---|---|
| 1 | `Features/Navigation/app-navigation-specs.md` | new | Home, the sidebar, the top of the page, the user menu, for users and visitors | `NAV:BR1`–`BR17` | approved |
| 2 | `Features/Shop/shop-identity-specs.md` | change | more details of the shop; scenarios `HP_003`, `EC_001` changed, `HP_004`, `HP_005` new | `SHOP:BR1`, `BR3`, `BR4` | approved |
| 3 | `Features/Auth/sign-in-specs.md` | change | Home is the start page; scenarios `HP_002`, `BR_003` changed | `SIGNIN:BR2`, `BR4`, `BR6` | approved |
| 4 | `Features/README.md` | change | row 12, graph, layout exception | | approved |
| 5 | `product.md` | change | Home is open to visitors; what the shop owner sets | | approved |
| 6 | `Support/glossary.md` | change | "Menu", "My bag", "Home", "Visitor" | | approved |

**Collision:** none, no other feature is in progress.

State: `to do`, `drafted` or `approved`.

## Steps

- [x] Read the product page and all live rules
- [x] Challenge the request: [challenge.md](challenge.md)
- [x] The requester confirmed this list of files, together with the text
- [x] Write or change each file above
- [x] Update the Spec Map
- [x] Challenge the drafts again, as the developer and as the tester
- [x] Approval, recorded in [README.md](../README.md)
