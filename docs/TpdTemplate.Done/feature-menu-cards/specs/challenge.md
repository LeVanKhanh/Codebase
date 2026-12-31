# Specs: challenge result

Owner: `manage-specs-agent`. What was tried against the requirement, and what it brought up.

**Verdict:** ready, no question blocks a rule. Findings marked **to see** are choices the requester confirms by approving.

## Findings

| # | Statement challenged | The case that breaks it | Became |
|---|---|---|---|
| 1 | Visitors see the menu | The catalogue gives the exact stock to whoever may read it | `MAINT:BR14`: only an administrator gets the number, everybody else whether it can be ordered |
| 2 | Visitors see the menu | The product detail has the prices of the future | it still needs a sign-in: `MAINT:BR1` |
| 3 | A visitor fills the bag, then signs in to order | Today every change of the sign-in empties the bag, so the visitor would lose it at the worst moment | `MENU:BR11` |
| 4 | The bag is kept | Alice signs out and Bob signs in on the same screen | signing out still empties it: `MENU:BR11` |
| 5 | The currency of the shop can be configured | One currency, or a list to choose from? | a list, like the languages. With one currency there is nothing to choose, and the sample has only VND: `SHOP:BR7`. **To see** |
| 6 | The sample prices are in VND | The bag offers EUR, USD and GBP only | same feature, or the sample could not be ordered in its own money |
| 7 | An amount in VND | VND has no smaller unit, but amounts keep 2 decimals. A price converted to VND may differ by one dong from what is shown | not in the sample, where nothing is converted. Q1 |
| 8 | + and the chosen category are green in the design | `SHOP:BR3`: the primary colour marks the main action | the requester chose the tone of the page: `MENU:BR13`, `SHOP:BR3` stays |
| 9 | A search without accents | "đ" is a letter of its own, not a "d" with an accent; a database that ignores accents may still miss it | `MAINT:BR13` names it, with a scenario |
| 10 | Choosing a category empties the search field, in the design | Today both work together, and a link keeps both | they keep working together: `MENU:BR6` |
| 11 | The design hides the description on a phone | It was in the dialog of the product, which is not part of this feature: a phone would never show it | shown on every screen: `MENU:BR2`, `BR15`. **To see** |
| 12 | Each category has an icon in the design | A category has only a name. An icon would have to be chosen for each new one | out of scope, until categories are managed on the site. **To see** |
| 13 | The picture of a product is an address | A picture from elsewhere tells its owner who visits the shop, and may disappear | a file that comes with the site: `MAINT:BR16`, `SHOP:BR9` |
| 14 | The buttons of the design are 32 to 38 pixels wide | Hard to hit with a thumb | 44 × 44 pixels to touch: `MENU:BR14` |
| 15 | Georgia for the headings, as in the design | It has no "ố": "muối" falls apart in the pictures of the design. The name of the shop has the same font today | `SHOP:BR8`, with Lora as the font. **To see** |
| 16 | "Sign in to see the menu and place your order." | No longer true | another welcome text in the sample. **To see** |
| 17 | An update changes the name and the category | A request that does not know the description: keep it, or remove it? | removed, because an update replaces everything it covers: `MAINT:BR2` |
| 18 | A product without a picture | The first product of a new owner has none | a drawing: `MENU:BR3` |
| 19 | Not drawn in the design | dark mode, sold out, no price, loading, nothing found, more than one page, the action on the stock | `MENU:BR8`, `BR10`, `BR12`, `BR16`; dark mode is `SHOP:BR3`, `BR4` |
| 20 | Names of the sample are in Vietnamese | A visitor who reads English sees "Cà phê muối" | wanted: names are data of the shop (`LANG:BR2`) |
| 21 | One category is always chosen | An old link has a category that does not exist: no button was chosen, and nothing was found. From the review | it counts as "All": `MENU:BR5` |
| 22 | Everybody can search | A search of thousands of characters, or with a code that is no character, made the API fail. From the review | at most 100 characters: `MAINT:VR14`; such a code counts for nothing |

## Questions

| # | Question | Options and recommendation | Blocks | Answer (who, date) |
|---|---|---|---|---|
| Q1 | Should amounts in a currency without cents, such as VND, be kept as whole numbers? | a) leave it, as long as nothing is converted to VND (recommended for now); b) round to whole dong everywhere: prices, orders, conversion | nothing here; needed before a shop converts to VND | a) (requester, 2026-12-31) |
| Q2 | The rate service of `PLACE:BR5` has no rates for VND: found during the build, 2026-12-30. What should a shop do that sells in VND and in another currency? | a) nothing now: the sample sells in VND only, and the guide of the shop warns (done); b) another rate service, before a shop needs it | nothing here | a) (requester, 2026-12-31) |

An answer becomes a rule in the main spec. This table keeps who decided and why.
