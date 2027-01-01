# Specs: action plan

Owner: `manage-specs-agent`. Lists what changes in the [specs](../../../TpdTemplate.Specs/Features/README.md). The rules are written there, on this branch, not here.

## Live rules touched

**Rules read:** 242, all of `main` at `e9cd1fb`, 2026-12-31

| Rule | Effect | Why |
|---|---|---|
| `SETTINGS:BR1` to `BR8`, `VR1` to `VR3` | new | changing the settings |
| `DEFAULTS:BR1` to `BR8` | new | what somebody gets who has not chosen |
| `LANG:BR5` | change | the default of the administrator comes before the language of the browser |
| `NAV:BR3` | change | the group "Admin" |
| `LANG:BR1`, `BR6`, `BR13` | keep | the main language stays the last resort; the browser remembers a choice; nothing to choose with one language |
| `LANG:BR9` | keep | the list of codes under *Output* gets the new page |
| `SHOP:BR1`, `BR2` | keep | a default is not part of the identity, see finding 15 |
| `NAV:BR5`, `BR6` | keep | the menu on the name and the two switches stay as they are |
| `NAV:BR7`, `BR10`, `BR13`, `BR14` | keep | they hold for the new item, its colour included |
| `SIGNIN:BR2`, `BR7` | keep | a visitor signs in before the page; the sign-in page follows the defaults like every page |
| `USER:BR2` | keep | hiding the group is a help; the API checks every request |
| `HOME:BR8`, `VISIT:BR11`, `ART:BR12` | keep | the wait is before the first page, not on it; the defaults come from the site itself |
| `STOCK:BR5`, `BR8` | keep | the models for the history and for sending once |
| `MAINT:BR11` | keep | the same idea; here only the changed setting is sent |

After the review, 2027-01-01: `DEFAULTS:BR7` got a sentence about a shop with one language, and `SDF_ANY_SIT_IN_002` an example for it.

No conflict is left. Nothing under *Always true* in `product.md` is broken.

Conflict: the old and the new cannot both hold, so it is a question in [challenge.md](challenge.md). Keep: looks affected, and is not.

## Spec files

| # | File under `TpdTemplate.Specs` | New or change | What and why | Rules added or superseded | State |
|---|---|---|---|---|---|
| 1 | `Features/Settings/site-settings-change-specs.md` | new | the page and the change | `SETTINGS:BR1`–`BR8`, `VR1`–`VR3` | approved |
| 2 | `Features/Settings/site-settings-defaults-specs.md` | new | reading the defaults, and whom they count for | `DEFAULTS:BR1`–`BR8` | approved |
| 3 | `Features/Languages/site-language-specs.md` | change | the first visit | `LANG:BR5` | approved |
| 4 | `Features/Navigation/app-navigation-specs.md` | change | the group "Admin"; scenarios `PM_006`, `PM_007` new | `NAV:BR3` | approved |
| 5 | `Features/README.md` | change | rows 18 and 19, graph, gaps, stable ids | | approved |
| 6 | `product.md` | change | what an administrator does | | approved |
| 7 | `Support/glossary.md`, `Support/ticket-analysis-playbook.md` | change | "Default of the site"; two field rules | | approved |

**Collision:** none. The local branch `feature/adjust-product-stock` belongs to a feature that is done.

State: `to do`, `drafted` or `approved`.

## Steps

- [x] Read the product page and all live rules
- [x] Challenge the request: [challenge.md](challenge.md)
- [x] The requester confirmed this list of files: "Approved, write the code", 2026-12-31
- [x] Write or change each file above
- [x] Update the Spec Map
- [x] Challenge the drafts again, as the developer and as the tester
- [x] Approval, recorded in [README.md](../README.md)
