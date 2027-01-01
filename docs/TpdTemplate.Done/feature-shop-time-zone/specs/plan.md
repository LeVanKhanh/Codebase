# Specs: action plan

Owner: `manage-specs-agent`. Lists what changes in the [specs](../../../TpdTemplate.Specs/Features/README.md). The rules are written there, on this branch, not here.

## Live rules touched

**Rules read:** 285, all of `main` at `d268536`, 2027-01-01

| Rule | Effect | Why |
|---|---|---|
| `SETTINGS:BR2`, `BR3`, `BR5` | change | a third setting, which has no "By device" |
| `SETTINGS:BR9`, `BR10`, `VR5` | new | what a day of the shop is; what a change does; which names are taken |
| `PRICE:BR2`, `ADD:BR3`, `MAINT:BR6` | change | today is the day at the shop, no longer the UTC day |
| `PLACE:BR4`, `BR7` | change | the same for the price of an order and the year in its number |
| `QUERY:BR7`, `BR8` | change | days of the shop, and the time at the shop in the file |
| `VISIT:BR10` | change | the time zone that was set, by its region and city |
| `VISIT:BR14` | new | the hours without the time zone |
| `SHOP:BR1`, `BR2` | change | the time zone and its name leave the source |
| `FOLLOW:BR6` | change | its text says that the days of prices and of the export are UTC days |
| *Always true* 9 in `product.md` | change | a day is a day of the shop |
| `PRICE:BR5`, `MAINT:BR14`, `MENU:BR2`, `HOME:BR4` | keep | they say "today" or "a day", and mean the same one |
| *Always true* 4 and 5 | keep | orders stay as they are; for prices see finding 10 |
| `SETTINGS:BR1`, `BR4`, `BR6`, `BR7`, `BR8`, `VR4` | keep | they hold for the third setting as they are |
| `DEFAULTS:BR1` to `BR8` | keep | the time zone is no default; only the answer of the API grows |
| `MYSET:BR2`, `BR7`, `VR3` | keep | the time zone of a user stays their own; the list is used again |
| `VISIT:BR9`, `BR11` | keep | the opening hours stay in the source; the API of the site is no other site |
| `LANG:BR9` | keep | a refusal without a code is in English, see proposal P4 |
| `NAV:BR3` | keep | no new page |

No conflict is left: *Always true* 9 changes with the requester's "Agreed, correct it".

Conflict: the old and the new cannot both hold, so it is a question in [challenge.md](challenge.md). Keep: looks affected, and is not.

## Spec files

| # | File under `TpdTemplate.Specs` | New or change | What and why | Rules added or changed | State |
|---|---|---|---|---|---|
| 1 | `Features/Settings/site-settings-change-specs.md` | change | the setting, and the day of the shop | `SETTINGS:BR2`, `BR3`, `BR5`, `BR9`, `BR10`, `VR5` | approved |
| 2 | `Features/Settings/site-settings-defaults-specs.md` | change | the answer has the time zone; no rule changes | | approved |
| 3 | `Features/Products/product-price-schedule-specs.md` | change | the day of the shop | `PRICE:BR2` | approved |
| 4 | `Features/Products/product-add-specs.md` | change | the same | `ADD:BR3` | approved |
| 5 | `Features/Products/product-maintenance-specs.md` | change | the same | `MAINT:BR6` | approved |
| 6 | `Features/Orders/order-place-specs.md` | change | the same, and the year of the number | `PLACE:BR4`, `BR7` | approved |
| 7 | `Features/Orders/order-queries-specs.md` | change | the same, and the time in the file | `QUERY:BR7`, `BR8` | approved |
| 8 | `Features/FirstVisit/first-visit-page-specs.md` | change | the time zone that was set, and none | `VISIT:BR10`, `BR14` | approved |
| 9 | `Features/Shop/shop-identity-specs.md` | change | the time zone leaves the source | `SHOP:BR1`, `BR2` | approved |
| 10 | `Features/Settings/my-settings-follow-specs.md` | change | a text that would be wrong | `FOLLOW:BR6` | approved |
| 11 | `Features/Home/home-page-specs.md`, `Features/Languages/site-language-specs.md` | change | one edge case each | | approved |
| 12 | `Features/README.md`, `product.md`, `Support/glossary.md`, `Support/ticket-analysis-playbook.md` | change | map and graph; *Always true* 9; day of the shop; code `SETTINGS_TIME_ZONE_INVALID` | | approved |

**Collision:** none. The local branch `feature/adjust-product-stock` belongs to a feature that is done.

State: `to do`, `drafted` or `approved`.

## Steps

- [x] Read the product page and all live rules
- [x] Challenge the request: [challenge.md](challenge.md)
- [x] The requester confirmed this list of files: "Agreed, run it", 2027-01-01
- [x] Write or change each file above
- [x] Update the Spec Map
- [x] Challenge the drafts again, as the developer and as the tester
- [x] Approval, recorded in [README.md](../README.md)
