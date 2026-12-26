# Specs: challenge result

Owner: `manage-specs-agent`. What was tried against the requirement, and what it brought up.

**Verdict:** specs written and approved; no question is open

## Findings

| # | Statement challenged | The case that breaks it | Became |
|---|---|---|---|
| 1 | The administrator types the new stock | They see 10, a customer orders 3, they save 15: the 3 sold units are back in stock and nobody notices (`MAINT:BR11`) | decided: add or take away units |
| 2 | The administrator counts the shelf and types the number | Stock is what can still be ordered (glossary). Units of orders not handed over yet are on the shelf, but already taken out of stock | decided: same as 1 |
| 3 | Any amount can be taken away | More than the stock would make it negative (`ADD:BR5`, `PLACE:BR2`) | a rule: refused, nothing changes |
| 4 | An adjustment of 0 | Changes nothing, and is probably a mistake | question Q4 |
| 5 | An order is saved at the same moment | One of the two is refused with `CONCURRENCY_CONFLICT`; nothing was saved, so trying again is safe | a rule, as in `PLACE:VR9` |
| 6 | The same adjustment is sent twice | `+5` twice adds 10. Unlike a new total, an amount is not safe to repeat | question Q3 |
| 7 | A typing mistake | `+5000` instead of `+50` puts units on sale that do not exist | question Q2 |
| 8 | "Who changed it" is enough | The change history holds who, when, old and new, but not why | question Q1 |
| 9 | Only administrators see the action | The web client does not know who is an administrator: the API decides it, from the token or from a list of addresses | a slice of this feature: a signed-in user can ask whether they are an administrator, about themselves only |
| 10 | The product is deleted | It is hidden from every read (`MAINT:BR3`) | a rule: not found |
| 11 | The stock can always grow | It is a whole number with a largest value. Going past it would wrap the stock to a negative number: by an adjustment, or by a cancelled order that gives units back (`STATUS:BR5`), which cannot be refused | question Q5 |
| 12 | The answer always arrives | The connection can fail after the adjustment was saved. Sending it again would count it twice | an edge case: the web client says so and shows the current stock |
| 13 | The refusal names the stock | The conventions ask for a diagnostic when a refusal quotes a number | a new diagnostic, `PRODUCT_ADJUSTMENT_EXCEEDS_STOCK` |

Out of scope, for the requester to decide later: `MAINT:BR11` says two people do not overwrite each other. The code refuses only two saves at the same moment.
Two administrators who open a product and save its name one after the other do overwrite each other.

## Questions

| # | Question | Options and recommendation | Blocks | Answer (who, date) |
|---|---|---|---|---|
| Q1 | Must the administrator give a reason? | **a. No** (recommended: nothing shows the history yet, so nobody would read it) · b. optional text · c. required text. b and c need a new place to store it | inputs, history | a (requester, 2026-12-26) |
| Q2 | Is there a limit for one adjustment? | **a. 10000 units either way** (recommended: the limit of an order line, `PLACE:VR3`) · b. another limit · c. none | the limit rule | a (requester, 2026-12-26) |
| Q3 | What protects against sending an adjustment twice? | **a. The button is locked while it is being sent, and the new stock is shown afterwards** (recommended) · b. the API also recognises a repeated request: safer when the network fails, but more to build | the web client; with b also the API | a (requester, 2026-12-26) |
| Q4 | What does an adjustment of 0 do? | **a. It is refused** (recommended: it is probably a mistake) · b. it is accepted and changes nothing | `STOCK:BR4`, `STOCK:VR1` | a (requester, 2026-12-26) |
| Q5 | How high may an adjustment bring the stock? It can hold 2147483647 | **a. 1000000000** (recommended: far above any real stock, and cancelled orders still fit) · b. another limit | `STOCK:BR9`, `STOCK:VR4` | a (requester, 2026-12-26) |

An answer becomes a rule in the main spec. This table keeps who decided and why.
