# Specs: action plan

Owner: `manage-specs-agent`. Lists what changes in the [specs](../../../TpdTemplate.Specs/Features/README.md). The rules are written there, on this branch, not here.

## Live rules touched

**Rules read:** 101, all of `main` at `067b524`, 2026-12-26

| Rule | Effect | Why |
|---|---|---|
| `SIGNIN:BR1` to `SIGNIN:BR9` | new | the sign-in page had no spec; part of it describes what it does today |
| `SHOP:BR1` to `SHOP:BR6` | new | what identifies the shop, for every page |
| `CUST:BR1` | keep | the identity still comes from the sign-in |
| `CUST:BR3` | keep | Google stays the only provider |
| `MAINT:BR1` | keep | the products still need a sign-in |

## Spec files

| # | File under `TpdTemplate.Specs` | New or change | What and why | Rules added or superseded | State |
|---|---|---|---|---|---|
| 1 | `Features/Auth/sign-in-specs.md` | new | signing in, and the page for it | `SIGNIN:BR1`–`BR9`, `VR1`–`VR4` | approved |
| 2 | `Features/Shop/shop-identity-specs.md` | new | name, texts, picture and colours, which later pages use too | `SHOP:BR1`–`BR6` | approved |
| 3 | `Features/README.md` | change | rows, graph, gaps, layout exception | | approved |
| 4 | `product.md` | change | the product is a coffee-shop site to take over | | approved |
| 5 | `Support/glossary.md` | change | "menu", which the welcome text uses | | approved |

Also changed, because an acceptance criterion asks for it: the introduction of the [solution profile](../../../TpdTemplate.Architecture/SolutionProfile/README.md).

**Collision:** `feature/adjust-product-stock` changes files 3, 4 and 5 too, in other places. It is further along, so it should go first; this branch then takes over
`main` and numbers its two rows after those of the other.

State: `to do`, `drafted` or `approved`.

## Steps

- [x] Read the product page and all live rules
- [x] Challenge the request: [challenge.md](challenge.md)
- [x] The requester confirmed this list of files, together with the text
- [x] Write or change each file above
- [x] Update the Spec Map
- [x] Challenge the drafts again, as the developer and as the tester
- [x] Approval, recorded in [README.md](../README.md)
