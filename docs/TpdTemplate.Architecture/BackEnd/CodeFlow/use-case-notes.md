# Use-case notes

**Scope:** the reasons and the easy mistakes that neither the [quick guide](../quick-guide.md) nor the sample code shows, per kind of use case. Read the one
section you need. What every handler obeys is in [general-handler-design](general-handler-design.md), where a rule goes in
[validation-workflow-design](validation-workflow-design.md), dated values in [historical-data-design](historical-data-design.md).

---

## 1. Names, shapes and sharing

### 1.1 Names

| Artifact | Name |
|---|---|
| command | `<Noun><Verb>`: `CategoryAdd`; plural noun for a batch: `OrdersChangeStatus` |
| query | `Get<Something>`, ending in `Paged` when paged; another verb when it is not a "get": `ExportOrders` |
| nested types | the bare names `Command`, `Query`, `Validator`, `Result`, `Handler`; a child nests too: `OrderPlace.Command.Line`. Never `<X>Dto` |
| shared input rules, rule with a diagnostic | `Validators/<Noun>BaseValidator.cs`, `Validators/Validate<Rule>.cs` |
| after the commit, in the transaction | `Notifications/<PastEvent>.cs`, `DomainEventHandlers/<Reaction>On<Event>.cs` |

A `Command` is a positional `sealed record`. A paged `Query` is a class, because it inherits `QueryParameter`. A large `Result` is a class whose properties are
all `required`: one added later cannot be forgotten in the projection.

### 1.2 What may be shared

Two results that look alike today are still two contracts: sharing the type lets one caller change the other's payload without anyone seeing it. So duplication of
**shapes** is intended. Share only **behaviour that must not drift**, in this order:

1. a method on the aggregate: `Product.PriceAt`, `Product.NormalizeSku`, `Order.CanChangeTo`. Look here first;
2. a value object for arithmetic that belongs to no aggregate: `Money.ConvertTo`;
3. a base validator for add and edit: `ProductBaseValidator`. The commands share an **interface**, not a base type. It holds rules only;
4. a `Validate<Rule>` sub-request for a rule with numbers, or one several commands need;
5. a static class of pure functions in `Features/<F>/Common`. If several use cases share an algorithm that needs data: an interface and its implementation in the
   feature, registered in `AddApplication`. With one caller it stays a private method of the handler.

Reuse the primitives: `QueryParameter`, `PagedResponse<T>`, `ErrorType`, `AggregateRoot`, `AggregateRootConfig<T>`, `StorageBase`, `AddClient<T>`.

| Tempting | Why not |
|---|---|
| calling one query from another handler for its projection | the caller inherits columns and a scope it did not ask for |
| `BaseHandler`, `CrudHandler<T>` | hides the load, guard, mutate, save order that makes a handler readable |
| a repository method per query | `Entities` already composes |
| an interface with one implementation inside Application | a port exists to cross a layer |
| a helper at its second use | wait until the copies *must* change together |

### 1.3 Mapping

By hand, inside the use case: request → the aggregate's factory or method; database → `Select`; provider contract → the adapter in Infrastructure. At most a
`private static` method on the handler, never a public mapper.

---

## 2. Create

- **A factory is the only way in** (`Product.Create`), so an invalid instance cannot exist. Build the whole graph and add the root once.
- **Uniqueness needs both.** Two simultaneous requests can both pass the validator; the unique index stops the second, as a 409.
- **Check exactly what will be stored:** `CategoryAdd` compares the trimmed name, `ProductAdd` the result of `Product.NormalizeSku`.
- **A soft-deleted row still owns its key.** Without `IgnoreQueryFilters()` the caller gets a 409 instead of a clear message.
- **What the server decides is not input:** status, total, number, date, customer.
- **For the signed-in user** (`CustomerRegister`), uniqueness is a guard in the handler: it concerns the caller, not a field.

**When the generated id is needed before the end** (`OrderPlace`, the only case): an explicit transaction, two saves, one commit, then publish.

- `ReadCommitted` is enough: `Product.Version` prevents overselling, since a product changed after it was loaded makes the save fail with 409.
- Repeated lines are merged before the stock check, so two lines of 2 count as 4.
- An order line is a snapshot of the name and the converted price: a later change does not rewrite the order.

---

## 3. Update

- **A missing `Include` is not an error.** It is an empty list and a wrong result: include every child the change reads or alters.
- **A unique field that can change** is checked excluding the row itself (`x.Id != command.Id`). No current use case needs it: a SKU cannot be updated.
- **`Version` protects one request, from load to save.** It does not notice that the user was looking at an old screen. If a spec needs that, return `Version` from
  the query, accept it in the command and compare.
- **A partial update** is its own command with only that field, and its own method on the aggregate. Never a body whose absent fields overwrite with `null`.
- A soft-deleted row is not found, so it cannot be updated.

### 3.1 A batch or a status change

[`OrdersChangeStatus`](../../../../src/TpdTemplate.Application/Features/Orders/Commands/OrdersChangeStatus.cs) changes every row or none.

1. Three guards in this order: permitted (403), exists (404), eligible (422). Each has its own code and names the rows.
2. **All guards run before the first change.** With the single save, that is the guarantee. Never collect failures inside the changing loop.
3. `Distinct()` first. The owner filter is part of the query, so someone else's row is "not found".
4. The transition table is on the aggregate: `CanChangeTo` answers, `ChangeStatus` enforces.
5. An effect on another aggregate is a domain event in the same save: `RestockOnOrderCancelled` works for every way of cancelling.
6. One row is a list of one: do not write a second command. A batch delete has the same shape.

---

## 4. Delete

**Soft delete is the default**, because orders point at the products they sold. It takes a flag set by a method, a `HasQueryFilter` in the EF configuration, and
`IgnoreQueryFilters()` where hidden rows still matter, with a comment saying why. Today that is the SKU check and the restocking of a cancelled order: when you add a
flag to an entity, look for the equivalents.

- The guard "is it in use" is in the handler, after the existence check: missing is 404, in use is 422. Deleting twice gives 404.
- The guard states a **business rule, not a foreign key**: only a pending order blocks a product. Which statuses block comes from the spec.
- Disable the root only; its children are reached through it.
- An order placed between the guard and the save renews `Product.Version`, so the delete fails with 409.

### 4.1 A hard delete

Only for a row that nothing dated depends on. No current use case does it.

- **It leaves no history row**: the interceptor records changes, not deletions. If the trace matters, soft delete.
- **Guard first.** Foreign keys towards roots are `Restrict`, but a violation surfaces as a 500, not as a message.
- A root goes through `unitOfWork.<Root>.Remove`; a child through a method of its root.
- A future dated version may be removed until it takes effect: [historical-data §2](historical-data-design.md).

---

## 5. Read one

- **The owner filter is a `Where`**, so a hidden row and a missing row give the same 404. A 403 would confirm that the id exists. Copy the caller's id into a local
  before the query: EF then sees a plain parameter.
- Return `null` only when "absent" is a normal answer that the client displays.
- Flatten value objects (`Money` → `Amount`, `Currency`), and order child collections: SQL promises no order.
- **Another version of the same item** is a selector on the `Query` with a default (`DateOnly? AsOf = null`), not a second query. None is needed today.
- **Data from another system** is added in memory after the projection. Decide what the screen shows when that system is down: `ExternalServiceException` turns the whole
  read into a 502, so for a decorative value catch it and return `null`.

---

## 6. Read a list

- **When in doubt, page.** Only a small, bounded set (`GetCategories`) is a plain list; paging it later breaks the contract. An empty list is a 200.
- Inherit `QueryParameter`: it clamps `Limit` to 1–50. A `Query` with its own paging lets a caller ask for every row.
- Order of work: filter → sort → project → page, executed once by `ToPagedResponseAsync`. An absent filter adds no `Where`.
- **A new sort column touches two places**, `s_sortable` and the `switch` (both directions). In the set only, it silently sorts by name.
- The owner filter is the first `Where`, **unconditional, never a parameter**. No validator catches a leak, because nothing is refused.
- A row shows the version in force; the timeline belongs to the detail. External data is fetched once per page, for its distinct keys, never per row.
- A list with a fixed order says so on its `Query`, as `GetMyOrdersPaged` does.

---

## 7. Endpoint

| Flow | Verb and route | Success |
|---|---|---|
| create | `POST /<resources>` | 201 + `Result` |
| add a child or a version | `POST /<resources>/{id:int}/<children>` | 204 |
| update | `PUT /<resources>/{id:int}` | 204 |
| batch status change | `PATCH /<resources>/status` | 204 |
| delete | `DELETE /<resources>/{id:int}` | 204 |
| read one, or mine | `GET /<resources>/{id:int}`, `GET /<resources>/me` | 200 |
| list | `GET /<resources>` | 200 |
| export | `GET /<resources>/export` | 200, a file |

- Resources are plural and kebab-case. `{id:int}` makes a non-numeric id a 404 instead of a binding error.
- The controller has one dependency, `IMediator`, and no `try/catch`. Test: sending the same request without the action loses only the URL and its policy.
- A create without a read endpoint returns `StatusCode(201, …)`, as `CategoriesController` does. Declare the success status when it is not 200.
- **A binding 400 is not our error.** A malformed body or a missing string is refused by ASP.NET Core before the `Validator`: a missing `name` is a 400, `"name": ""` a 422.
- **A missing number arrives as `0`**, so the `Validator` must refuse 0 where it is meaningless.
- A permission that depends on the body cannot be an attribute: an owner may cancel an order, only an administrator may confirm it. The handler decides.
