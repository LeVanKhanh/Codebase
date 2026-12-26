# CodeFlow — the request path, one document per flow

**Scope:** everything between an HTTP verb and a persisted change or a returned projection —
controllers, commands, queries, handlers, validators, results, error types.

Each flow owns its own file; the contract they share lives in
**[general-handler-design.md](general-handler-design.md)**.

| Layer of documentation | Lives in | Answers |
|---|---|---|
| **What** the product must do (BR/VR, acceptance criteria) | [`docs/TpdTemplate.Specs/Features/**`](../../TpdTemplate.Specs/Features/README.md) | behaviour |
| **How** the request path is built (this folder) | `docs/TpdTemplate.Architecture/CodeFlow/**` | the flow |
| **How** each other concern is built | [`../ArchitectureDesign/`](../ArchitectureDesign/README.md) | persistence, auth, caching, notifications, exceptions, testing… |

---

## 1. Document index

### The three that apply to everything

| Document | Open it for |
|---|---|
| **[general-handler-design.md](general-handler-design.md)** | **every** use case — the handler skeleton, the mediator pipeline, the `OrderPlace` sequence diagram, dependencies, the save boundary, registration, testing |
| [abstraction-design.md](abstraction-design.md) | naming and file mapping, where shapes and mapping live, what may be shared between use cases |
| [validation-workflow-design.md](validation-workflow-design.md) | any "must / cannot / only if / a number" in a spec — the four rule mechanisms, diagnostics, the error catalog |

### One per flow

| Document | Open it for | Verb | Reference slice |
|---|---|---|---|
| [controller-action-design.md](controller-action-design.md) | adding or changing an endpoint | any | `ProductsController`, `OrdersController` |
| [creation-design.md](creation-design.md) | a new row and its children | `POST` | `CategoryAdd`, `ProductAdd`, `OrderPlace` |
| [updation-design.md](updation-design.md) | changing existing rows; batch all-or-nothing | `PUT` / `PATCH` | `ProductUpdate`, `OrdersChangeStatus` |
| [deletion-design.md](deletion-design.md) | soft delete and referential guards | `DELETE` | `ProductDelete` |
| [get-item-design.md](get-item-design.md) | one projection — by id, or "mine" | `GET /{id}` | `GetProductById`, `GetOrderById` |
| [get-items-design.md](get-items-design.md) | a list — plain, or paged/filtered/sorted | `GET` | `GetCategories`, `GetProductsPaged`, `GetMyOrdersPaged` |
| [historical-data-design.md](historical-data-design.md) | rows with a validity date, and the audit trail | any | `ProductPriceSchedule`, `EntityChangeHistory` |

---

## 2. Which document do I open?

```
I am touching…
│
├─ an endpoint (route, verb, binding, status codes)   → controller-action-design
│
├─ a use case that CHANGES state
│   ├─ creates a row                                  → creation-design
│   ├─ changes a row / a status / a batch of ids      → updation-design
│   ├─ removes or disables a row                      → deletion-design
│   └─ …and the row has a validity date               → + historical-data-design
│
├─ a use case that READS
│   ├─ one item                                       → get-item-design
│   └─ many items                                     → get-items-design
│
├─ a rule ("must", "cannot", "only if", a number)     → validation-workflow-design
│
└─ extracting / sharing / reusing a type              → abstraction-design

…and in every case, general-handler-design.
```

Concerns outside the request path live one folder over:
[data-accessor-design](../ArchitectureDesign/data-accessor-design.md) (EF, transactions),
[authorization-design](../ArchitectureDesign/authorization-design.md) (who may call the endpoint),
[exceptions-design](../ArchitectureDesign/exceptions-design.md) (status mapping, response body),
[notifications-design](../ArchitectureDesign/notifications-design.md) (post-commit side effects),
[storage-design](../ArchitectureDesign/storage-design.md) /
[external-services-design](../ArchitectureDesign/external-services-design.md) (data we do not own),
[import-export-design](../ArchitectureDesign/import-export-design.md) (`ExportOrders`),
[domain-design](../ArchitectureDesign/domain-design.md) (aggregates and invariants),
[testing-design](../ArchitectureDesign/testing-design.md).

---

## 3. The five rules that survive every flow

1. **One use case, one file, no shared types.** Request, validation, result, mapping and handler live
   together ([abstraction-design](abstraction-design.md)).
2. **`IUnitOfWork` for our data, a provider for everything else.** Never `AppDbContext`, a repository,
   a Refit client or an individual storage service ([general-handler §4](general-handler-design.md)).
3. **One `SaveChangesAsync` is the atomic boundary**; open a transaction only to interleave saves, and
   say why. Side effects happen **after** the commit ([general-handler §2.2](general-handler-design.md)).
4. **Shape rules in the `Validator`, refusals with numbers in a `Validate<Rule>` sub-request with a
   `ValidationDiagnostic`, invariants on the aggregate.** One `ErrorType` per cause
   ([validation-workflow](validation-workflow-design.md)).
5. **The past is read-only.** A dated value in force is never edited, a new version is added
   ([historical-data-design](historical-data-design.md)).

---

## 4. Conventions of these documents

Each file follows the same shape: **scope** and when to open it, the canonical code quoted from
`src/` with a link to it, the numbered rules that code encodes, the variants, and a **Don't / Do**
table.

- `…` marks an abridged quote. Every type named here exists in the code unless the text says otherwise;
  `<Placeholders>` in angle brackets are yours to fill in.
- **The code is canonical.** When a document and the code disagree, trust the code and correct the
  document in the same change.
