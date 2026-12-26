# TpdTemplate — Ticket Closing Actions & Standard Responses

What to **do and send** once [`ticket-analysis-playbook.md`](ticket-analysis-playbook.md) has produced
a root cause. Every ticket ends with a named outcome, an owner, and a condition under which it may be
closed — never with "investigated".

Primary reader: the **users-support-agent** (manual:
[`SKILL.md`](../../../TpdTemplate.Agents/UsersSupportAgent/SKILL.md)) — this is the detail behind its
*Resolve & suggest closing actions → Escalate/file → Report* steps.

**Prerequisite:** a root cause (playbook §7) **and** a confidence label (playbook §8). If the cause is
**POTENTIAL**, the first action below is always the §4 cross-check — before any reply is sent or
anything is escalated.

---

## 1. The investigation report

Write this for every ticket, in order. Fields 3–5 are the evidence; **6 and 7 may not be filled before
them**.

```
1. Summary input   : ticket id · requester · user (account / role) · env (DEV|STAGING|PROD)
                     feature · order number / product SKU · date of the action
2. Issue           : what the requester reports, in 1–2 lines + kind (question | bug | feature request)
3. Expected result : what they expected AND what the rule says
                     → cite the spec BR/VR + the exact error string (Spec Map row)
4. Live data check : the API calls made and their values
                     → order (status, lines, total), product (stock, price in force on the date), customer
5. Diagnostic      : errorCode + diagnostic requestType/kind + the data numbers, when there is one
                     → decoded per playbook §5; say explicitly if no diagnostic was available
6. Root cause      : exactly ONE category (playbook §7) + confidence CONFIRMED | POTENTIAL
7. Closing actions : the ordered actions from §2 below — outcome, owner, artifact, and the condition
                     to close. Plus the ready-to-send reply (§3–§4)
8. Cross-check     : how support confirms field 6 without API/code access (§4)
```

Sharing outside support (e.g. with a PO) is **on explicit request only** — a short summary via
`teams_post_message`, outcome and next step, not the raw evidence trail.

---

## 2. Closing-action catalogue — by root cause

Actions are ordered: do them top to bottom. "Close when" is the gate; "Do **not** close if" are the
traps that make a ticket bounce back.

### Lack of knowledge (working as designed)

| | |
|---|---|
| **Actions** | 1. Send the §3A shell + the matching §4 body, quoting the actual numbers from the data or the diagnostic. 2. If the same misunderstanding recurs, propose a help text to product (don't write product docs here). |
| **Owner** | Support (reply) |
| **Artifact** | The requester reply. No work item. |
| **Close when** | The reply is sent and cites the rule + the real numbers. |
| **Do not close if** | The rule was quoted but never verified against live data, or the requester's numbers still don't match the explanation. |

### Configuration

| | |
|---|---|
| **Actions** | 1. Name the exact setting (`Authentication:Providers`, `ExternalServices:ExchangeRateBaseAddress`, the e-mail provider…) and the environment. 2. Say what it is now and what it would need to be — never quote a secret. 3. Route to the environment owner. |
| **Owner** | Environment owner |
| **Artifact** | Configuration-change request |
| **Close when** | The change is applied and the original action re-verified. |
| **Do not close if** | The requester was told "it's a configuration" without which setting. |

### Source data

| | |
|---|---|
| **Actions** | 1. State the field and the value TpdTemplate read (stock, price version, category, exchange rate). 2. Route to the data owner (§5). 3. Tell the requester what will change once it is fixed — and that an order already placed keeps its price. |
| **Owner** | Catalogue administrator, or the provider of the rates |
| **Artifact** | Handover to the data owner |
| **Close when** | The owner has it and the requester knows whether to order again. |
| **Do not close if** | The value was inferred rather than read. |

### Access / permission

| | |
|---|---|
| **Actions** | 1. State what was refused and how: 401 (not signed in), 403 (not an administrator), 404 (not theirs). 2. Name the missing role, or the other account that owns the data. 3. Route to the identity administrator; confirm after the grant. |
| **Owner** | Identity administrator |
| **Artifact** | Access request |
| **Close when** | The user can perform the action, verified. |
| **Do not close if** | The verdict rests on "should have access" rather than on the actual response. |

### Real defect

| | |
|---|---|
| **Actions** | 1. **Confirm with the requester of this investigation before creating anything.** 2. File an Azure DevOps Bug with the §6 template. 3. Link the ticket and the work item both ways. 4. Hand to development-agent. 5. Tell the requester it's raised, with the reference — and give a workaround if one exists. |
| **Owner** | TpdTemplate engineering (development-agent) |
| **Artifact** | Bug id |
| **Close when** | The fix is released **and** the original scenario re-verified against live data. |
| **Do not close if** | The rule it violates isn't cited, or no reproduction is attached. Filing is not closing. |

### Pending decision / feature request

| | |
|---|---|
| **Actions** | 1. Say plainly that the behaviour isn't settled or the capability doesn't exist. 2. Route to manage-specs-agent / manage-backlog-agent. 3. Set expectations — **no date, no promise**. 4. Offer the current workaround. |
| **Owner** | TpdTemplate product owner |
| **Artifact** | Backlog item / spec request |
| **Close when** | The requester knows the current behaviour, the workaround, and where the decision sits. |
| **Do not close if** | Anything was promised, or an unapproved spec was quoted as settled rule. |

### Missing spec

| | |
|---|---|
| **Actions** | 1. Answer from the error + the code, stating explicitly that **no approved spec covers this feature**. 2. Mark the conclusion **POTENTIAL** unless code and data are unambiguous. 3. Request the spec from manage-specs-agent, naming the feature and the rules the ticket touched. |
| **Owner** | manage-specs-agent |
| **Artifact** | Spec request |
| **Close when** | The requester has the behavioural answer **and** the spec gap is filed. |
| **Do not close if** | A rule was stated as canonical when no spec backs it. |

### Out of scope

| | |
|---|---|
| **Actions** | 1. Say what it is (another product, infrastructure outside TpdTemplate). 2. Point at the right destination. |
| **Owner** | The other team |
| **Artifact** | Redirection |
| **Close when** | The requester has a concrete destination. |
| **Do not close if** | It was rejected as out of scope without one. |

---

## 3. Reply shells — one always applies

Fill every `{placeholder}`; delete what doesn't apply. Use TpdTemplate's own vocabulary (order number,
status, the error text the user saw) and keep engineering internals out — no handler names, no
enum numbers, no diagnostic field names.

### 3A — Working as designed

```
Hi {requester},

We checked {order number / product} on {env}, as of {date}.
The behaviour is correct: {one-line reason in the user's terms}.

{specific explanation from §4, with the real numbers}

So there's nothing to fix here. If you were looking at a different order or product than the one
we checked, send us its reference and we'll verify it again.

Thanks,
{agent}
```

### 3B — Need more information

```
Hi {requester},

Happy to look into this. To check it we need:
- Which account are you signed in with, and how do you sign in?
- Which order number or product reference, and when did it happen?
- What did you expect, and what did TpdTemplate show or say?
- {if a refusal: could you send the complete error details, not just the sentence?}

Once we have that we'll verify it and come back to you.

Thanks,
{agent}
```

### 3C — Escalating

```
Hi {requester},

Thanks for the details. We reproduced this for {order number / product} and it isn't explained by the
{feature} rules, so we've raised it with {owner}. Reference: {work item id / ticket ref}.
{if a workaround exists: In the meantime you can {workaround}.}

We'll update you as soon as we have news.

Thanks,
{agent}
```

### 3D — Needs a change by someone else (not a bug)

```
Hi {requester},

We checked this and TpdTemplate is working with {current data / setting / role}: {current behaviour}.
Getting the result you expect means changing that, which is for {owner} to decide — we've passed them
the exact details.
{if applicable: Once it's changed, please try again.}

Thanks,
{agent}
```

---

## 4. Reply bodies + support cross-check, per pattern

Each pattern of the playbook (§6): the wording to drop into §3, then the **cross-check** support can run in
the application alone — no API, no code. That cross-check is field 8 of the report, and it is the gate
before sending when the cause is **POTENTIAL**.

### A — Not enough stock

```
When you placed the order, {available} unit(s) of {product} were left and you asked for {requested}
{if several lines: in total, over several lines of the order}. Units are reserved as soon as somebody
places an order, before it is confirmed, so the number can change from one minute to the next.
You can order up to what is left now: {current stock} unit(s).
```
**Cross-check:** open the product and read its stock · add up the lines of the order on that product.

### B — Order refused for another reason

```
{if not registered: Your account isn't registered as a customer yet. Register once, then place the order.}
{if the product is gone: {product} is no longer on sale. Remove it and place the order again.}
{if the currency is unknown: We can't convert prices to {currency}. Please choose another currency.}
{if the rate service failed: The service that gives us exchange rates didn't answer, so nothing was
ordered and no stock was reserved. Please try again later, or order in {product currency}.}
```
**Cross-check:** which account the user is signed in with · whether the product still appears in the catalogue ·
the currency chosen.

### C — Can't confirm or cancel an order

```
Order {order number} is {status}. {if cancelled: A cancelled order is final: please place a new one.}
{if a customer tried to confirm: Confirming is done by an administrator; you can cancel your own orders.}
{if a batch failed: The change was requested for several orders at once and applies to all or none.
{order numbers} can't be changed, so nothing was. Try again without them.}
```
**Cross-check:** open each order of the request and read its status · the role of the person who asked.

### D — Price or total looks different

```
An order keeps the price of the day it was placed. On {placed date} the price of {product} was {price},
so {quantity} × {unit price} = {total}. {if a new price came later: The price of {new price} applies to
orders placed from {effective date}.}
{if converted: The product is priced in {product currency}. Each unit was converted to {order currency}
with the rate of that moment and rounded to the cent.}
```
**Cross-check:** the date and the lines of the order · the prices of the product with their start dates.

### E — Product missing, can't be added or deleted

```
{if deleted: {product} was removed from the catalogue. Existing orders keep it, new orders can't use it.}
{if the SKU is taken: The reference {SKU} already belongs to a product, possibly one that was removed.
References are never reused: please choose another.}
{if a pending order blocks it: {product} is in an order that is still pending. Confirm or cancel that
order first, then delete the product.}
```
**Cross-check:** search the catalogue without any filter · look for pending orders containing the product.

### F — "Changed by someone else"

```
Somebody saved a change on the same {order / product} just before you, so yours was not applied, to avoid
overwriting theirs. Please reload the page and try again.
```
**Cross-check:** reload and retry. If it happens again with nobody else working on it, use §3C, not §3A.

### G — Can't see or do something

```
{if signed out: Your session has expired. Please sign in again.}
{if a role is missing: {action} is reserved for administrators, and your account isn't one.}
{if the order isn't theirs: This order isn't linked to the account you are signed in with ({account}).
If you also sign in another way, it may belong to that other account.}
```
**Cross-check:** the account and the sign-in method · whether the action works for an administrator.

### H — No confirmation e-mail

```
Your order {order number} was saved and is {status}: the e-mail is only a confirmation, and your order
doesn't depend on it. {if the address is outdated: It was sent to {masked address}, the one you
registered with.}
```
**Cross-check:** open the order · the spam folder. If several people miss it, treat it as a configuration problem.

---

## 5. Escalation routing

| What's wrong | Route to |
|---|---|
| Product, price, stock or category data | the **catalogue administrator** |
| Sign-in, role, missing e-mail in the token | the **identity administrator** |
| A setting of an environment | the **environment owner** |
| 5xx, slowness, external service down | **observability-agent** for the evidence, then **devops-pipeline-agent** if a release caused it |
| Correct inputs and settings, output still contradicts the BR/VR | **TpdTemplate engineering** → development-agent (Bug) |
| Rule not settled, or capability doesn't exist | **product owner** → manage-specs-agent / manage-backlog-agent |
| Feature ships with no spec | **manage-specs-agent** |
| Confusing or wrong user-facing message (the rule itself is right) | **TpdTemplate engineering**, as a separate defect |

---

## 6. Azure DevOps Bug template

Only after confirming a real defect — and after confirming with the requester of the investigation. The
organization and project come from the connector's settings.

```
Title: [TpdTemplate] {feature} — {observed behaviour} contradicts {BR/VR}

Environment : {DEV|STAGING|PROD}
Actor       : {customer | administrator}   (no personal data)
Entity      : {order number / product SKU} · {date and time, UTC}

Steps to reproduce
1. {action taken, as the requester performed it}
2. {the API call that reproduces it, with parameters}

Expected  : {what the rule requires} — spec {file} {BR/VR}, scenario {scenario id}
Actual    : {what the API returned}
Evidence  : HTTP {status} · errorCode {code} · diagnostic {requestType}/{kind} · {the data numbers}
            {order status, stock, price versions read}

Rule violated : {BR/VR quoted verbatim}
Source ticket : {work item id, or "pasted text"}
Impact        : {who is blocked, how often, workaround if any}
```

Cite the `.feature` scenario when one exists — it is the regression test the fix must satisfy.

---

## 7. Never close a ticket when…

- The root cause is **POTENTIAL** and the cross-check hasn't been run.
- A defect was **filed** but not fixed — filing is progress, not resolution.
- The answer quotes a rule that was never verified against live data.
- The requester was told "configuration" or "source data" without the exact object and value.
- The conclusion rests on an unapproved or non-existent spec, without saying so.
- The API and the requester's own evidence disagree and the gap is unexplained.
- Anything was promised about an unbuilt feature or a pending decision.

## 8. Out of scope for support

Writing product documentation or spec updates; changing settings or data directly; deciding a pending
business rule. Route these to product / manage-specs-agent rather than answering here.
