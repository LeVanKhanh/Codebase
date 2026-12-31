# Specs: action plan

Owner: `manage-specs-agent`. Lists what changes in the [specs](../../../TpdTemplate.Specs/Features/README.md). The rules are written there, on this branch, not here.

## Live rules touched

**Rules read:** 169, all of `main` at `9dd492e`, 2026-12-30

| Rule | Effect | Why |
|---|---|---|
| `MENU:BR1` to `BR16` | new | the page itself had no spec |
| `MAINT:BR1` | change | visitors read the catalogue and the categories |
| `MAINT:BR2`, `BR12` | change | an update also replaces the description and the picture, and that is recorded |
| `MAINT:BR6` | change | the search also looks into the description |
| `MAINT:BR13` to `BR16`, `VR12`, `VR13` | new | accents; who sees the stock; description; picture |
| `ADD:BR6`, `BR7`, `VR11`, `VR12` | new | the same rules on description and picture, word for word |
| `SHOP:BR1`, `BR6` | change | currencies and font join the identity; the pictures of the products too may be used again |
| `SHOP:BR7` to `BR9` | new | currencies; headings with every accent; nothing loaded from elsewhere |
| `SHOP:BR3` | keep | wood for the main action, green second: as the requester wants |
| `PLACE:BR5` | keep | the customer still chooses among what the shop offers. The API does not change |
| `MAINT:BR5` | keep | the product detail still needs a sign-in |
| `STOCK:BR7`, `BR8` | keep | the action moves from the table to the card |
| `NAV:BR3`, `BR12` | keep | a visitor already has "Menu" and "My bag", and the number of units |
| `SIGNIN:BR2` | keep | the bag still asks for a sign-in, and leads back to it |
| `LANG:BR2`, `BR8`, `BR14` | keep | names stay as entered; amounts follow the language; 375 pixels |

No conflict is left. Nothing under *Always true* in `product.md` is broken.

## Spec files

| # | File under `TpdTemplate.Specs` | New or change | What and why | Rules added or superseded | State |
|---|---|---|---|---|---|
| 1 | `Features/Products/product-menu-specs.md` | new | the page | `MENU:BR1`–`BR16` | approved |
| 2 | `Features/Products/product-maintenance-specs.md` | change | visitors, search, description, picture | see above | approved |
| 3 | `Features/Products/product-add-specs.md` | change | description, picture | `ADD:BR6`, `BR7`, `VR11`, `VR12` | approved |
| 4 | `Features/Shop/shop-identity-specs.md` | change | currencies, font, pictures, welcome text | `SHOP:BR1`, `BR6`–`BR9` | approved |
| 5 | `Features/Navigation/app-navigation-specs.md` | change | two edge cases, no rule | | approved |
| 6 | `Features/README.md` | change | row 14, graph, gaps | | approved |
| 7 | `product.md` | change | what a visitor may do; the currencies | | approved |
| 8 | `Support/ticket-analysis-playbook.md` | change | who gets the stock; the new message | | approved |

**Collision:** none, no other feature is in progress.

State: `to do`, `drafted` or `approved`.

## Steps

- [x] Read the product page and all live rules
- [x] Challenge the request: [challenge.md](challenge.md)
- [x] The requester confirmed this list of files: "Approved, start coding", 2026-12-30
- [x] Write or change each file above
- [x] Update the Spec Map
- [x] Challenge the drafts again, as the developer and as the tester
- [x] Approval, recorded in [README.md](../README.md)

## For the development and the tests

- `AuthenticationTests` uses `GET /api/v1/products` as its example of an address that needs a sign-in. It needs another one.
- The end-to-end tests order from the old sample products (`BOOK-DDD`, `HW-KEYB`), and find rows of a table.
- The guide of the shop (`src/shared/shop/README.md`) and the root `README.md` describe the picture, the welcome text and an order in USD.
- The pictures of the design are parts of one image, 512 × 341 pixels each: enough for the cards, a little soft on very sharp screens.
