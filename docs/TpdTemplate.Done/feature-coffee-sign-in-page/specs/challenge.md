# Specs: challenge result

Owner: `manage-specs-agent`. What was tried against the requirement, and what it brought up.

**Verdict:** specs written and approved; no question is open

## Findings

| # | Statement challenged | The case that breaks it | Became |
|---|---|---|---|
| 1 | The page has no app menu | Somebody who is already signed in opens the page, from a bookmark or the back button: today the menu leads them away, without it they are stuck | question Q1 |
| 2 | On a phone the button is visible without scrolling | "A phone" has no size, and a tablet is neither phone nor computer | question Q2 |
| 3 | The page shows the name of the shop | One step further the header and the browser tab say "TpdTemplate" | question Q3 |
| 4 | Afterwards the visitor is back on the page they wanted | That page is written in the link, so somebody can send a link that names another site | a rule: never another site. The code already does this |
| 5 | Signing in with Google works | Google accepts the visitor but the API refuses the token (Google is not enabled there, or for another client id): the visitor lands on the sign-in page again, with no reason | out of scope, as today; an edge case in the spec |
| 6 | Wood and green everywhere | Red for a refusal and the colours of an order status carry a meaning | an edge case: they stay |
| 7 | "Easy to read" | Nobody can test that | a rule with the usual measure for text, a contrast of 4.5 to 1, for the colours of the shop |
| 8 | A coffee picture | Everybody who takes this repository gets the picture too, and must be allowed to use it | a rule: its source and licence are noted |
| 9 | The colours belong to the sign-in page | Whoever builds the next page would not look for them there | a spec of its own, `SHOP:`, which the sign-in spec uses |
| 10 | "Sign in to see the menu" | True today: nobody sees the products without signing in (`MAINT:BR1`). A public menu would make the text wrong | kept; change the text with that feature |
| 11 | All text is easy to read | The labels for an order status and "Out of stock" exist already and use the standard colours of the UI library. In light mode those reach about 2 to 1 (green, yellow) and 4 to 1 (red) on white | out of scope: not part of the look of the shop. Worth a small change of its own |

## Questions

| # | Question | Options and recommendation | Blocks | Answer (who, date) |
|---|---|---|---|---|
| Q1 | What does somebody see who is already signed in and opens the sign-in page? | **a. They go straight to the page they wanted, or to the products** (recommended) · b. the sign-in page, as today: without a menu it is a dead end | `SIGNIN:BR6` | a (requester, 2026-12-26) |
| Q2 | From which size on does the page have two halves, and on which phone must the button be visible? | **a. Two halves from 1024 pixels wide, a banner below that; the button is visible on 375 × 667, a small phone** (recommended) · b. other sizes | `SIGNIN:BR7`, `SIGNIN:BR8` | a (requester, 2026-12-26) |
| Q3 | Does the shop's name also replace "TpdTemplate" in the header and in the browser tab? | **a. Yes** (recommended: one name everywhere) · b. only on the sign-in page for now | `SHOP:BR5` | a (requester, 2026-12-26) |

An answer becomes a rule in the main spec. This table keeps who decided and why.
