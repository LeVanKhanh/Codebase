# Specs: action plan

Owner: `manage-specs-agent`. Lists what changes in the [specs](../../../TpdTemplate.Specs/Features/README.md). The rules are written there, on this branch, not here.

## Live rules touched

**Rules read:** 261, all of `main` at `8e72efa`, 2027-01-01

| Rule | Effect | Why |
|---|---|---|
| `MYSET:BR1` to `BR10`, `VR1` to `VR5` | new | changing one's own settings |
| `FOLLOW:BR1` to `BR8` | new | having them on every device |
| `LANG:BR6` | change | the account remembers the language too, and comes first; "By device" can be a choice |
| `DEFAULTS:BR1`, `BR2`, `BR3` | change | the same for light or dark; "Default of the site" takes a choice away |
| `DEFAULTS:BR7` | change | a signed-in user also waits for their own settings, within the same second |
| `NAV:BR5` | change | "My settings" in the menu on the name |
| `SETTINGS:BR6` | change | a failure is reported after the page was left: finding 10 of the site settings |
| `SETTINGS:VR4` | new | a change that names no setting is refused, as for one's own settings |
| `LANG:BR3`, `BR4`, `BR5`, `BR13` | keep | the switch stays for everybody; a choice applies at once; the first visit; one language leaves nothing to choose |
| `LANG:BR9` | keep | the list of codes under *Output* gets the new page |
| `DEFAULTS:BR4`, `BR5`, `BR6`, `BR8` | keep | what "By device" means, and the defaults, are the same for users with settings |
| `SETTINGS:BR2`, `BR4` | keep | a default has no "Default of the site"; the change history is for the site settings only |
| `NAV:BR3`, `BR6`, `BR7` | keep | no new item in the sidebar; the switches stay; no item stands out on "My settings" |
| `SIGNIN:BR2`, `BR4` | keep | a visitor signs in before the page; each tab has its own sign-in |
| `USER:BR1`, `BR3` | keep | the models for "about themselves only" and "no need to be a customer" |
| `CUST:BR3` | keep | an identity is the provider plus the subject, here too |
| `MENU:BR11` | keep | nothing of one user is shown to the next: the time zone is not kept, see finding 12. The language and the brightness stay, as before |
| `QUERY:BR7`, `PRICE:BR2`, `VISIT:BR10` | keep | the time zone of a user changes none of them |
| `SHOP:BR1` | keep | the shop sets which languages it offers |

No conflict is left. Nothing under *Always true* in `product.md` is broken: who you are comes from the sign-in (1), only what was changed is sent (6), and a day stays a UTC day (9).

Conflict: the old and the new cannot both hold, so it is a question in [challenge.md](challenge.md). Keep: looks affected, and is not.

## Spec files

| # | File under `TpdTemplate.Specs` | New or change | What and why | Rules added or changed | State |
|---|---|---|---|---|---|
| 1 | `Features/Settings/my-settings-change-specs.md` | new | the page, the switches and the change | `MYSET:BR1`–`BR10`, `VR1`–`VR5` | approved |
| 2 | `Features/Settings/my-settings-follow-specs.md` | new | reading the settings, and what they do | `FOLLOW:BR1`–`BR8` | approved |
| 3 | `Features/Languages/site-language-specs.md` | change | the choice of a signed-in user; `LNG_ANY_SIT_BR_004` says that Bob has no settings | `LANG:BR6` | approved |
| 4 | `Features/Settings/site-settings-defaults-specs.md` | change | the same; `SDF_ANY_SIT_BR_003` and `IN_002` say who is meant | `DEFAULTS:BR1`, `BR2`, `BR3`, `BR7` | approved |
| 5 | `Features/Settings/site-settings-change-specs.md` | change | findings 9 and 10; scenarios `BR_010`, `BR_011`, `FV_003` new | `SETTINGS:BR6`, `VR4` | approved |
| 6 | `Features/Navigation/app-navigation-specs.md` | change | the menu on the name; `NAV_ANY_MNU_HP_003` | `NAV:BR5` | approved |
| 7 | `Features/Orders/order-queries-specs.md` | change | an edge case: in which time zone the time of an order is shown | | approved |
| 8 | `Features/README.md` | change | rows 20 and 21, graph, gaps, stable ids | | approved |
| 9 | `product.md` | change | what a signed-in user does | | approved |
| 10 | `Support/glossary.md`, `Support/ticket-analysis-playbook.md` | change | "My settings", "By device"; codes | | approved |

**Collision:** none. The local branch `feature/adjust-product-stock` belongs to a feature that is done.

State: `to do`, `drafted` or `approved`.

## Steps

- [x] Read the product page and all live rules
- [x] Challenge the request: [challenge.md](challenge.md)
- [x] The requester confirmed this list of files: "Approved, write the code", 2027-01-01
- [x] Write or change each file above
- [x] Update the Spec Map
- [x] Challenge the drafts again, as the developer and as the tester
- [x] Approval, recorded in [README.md](../README.md)
