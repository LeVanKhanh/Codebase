# Specs: action plan

Owner: `manage-specs-agent`. Lists what changes in the [specs](../../../TpdTemplate.Specs/Features/README.md). The rules are written there, on this branch, not here.

## Live rules touched

**Rules read:** 199, all of `main` at `7aa9b45`, 2026-12-31

| Rule | Effect | Why |
|---|---|---|
| `HOME:BR1` to `BR11` | new | Home had no content |
| `NAV:BR1` | change | Home no longer has only its title |
| `SHOP:BR1`, `BR2` | change | slogan, product of today and message join the identity, with a value for each language |
| `NAV:BR3`, `BR6` | keep | the design does not affect the sidebar and the top of the page |
| `NAV:BR17` | keep | after signing out one is on Home, which now has content |
| `SHOP:BR3`, `BR4`, `BR8` | keep | colours, contrast and font of the shop hold for Home as for every page |
| `SHOP:BR6`, `BR9` | keep | Home has only pictures that the site has already |
| `MENU:BR2`, `BR3`, `BR10` | keep | Home shows a product the same way: change one, look at the other |
| `MAINT:BR1`, `BR6`, `BR14` | keep | a visitor may read the catalogue, and learns whether a product can be ordered. The API does not change |
| `LANG:BR2`, `BR8`, `BR14` | keep | product names stay as entered; amounts follow the language; 375 pixels |

No conflict. Nothing under *Always true* in `product.md` is broken.

## Spec files

| # | File under `TpdTemplate.Specs` | New or change | What and why | Rules added or superseded | State |
|---|---|---|---|---|---|
| 1 | `Features/Home/home-page-specs.md` | new | the page | `HOME:BR1`–`BR11` | approved |
| 2 | `Features/Shop/shop-identity-specs.md` | change | what Home says is set with the shop | `SHOP:BR1`, `BR2`; a scenario | approved |
| 3 | `Features/Navigation/app-navigation-specs.md` | change | Home has content | `NAV:BR1` | approved |
| 4 | `Features/README.md` | change | row 15, graph, gaps | | approved |
| 5 | `product.md`, `Support/glossary.md` | change | what the owner sets; the rule of Home | | approved |

**Collision:** none, no other feature is in progress.

State: `to do`, `drafted` or `approved`.

## Steps

- [x] Read the product page and all live rules
- [x] Challenge the request: [challenge.md](challenge.md)
- [x] The requester confirmed this list of files: "Approved, start coding", 2026-12-31
- [x] Write or change each file above
- [x] Update the Spec Map
- [x] Challenge the drafts again, as the developer and as the tester
- [x] Approval, recorded in [README.md](../README.md)

## For the development and the tests

- The list of the catalogue finds a part of a SKU and gives at most 50 products (`MAINT:BR6`, `BR8`). The page has to take the one with exactly the SKU of the shop.
- The guide of the shop (`src/shared/shop/README.md`) needs the new texts, and what happens with a wrong SKU.
- `picture.webp` is tall, and Home shows a wide part of it. It has 300 kB and is loaded on the sign-in page already.
