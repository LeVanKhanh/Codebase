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

### Shared by every flow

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

The [quick guide](../quick-guide.md) decides, and is enough for most changes. Come here when it sends you, or to learn why a flow is built this way.

---

## 3. Conventions of these documents

Each file follows the same shape: **scope** and when to open it, a link to the canonical
code in `src/`, the numbered rules that code encodes, the variants, and a **Don't / Do**
table.

- `…` marks an abridged quote. Every type named here exists in the code unless the text says otherwise;
  `<Placeholders>` in angle brackets are yours to fill in.
- **The code is canonical.** When a document and the code disagree, trust the code and correct the
  document in the same change.
