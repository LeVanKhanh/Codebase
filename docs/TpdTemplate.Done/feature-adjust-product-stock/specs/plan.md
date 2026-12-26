# Specs: action plan

Owner: `manage-specs-agent`. Lists what changes in the [specs](../../../TpdTemplate.Specs/Features/README.md). The rules are written there, on this branch, not here.

## Live rules touched

**Rules read:** 101 of 101, at `067b524`, 2026-12-26

| Rule | Effect | Why |
|---|---|---|
| `STOCK:` (new file) | new | who may adjust, how, and when it is refused |
| `USER:` (new file) | new | the web client must know whether the user is an administrator |
| `MAINT:BR11` | keep | conflicts with typing a new total; adding or taking away units avoids it |
| `MAINT:BR2` | keep | "prices and stock have their own paths": this feature adds the path for stock |
| `MAINT:BR12` | keep | a stock change is recorded already, without a reason |
| `ADD:BR5` | keep | the stock is never negative, after an adjustment either |
| `PLACE:BR2`, `PLACE:BR9` | keep | an order is still checked against the stock when it is placed |
| `STATUS:BR5` | keep | a cancellation adds to whatever the stock is then |

Conflict: the old and the new cannot both hold, so it is a question in [challenge.md](challenge.md). Keep: looks affected, and is not.

## Spec files

| # | File under `TpdTemplate.Specs/Features` | New or change | What and why | Rules added or superseded | State |
|---|---|---|---|---|---|
| 1 | `Products/product-stock-adjust-specs.md` | new | the adjustment itself | `STOCK:BR1`–`BR9`, `VR1`–`VR5` | approved |
| 2 | `Users/user-current-specs.md` | new | what a signed-in user may know about themselves: whether they are an administrator | `USER:BR1`–`BR3` | approved |
| 3 | `Products/product-maintenance-specs.md` | change | *Edge Cases* said that no endpoint adjusts the stock; the history of a stock now has a scenario | none | approved |
| 4 | `README.md` (Spec Map) | change | two rows, their edges in the graph | none | approved |
| 5 | `../product.md` | change | life cycle of the stock; "What it does not do" | none | approved |
| 6 | `../Support/ticket-analysis-playbook.md`, `../Support/glossary.md` | change | the new refusals and the new term; added after the plan was confirmed, because every error code needs its row | none | approved |

State: `to do`, `drafted` or `approved`.

## Steps

- [x] Read the product page and all live rules
- [x] Challenge the request: [challenge.md](challenge.md)
- [x] The requester confirmed this list of files
- [x] Write or change each file above
- [x] Update the Spec Map
- [x] Challenge the drafts again, as the developer and as the tester
- [x] Approval, recorded in [README.md](../README.md)
