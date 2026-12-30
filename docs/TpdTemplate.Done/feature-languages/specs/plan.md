# Specs: action plan

Owner: `manage-specs-agent`. Lists what changes in the [specs](../../../TpdTemplate.Specs/Features/README.md). The rules are written there, on this branch, not here.

## Live rules touched

**Rules read:** 154, all of `main` at `157e49f`, 2026-12-30

| Rule | Effect | Why |
|---|---|---|
| `LANG:BR1` to `LANG:BR15` | new | which languages, first visit, switching, remembering, missing texts, dates and amounts, refusals |
| `SHOP:BR1` | change | the languages offered join the identity of the shop |
| `SHOP:BR2` | change | still one place, with a value per language where the text differs (Q3) |
| `NAV:BR6` | change | the top of the page also has the switch for the language |
| `SIGNIN:BR7` | change | the sign-in page has it too, in the corner with the switch between light and dark |
| `SHOP:BR5` | keep | the name is everywhere, the same in each language (Q3) |
| `NAV:BR3` to `BR5`, `NAV:BR7`, `SIGNIN:VR1` to `VR4` | keep | they quote the English text; the new spec covers the others |
| `NAV:BR9` | keep | the model for remembering: the browser, not the person |
| `NAV:BR10`, `NAV:BR15` | keep | they hold in every language, and for the new switch |
| `SIGNIN:BR8` | keep | the Google button stays visible at 375 × 667; its scenario now runs in both languages |
| every `VR` with a message | keep | the API goes on answering in English, with the same codes (Q2) |
| `PLACE:BR8` | keep | the e-mail stays English for now (Q4) |
| `QUERY:BR8` | keep | the columns of the export stay English; for administrators only |
| `MAINT:BR7`, `MAINT:BR9` | keep | names of products and categories are the owner's and are not translated |

No conflict, and nothing under *Always true* in `product.md` is broken.

Conflict: the old and the new cannot both hold, so it is a question in [challenge.md](challenge.md). Keep: looks affected, and is not.

## Spec files

| # | File under `TpdTemplate.Specs` | New or change | What and why | Rules added or superseded | State |
|---|---|---|---|---|---|
| 1 | `Features/Languages/site-language-specs.md` | new | the language of the site, from the first visit to a missing text | `LANG:BR1`–`BR15` | approved |
| 2 | `Features/Shop/shop-identity-specs.md` | change | languages offered, values per language; scenarios `HP_006`, `HP_007` new | `SHOP:BR1`, `BR2` | approved |
| 3 | `Features/Navigation/app-navigation-specs.md` | change | the switch at the top of the page; scenario `BR_002` changed | `NAV:BR6` | approved |
| 4 | `Features/Auth/sign-in-specs.md` | change | the switch on the sign-in page; scenarios `HP_003`, `HP_004` changed | `SIGNIN:BR7` | approved |
| 5 | `Features/README.md` | change | row 13, graph, layout exception | | approved |
| 6 | `product.md` | change | the shop owner also sets the languages; what stays English | | approved |
| 7 | `Support/glossary.md`, `Support/ticket-analysis-playbook.md` | change | "Main language"; messages quoted in another language | | approved |

**Collision:** none, no other feature is in progress.

State: `to do`, `drafted` or `approved`.

## Steps

- [x] Read the product page and all live rules
- [x] Challenge the request: [challenge.md](challenge.md)
- [x] The requester confirmed this list of files: "Agreed, write the specs", 2026-12-30
- [x] Write or change each file above
- [x] Update the Spec Map
- [x] Challenge the drafts again, as the developer and as the tester
- [x] Approval, recorded in [README.md](../README.md)
