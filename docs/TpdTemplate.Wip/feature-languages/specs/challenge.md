# Specs: challenge result

Owner: `manage-specs-agent`. What was tried against the requirement, and what it brought up.

**Verdict:** ready, no question is open

## Findings

| # | Statement challenged | The case that breaks it | Became |
|---|---|---|---|
| 1 | The main language is English | A guest in Vietnam opens the site of a Vietnamese shop for the first time and gets English | Q1 |
| 2 | The site is translated | Refusals come from the API, in English. Those of a business rule carry a code. Those about a field carry only text, in `errors` | Q2 |
| 3 | A refusal is translated by its code | "Not enough stock for: {SKUs}." names products; the code alone does not. For this one the diagnostic lists them | the translation keeps what the user needs to act; how, is settled in the specs |
| 4 | Each detail of the shop is set in one place (`SHOP:BR2`) | "Menu" and the welcome text need a value per language | Q3; "one place" stays true: one place with a value for each language |
| 5 | No text but the shop's own uses the words "Menu" and "bag" (`SHP_ANY_SIT_HP_004`) | A Vietnamese message may use the Vietnamese word by accident | the scenario holds for every language |
| 6 | Everything the user reads is translated | The confirmation e-mail is written by the server, which does not know the language of the customer | Q4 |
| 7 | The specs quote messages in English (`SIGNIN:VR1`, `NAV:BR4` and others) | Would every spec need every language? | no: a spec quotes the English text, and one new rule says that the others say the same |
| 8 | The switch changes the language at once | A form with an error message on screen, a filled bag, an open dialog | what was typed stays; messages on screen change too |
| 9 | The browser remembers the choice | The remembered language is no longer offered by the shop; the browser refuses to store anything | the first-visit rule applies again |
| 10 | Browser language | It says `vi-VN`, `en-GB` or a list such as `fr, vi, en` | the first one that the shop offers, regions ignored |
| 11 | Amounts follow the language | `1,234.50` and `1.234,50` are the same amount. A user who switches must not take it for another price | only the way of writing changes; the currency of an amount never does |
| 12 | Amounts in the money of the shop | The bag offers EUR, USD and GBP only: VND cannot be chosen, whatever the language | out of scope: B10 in the idea |
| 13 | A name for each page | The title of the browser tab is set when a page opens; it would stay in the old language after switching | the tab changes too |
| 14 | A screen reader reads the page | `index.html` says `lang="en"` for ever: Vietnamese would be read with English sounds | the page says its language |
| 15 | Google's sign-in button | Google draws it, in a language of its own choice | the chosen language is asked for if Google allows it. Not checked: for the development plan |
| 16 | Status of an order | "Pending" comes from the API and is shown as it is | the site translates the status; what the API sends does not change |
| 17 | Sharing a link | The address does not say the language, so the reader gets their own | wanted; a language in the address would change every link. Out of scope |
| 18 | Whoever takes the site over offers one language only | A switch with one choice is useless | no switch then: `LANG:BR13` |
| 19 | "Otherwise English" on the first visit (Q1) | A shop that offers Vietnamese only, or wants it as its main language: English would be wrong there | the shop names its main language, English in the sample: `LANG:BR1`, `BR5`. **For the requester to see when approving** |
| 20 | Every message on screen changes at once | "Cappuccino added" disappears after a few seconds | such a confirmation is exempt: `LANG:BR4` |
| 21 | Numbers follow the language | The stock is shown as `1200` today, without a separator | it becomes `1,200`, in English too: `LANG:BR8` |
| 22 | A refusal without a code stays English | Its heading, "Validation Failure", comes from the API as well | the heading is the site's own: `LANG:BR9` |
| 23 | A user writes to support with a message in Vietnamese | Support looks for the English text | a line in the playbook |
| 24 | Every code a page can receive is listed (review) | The stock changes while an order is being placed: `PRODUCT_STOCK_INSUFFICIENT`, without numbers | listed under Output of the languages spec, with a text that names no number: `LANG:BR9` |
| 25 | The API gives no reason (review) | It refuses with an empty 403: "try again later" is wrong advice | a refusal is called a refusal: `LANG:BR11` |

Checked: Nuxt UI, already installed, brings its own texts (close, next page, no data) in English and in Vietnamese. No library for translations is installed; choosing one belongs to the
development plan.

## Questions

| # | Question | Options and recommendation | Blocks | Answer (who, date) |
|---|---|---|---|---|
| Q1 | Which language does somebody see on their first visit? | **a. The one of their browser if the shop offers it, otherwise English** (recommended: a Vietnamese guest reads Vietnamese at once, a tourist English) · b. always English | `LANG:BR5` | a: "Agreed, write the specs" (requester, 2026-12-30) |
| Q2 | What happens to refusals about a field that the API writes in English only? | **a. The site translates every refusal with a code, and its forms check the same limits themselves with translated messages; the rare rest stays English. The API adds codes for fields with the first form that needs them, "Manage products"** (recommended: no change to the API now, and today's pages are covered) · b. the API adds the codes for all fields now · c. the API answers in the language of the user: translations in two places | `LANG:BR9`, `BR10` | a: "Agreed, write the specs" (requester, 2026-12-30) |
| Q3 | Which details of the shop have a value per language? | **a. The welcome text and the words "Menu" and "My bag"; the name stays one name** (recommended) · b. the name too | `SHOP:BR1`, `BR2` | a: "Agreed, write the specs" (requester, 2026-12-30) |
| Q4 | In which language is the confirmation e-mail? | **a. English for now; it gets its language when online payment changes what the e-mail says** (recommended: the order would have to remember a language, and the e-mail is rewritten then anyway) · b. in the language of the order, in this feature | `PLACE:BR8` | a: "Agreed, write the specs" (requester, 2026-12-30) |

An answer becomes a rule in the main spec. This table keeps who decided and why.
