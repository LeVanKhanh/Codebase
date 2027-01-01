# TpdTemplate — Ticket Analysis & Root-Cause Playbook

How to turn a TpdTemplate ticket into **an identified problem and one root cause**, using the specs as
the rule of record and the live API as the evidence. The companion file
[`ticket-closing-actions.md`](ticket-closing-actions.md) turns that root cause into **actions that
close the ticket**.

Primary reader: the **users-support-agent** — this is the detail behind its
*Triage → Ground → Reproduce → Decode the diagnostic → Diagnose* steps. Also usable by a human
support agent.

**Order matters.** §1 identify → §2 route → §3 ground in the spec → §4 pull live data →
§5 decode the refusal → §6 pattern check → §7 name one root cause → §8 label the confidence.
Never state a root cause before §3 (the rule) and §4/§5 (the evidence) are both filled in.

---

## 1. Intake — the facts that decide the answer

A ticket is only analysable once these are known. Titles like "problem with my order" carry none of
them, so **read the full description before classifying**, then fill this table.

| Fact | Why it decides the outcome | If missing, ask |
|---|---|---|
| **User** (account e-mail and how they sign in) | Orders belong to an identity; the same e-mail through two providers is two customers | "Which account are you signed in with, and through which provider?" |
| **Role** (customer or administrator) | Confirming, exporting and catalogue changes are for administrators | "Are you an administrator?" |
| **Feature** (order · status change · export · product · price · category · registration) | Selects the spec that governs it (§3) | "Which screen or action were you on?" |
| **Entity** (order number or id, product SKU or id) | Needed to fetch the data | "Which order number or product reference?" |
| **When** (date and time, with timezone) | Prices are dated and stock moves: judge the action at its own moment | "When did it happen?" |
| **Expected vs. observed** + the **exact error text** | The message maps straight to a `VR` and often to an error code (§5) | "What did you expect and what did you get? The full error details help more than the sentence" |
| **Environment** (DEV / STAGING / PROD) | Each has its own data | "Which address were you using?" |

**The date is decisive.** An order keeps the price in force on the day it was placed, by the clock at the shop. A total that
looks wrong against *today's* price can be perfectly correct.

---

## 2. Identify the problem — triage tree

```
"TpdTemplate did something wrong"
├── An order was refused ........................................ Pattern A · B   → go straight to §5
├── The status of an order can't be changed ..................... Pattern C
├── A price or a total looks wrong .............................. Pattern D
├── A product can't be found, changed or deleted ................ Pattern E
├── "Someone else changed it first" ............................. Pattern F
├── "I can't see or do X" ....................................... Pattern G
├── No confirmation e-mail ...................................... Pattern H
└── None of the above → is the feature even specified? .......... Spec Map "Not covered" → route to manage-specs-agent
```

Then classify the **kind** of ticket, because it changes the destination: **question** (educate),
**bug** (reproduce → file), **feature request / pending decision** (route to product, don't promise).

---

## 3. Ground in the spec — before touching data

Get the one spec that governs the behaviour through the **[Spec Map](../Features/README.md)**, and pull out:

1. the **BR** that explains the intended behaviour,
2. the **VR** that would produce the observed refusal, with its **exact error string**,
3. the **API + handler** the ticket exercised (so you reproduce the same path),
4. the `.feature` scenario that pins it (cite it in a defect).

Two grounding rules:

- **When a spec and the code disagree, the code under `src/` tells you what happens.** Cite the BR/VR as
  the rule, verify the behaviour in code, and report the drift.
- **If no spec covers the feature** (see the Spec Map's *Not covered* list), do **not** invent a rule.
  Root-cause from the error (§5) and the code, say explicitly that no live spec exists, and flag the
  gap to manage-specs-agent.

---

## 4. Pull live evidence — the real-time data matrix

Reproduce with real data every time; never assert a stock, status or price from memory. All calls are
reads (GET) of **one** environment: name it, and check it is the one the ticket is about. How to reach it is in
the `live-system` slot of the [solution profile](../../TpdTemplate.Architecture/SolutionProfile/README.md). An invalid token is fixed, never worked around.

| Question you need answered | Call | Read these fields |
|---|---|---|
| What exactly is this order? | `GET /api/v1/orders/{id}` | `status`, `placedDate`, `total`, `currency`, `lines` (`productId`, `productName`, `quantity`, `unitPrice`) |
| Which orders does this account have? | `GET /api/v1/orders` `{status, page, limit}` | `items`, `totalItems` — **of the token's owner**, never of the requester |
| What is the stock now? | `GET /api/v1/products/{id}` | `stockQuantity` — now, not at the time of the refusal: that number is in the diagnostic (§5) |
| Which price applied on a date? | `GET /api/v1/products/{id}` | `prices`: the latest `effectiveFrom` that is not after the date |
| Is the product in the catalogue, at which price today? | `GET /api/v1/products` `{search, categoryId, orderBy, descending, page, limit}`, without signing in | `items`, `price`, `currency`, `canBeOrdered`; `stockQuantity` only for an administrator, null for others (`MAINT:BR14`) |
| Which categories exist? | `GET /api/v1/categories` | `categoryId`, `name` |
| Is this account a customer? | `GET /api/v1/customers/me` | 404 `CUSTOMER_NOT_REGISTERED` = not registered — again for the token's owner |

- **Statuses are names on the wire** (`Pending`, `Confirmed`, `Cancelled`), numbers in the database.
- **The order id is in its number:** `ORD-2026-000123` is order 123.
- **The API answers as the owner of the token.** Reading someone else's order needs an administrator's token;
  a 404 with a customer's token proves nothing.
- **Who changed a status or a stock, and when**, is in the change history. No endpoint exposes it: ask
  engineering to read `EntityChangeHistory`.
- `GET /api/v1/orders/export` returns a spreadsheet, not JSON: ask an administrator to download it.

**Reproducing a refusal.** Your access is read-only, so you cannot re-submit the request that failed. Ask for
the full error payload (§5), or rebuild the case from the rule (§3) and the data.

---

## 5. Decode the refusal — the fastest root cause

Every refusal decided by the application has the same body:

```json
{
  "type": "…", "title": "Validation Failure", "status": 422, "traceId": "…", "detail": "Not enough stock for: KEYB.",
  "errorCode": "ORDER_STOCK_INSUFFICIENT",
  "errors": { "ORDER_STOCK_INSUFFICIENT": ["Not enough stock for: KEYB."] },
  "diagnostic": { "schemaVersion": "1.0", "requestType": "Order", "kind": "StockInsufficient",
                  "data": { "lines": [ { "productId": 2, "sku": "KEYB", "requestedQuantity": 4, "availableQuantity": 3 } ] } }
}
```

**Always ask for the complete payload, not just the sentence.** The user may have read the sentence in another language (`LANG:BR9`); the payload is always in English. The numbers in `diagnostic.data` were computed at
the moment of the refusal; no later read can reconstruct them.

How to read it:

1. **`errorCode` is set** → look it up in §5.1 or §5.2.
2. **422 with `errorCode` null** → a field rule. The keys of `errors` are property names: go to §5.3.
3. **400 without `errorCode`** → the framework could not read the request (missing field, wrong type, unknown
   status name). The client sent something malformed.
4. **401 / 403 without a body** → the sign-in or the endpoint's policy: Pattern G.
5. **500 without `errorCode`** → not a refusal: an unhandled failure. Take the `traceId` and the time to observability-agent.

`detail` says why in one line. For a 422 it is every message of `errors`, joined; `errors` also says which field or code each one belongs to.

### 5.1 Refusals with a diagnostic

Contract: `src/TpdTemplate.Application/Common/Exceptions/ValidationDiagnosticCatalog.cs` (codes, kinds, payloads),
serialized by `ExpectedExceptionHandler`. **A new diagnostic code needs its row here.**

| `errorCode` | `requestType` / `kind` | `diagnostic.data` | How to read it |
|---|---|---|---|
| `ORDER_STOCK_INSUFFICIENT` | `Order` / `StockInsufficient` | `lines[]`: `productId`, `sku`, `requestedQuantity`, `availableQuantity` | One entry per **short** product; the others were fine. `requestedQuantity` is the **sum** of all lines on that product, so it can exceed what any single line shows. `availableQuantity` is the stock at that moment: if it is higher today, stock was given back since (an order was cancelled), and the order can be tried again. Rule: `PLACE:BR2`, `PLACE:VR6` |
| `PRODUCT_ADJUSTMENT_EXCEEDS_STOCK` | `Product` / `AdjustmentExceedsStock` | `productId`, `sku`, `adjustment`, `availableQuantity` | An administrator took away more than there was at that moment; an order may have come first. Rule: `STOCK:BR3`, `STOCK:VR3` |

### 5.2 Every other error code

| `errorCode` | HTTP | Meaning | Rule |
|---|---|---|---|
| `ORDER_NOT_FOUND` | 404 | The order does not exist, **or belongs to someone else** | `QUERY:VR1`, `STATUS:VR4` |
| `ORDER_NOT_ELIGIBLE` | 422 | At least one order of the batch cannot make the transition; the message names them. Nothing was changed | `STATUS:VR5` |
| `ORDER_CONFIRM_FORBIDDEN` | 403 | A customer tried to confirm | `STATUS:VR3` |
| `ORDER_CURRENCY_NOT_SUPPORTED` | 422 | The exchange rate provider does not know the order currency | `PLACE:VR7` |
| `CUSTOMER_NOT_REGISTERED` | 422 on `POST /orders`, 404 on `GET /customers/me` | The signed-in account is not a customer | `PLACE:VR4`, `CUST:VR6` |
| `CUSTOMER_ALREADY_REGISTERED` | 422 | The account is a customer already | `CUST:VR4` |
| `CUSTOMER_EMAIL_MISSING` | 422 | The token carries no e-mail address: a setting of the identity provider | `CUST:VR3` |
| `PRODUCT_NOT_FOUND` | 404 | The product does not exist **or was deleted** | `MAINT:VR4`, `PLACE:VR5`, `PRICE:VR3`, `STOCK:VR2` |
| `PRODUCT_HAS_PENDING_ORDERS` | 422 | A pending order blocks the deletion | `MAINT:VR5` |
| `PRODUCT_STOCK_TOO_HIGH` | 422 | The adjustment would bring the stock above 1000000000 | `STOCK:VR4` |
| `PRODUCT_PRICE_NOT_FUTURE` | 422 | The new price would start today or in the past, by the day at the shop | `PRICE:VR4` |
| `PRODUCT_PRICE_DUPLICATE` | 422 | A price already starts on that day | `PRICE:VR5` |
| `PRODUCT_PRICE_CURRENCY_CHANGED` | 422 | The new price is not in the currency of the product | `PRICE:VR6` |
| `CONCURRENCY_CONFLICT` | 409 | Someone else saved first, or created the same SKU, category or customer | Pattern F |
| `EXTERNAL_SERVICE_FAILED` | 502 | The exchange rate provider failed or has no rate for the pair; `detail` starts with the service name | `PLACE:VR8` |

Invariants of the domain. An earlier check normally answers first, so seeing one of these is itself a finding: report it.

| `errorCode` | HTTP | Meaning |
|---|---|---|
| `PRODUCT_STOCK_INSUFFICIENT` | 422 | The stock moved while the order was being placed; no diagnostic. A retry settles it |
| `PRODUCT_PRICE_MISSING` | 422 | The product has no price in force on the day of the order |
| `PRODUCT_STOCK_NEGATIVE` | 422 | A product would start with a negative stock |
| `PRODUCT_QUANTITY_INVALID` | 422 | A stock movement of zero or less |
| `ORDER_EMPTY` | 422 | An order without lines |
| `ORDER_QUANTITY_INVALID` | 422 | An order line of zero or less |
| `ORDER_STATUS_TRANSITION_INVALID` | 422 | A forbidden transition |
| `MONEY_NEGATIVE` | 422 | A negative amount |
| `MONEY_CURRENCY_INVALID` | 422 | Not a three-letter code |
| `MONEY_CURRENCY_MISMATCH` | 422 | Two currencies added together |
| `MONEY_RATE_INVALID` | 422 | The provider returned a rate of zero or less |
| `SITE_SETTINGS_INVALID` | 422 | A site setting with a value that it cannot have |
| `USER_SETTINGS_INVALID` | 422 | One's own setting with a value that it cannot have |

### 5.3 Field rules (422, `errorCode` null)

These codes exist in the catalogue but are **never sent**: only their message is, under the name of the property.
Match the message to the `VR` of the spec.

| Catalogue code | Message | Where |
|---|---|---|
| `REQUIRED` | "{field} must be provided." | every command |
| `MAX_LENGTH` | "{field} must be at most {n} characters long." | names, SKU, description, `Search` of the catalogue |
| `GREATER_THAN` | "{field} must be greater than {n}." | `Price` |
| `NOT_NEGATIVE` | "{field} cannot be negative." | `StockQuantity` |
| `CURRENCY_INVALID` | "{field} must be a three-letter ISO 4217 code." | `Currency` |
| `NOT_SORTABLE` | "Cannot sort by '{column}'." | `OrderBy` of the catalogue |
| `ORDER_STATUS_NOT_ALLOWED` | "An order can only be changed to Confirmed or Cancelled." | `Status` |
| `PRODUCT_SKU_EXISTS` | "A product with SKU '{sku}' already exists." | `Sku`; may be a **deleted** product |
| `CATEGORY_NOT_FOUND` | "Category {id} does not exist." | `CategoryId` |
| `CATEGORY_NAME_EXISTS` | "A category named '{name}' already exists." | `Name` of a category |
| (no code) | "Picture must be a file name such as 'latte.webp', at most 64 characters long." | `Picture` of a product |
| (no code) | "Quantity must be between 1 and 10000." | `Lines[n].Quantity` |
| (no code) | "Quantity must be between -10000 and 10000, and not 0." | `Quantity` of a stock adjustment |
| (no code) | "'To' must not be before 'From', and the period cannot exceed 366 days." | `To` of the export |
| `SETTINGS_LANGUAGE_INVALID` | "Language must be 'device', or a language code of two or three lower-case letters." | `Language` of the site settings |
| `SETTINGS_APPEARANCE_INVALID` | "Appearance must be ByDevice, Light or Dark." | `Appearance` of the site settings |
| `SETTINGS_TIME_ZONE_INVALID` | "TimeZone must be the name of a time zone, such as 'Asia/Ho_Chi_Minh'." | `TimeZone` of the site settings |
| `SETTINGS_NOTHING_NAMED` | "Name at least one setting to change." | `Settings`, for a change of the site settings that names none |
| `USER_SETTINGS_LANGUAGE_INVALID` | "Language must be 'site', 'device', or a language code of two or three lower-case letters." | `Language` of one's own settings |
| `USER_SETTINGS_APPEARANCE_INVALID` | "Appearance must be BySite, ByDevice, Light or Dark." | `Appearance` of one's own settings |
| `USER_SETTINGS_TIME_ZONE_INVALID` | "TimeZone must be 'device', or the name of a time zone such as 'Asia/Ho_Chi_Minh'." | `TimeZone` of one's own settings |
| `USER_SETTINGS_NOTHING_NAMED` | "Name at least one setting to change." | `Settings`, for a change of one's own settings that names none |

---

## 6. Pattern check — symptom → ordered checks → cause

Work the checks **in order** and stop at the first that explains the ticket. Rule references use the citation
prefixes of the [Spec Map](../Features/README.md).

| # | Symptom | Check in this order | Most-likely cause |
|---|---|---|---|
| **A** | "It says there is not enough stock, but there is" | 1. the diagnostic (§5.1): requested against available; 2. several lines on one product? 3. time of the refusal against the stock now; 4. pending orders, which already hold stock | Working as designed: stock is reserved when an order is **placed**, not when it is confirmed (`PLACE:BR3`) |
| **B** | "My order is refused" for another reason | 1. `errorCode` (§5.2) or the field (§5.3); 2. is the account registered? 3. was the product deleted? 4. order currency against product currency; 5. 502: is the rate provider down? | The rule the code names. A 502 is an outage: orders in the products' own currency still work (`PLACE:BR6`) |
| **C** | "I can't confirm / cancel this order" | 1. current `status`; 2. allowed transition (`STATUS:BR1`); 3. role: only an administrator confirms; 4. a batch? find the one ineligible order; 5. whose order is it? | `Cancelled` is final, or one order refused the whole batch (`STATUS:BR2`) |
| **D** | "The price / total is wrong" | 1. `placedDate`; 2. the price version in force on that day at the shop (`SETTINGS:BR9`), and whether the time zone of the shop was changed since: the change history of the site settings says so; 3. order currency: converted per unit and rounded, then multiplied (`PLACE:BR5`); 4. compare with the order's `unitPrice` | A later price change does not alter an order (`PLACE:BR4`); or a new price has not started yet (`PRICE:BR5`) |
| **E** | "The product is missing / can't be added / can't be deleted" | 1. `GET /products/{id}`: 404 = deleted; 2. search, category filter and page used; 3. the message (§5.3); 4. pending orders on it | Soft delete: hidden, SKU still reserved (`MAINT:BR3`, `ADD:BR2`), or a pending order blocks the deletion (`MAINT:BR4`) |
| **F** | "The data was changed by someone else" (409) | 1. reload and retry: does it pass? 2. did somebody really touch the entity? an order on the product counts | Working as designed (`MAINT:BR11`). A **repeatable** 409 with nobody else involved is a defect |
| **G** | "I can't see or do this" | 1. **401**: token missing, expired or from an unknown provider; 2. **403**: signed in, not an administrator; 3. **404** on an order: someone else's; 4. empty list of orders: not registered, or registered through another provider (`CUST:BR3`) | Access or a second identity, rarely a defect |
| **H** | "I never received the confirmation" | 1. does the order exist? then the order is fine; 2. is an e-mail provider configured? the default sender only logs; 3. telemetry of the `OrderPlaced` notification at that time (observability-agent); 4. e-mail stored at registration | The e-mail is a background side effect (`PLACE:BR8`): its failure never touches the order |

---

## 7. Name exactly one root cause

Pick the **deepest applicable** category — it determines the closing action
([`ticket-closing-actions.md`](ticket-closing-actions.md) §2).

| Root cause | It means | Typical evidence | Closes by |
|---|---|---|---|
| **Lack of knowledge** (working as designed) | The rule fired correctly; the expectation was wrong. **Test it first** | rule and data agree; the diagnostic's numbers add up | explaining the rule |
| **Configuration** | Missing or incorrect setting: identity provider, e-mail provider, external service address, connection string | the setting read by its owner | a configuration change by its owner |
| **Source data** | Wrong product, price, stock or category; wrong rate from the provider | the data disagrees with reality, the rule was applied correctly | the owner of the data |
| **Access / permission** | Identity or role prevents the action | 401 / 403, the role claim, the provider used | the identity administrator |
| **Real defect** | Correct inputs, correct configuration, **output still contradicts the BR/VR** | a reproduction that contradicts the cited rule | a filed defect and a fix |
| **Pending decision / feature request** | The behaviour isn't settled, or the capability doesn't exist | no BR covers it, or it is only on the branch of a feature | a product decision — never a promise |
| **Missing spec** | The feature ships but has no spec (Spec Map *Not covered*) | error and code only | a spec from manage-specs-agent |
| **Out of scope** | Another product, infrastructure outside TpdTemplate, a withdrawn ticket | — | redirection |

---

## 8. Label the confidence — never state a cause as proven when it isn't

| Label | When | Consequence |
|---|---|---|
| **CONFIRMED** | The rule explains it **and** live API data reproduces it **and** nothing in the requester's own evidence contradicts it | State the cause plainly; act on it |
| **POTENTIAL** | Any of: a needed call failed or was denied (401/403/404/5xx) · the date or the entity is assumed rather than known · a setting was inferred rather than read · the requester's screenshot disagrees with the API | Phrase it as *"most likely …, to confirm"*; the **first** closing action is the support cross-check, before any reply is sent or anything is escalated |

A disagreement between the API and the requester's screenshot is **itself a finding** (stale page, other
environment, other account) — report it; don't quietly pick the side that fits.

---

## 9. Traps — looks like a bug, is not

- **Stock goes down before anyone confirms.** Placing the order reserves it (`PLACE:BR3`).
- **Today's stock is not the refusal's stock.** Trust the diagnostic.
- **"Not found" can mean "not yours".** Someone else's order answers 404 on purpose (`QUERY:BR1`, `STATUS:BR4`).
- **Batch status changes are all or nothing.** "The others were fine" is not evidence of a problem: one order
  refuses them all (`STATUS:BR2`).
- **A deleted product keeps its SKU.** "Already exists" for a product nobody can see is correct (`ADD:BR2`).
- **A price scheduled for today is refused.** Tomorrow, by the day at the shop, is the earliest (`PRICE:BR2`).
- **Days are days of the shop** (`SETTINGS:BR9`). For a user in another time zone, "today" can be another day than for the application.
- **"No price yet" on every new product, all of a sudden.** Somebody changed the time zone of the shop to one further west: today moved back by a day (`SETTINGS:BR10`).
- **An outage of the rate provider may go unnoticed.** Rates are cached, and the last known one is served for up to
  12 hours, so some currencies can work while others fail.
- **An administrator's "my orders" is not everybody's orders** (`QUERY:BR3`).
- **The message can be more confusing than the rule.** If a ticket is really about an unintelligible message, that is a
  **UX defect worth filing separately** from the rule question.
