# Controller Action Design

**Scope:** the HTTP edge — the controller class, the route, the verb, what an action may do between
binding and `Send`, and the response contract it advertises.

**Open this document when you add or change an endpoint.** What the action dispatches to is
[general-handler-design.md](general-handler-design.md); who may reach it is
[authorization-design](../ArchitectureDesign/authorization-design.md).

---

## 1. Responsibility

A controller is a **transport adapter**: bind the request, `Send`, return. It holds no business rule,
no data access and no `try/catch` —
[`ExpectedExceptionHandler`](../../../src/TpdTemplate.Api/ErrorHandling/ExpectedExceptionHandler.cs)
translates every failure for the whole API.

The test of a correct action: deleting it and sending the same request through `IMediator` loses
nothing but the URL (and its endpoint policy, §5).

---

## 2. Canonical action

[`ProductsController.cs`](../../../src/TpdTemplate.Api/Controllers/ProductsController.cs) (abridged)

```csharp
[ApiController, ApiVersion(1)]
[Route("api/v{version:apiVersion}/products")]
public sealed class ProductsController(IMediator mediator) : ControllerBase
{
    [HttpGet("{id:int}")]
    public Task<GetProductById.Result> GetById(int id, CancellationToken cancellationToken) =>
        mediator.Send(new GetProductById.Query(id), cancellationToken);

    [HttpPost, Authorize(Policy = Policies.Admin)]
    [ProducesResponseType<ProductAdd.Result>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Add(ProductAdd.Command command, CancellationToken cancellationToken)
    {
        ProductAdd.Result result = await mediator.Send(command, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = result.ProductId }, result);
    }
    …
}
```

| Element | Convention |
|---|---|
| attributes | `[ApiController, ApiVersion(1)]` |
| route | `api/v{version:apiVersion}/<plural-noun>`, kebab-case |
| class | `sealed`, `ControllerBase`, one per feature in `Api/Controllers/` |
| constructor | `(IMediator mediator)` — the **only** dependency |
| last parameter | `CancellationToken cancellationToken`, passed to `Send` |

---

## 3. Verb and route map

| Flow | Verb + route | Success | Example | Document |
|---|---|---|---|---|
| create | `POST /<resources>` | 201 + `Result` | `POST /products` → `ProductAdd` | [creation](creation-design.md) |
| add a child or a version | `POST /<resources>/{id:int}/<children>` | 204 | `POST /products/{id}/prices` → `ProductPriceSchedule` | [historical-data](historical-data-design.md) |
| update | `PUT /<resources>/{id:int}` | 204 | `PUT /products/{id}` → `ProductUpdate` | [updation](updation-design.md) |
| batch status change | `PATCH /<resources>/status` | 204 | `PATCH /orders/status` → `OrdersChangeStatus` | [updation §5](updation-design.md) |
| delete | `DELETE /<resources>/{id:int}` | 204 | `DELETE /products/{id}` → `ProductDelete` | [deletion](deletion-design.md) |
| read one | `GET /<resources>/{id:int}` or `/me` | 200 | `GET /customers/me` → `GetMyCustomer` | [get-item](get-item-design.md) |
| read many | `GET /<resources>` | 200 | `GET /products` → `GetProductsPaged` | [get-items](get-items-design.md) |
| export | `GET /<resources>/export` | 200, a file | `GET /orders/export` → `ExportOrders` | [import-export](../ArchitectureDesign/import-export-design.md) |

Always constrain the id: `{id:int}` turns a non-numeric segment into a 404 at routing time instead of a
binding error.

### 3.1 Binding: commands are constructed, queries are bound

| Case | Bind |
|---|---|
| the body is the whole command | the `Command` itself: `Add(ProductAdd.Command command, …)` |
| the route carries an id | a small **body record without the id**, then construct the command |
| a paged or filtered query | the `Query` itself: `[FromQuery] GetProductsPaged.Query query` |
| a query by id | construct it: `new GetProductById.Query(id)` |

```csharp
[HttpPut("{id:int}"), Authorize(Policy = Policies.Admin)]
[ProducesResponseType(StatusCodes.Status204NoContent)]
public async Task<IActionResult> Update(int id, UpdateBody body, CancellationToken cancellationToken)
{
    await mediator.Send(new ProductUpdate.Command(id, body.Name, body.CategoryId), cancellationToken);
    return NoContent();
}

/// <summary>The id comes from the route only: a body type without it leaves no second value to disagree.</summary>
public sealed record UpdateBody(string Name, int CategoryId);
```

Body records are nested in the controller: they are transport, not use-case contract. A bound `Query`
brings `Page`, `Limit`, `OrderBy` and `Descending` from `QueryParameter`; do not re-declare them.

Never accept the caller's identity as input. `CustomerRegister` reads `ICurrentUser`; its command has
only `FullName`.

### 3.2 What an action may and may not do

| Allowed | Not allowed |
|---|---|
| bind route, query string and body | read `HttpContext` for business data |
| construct the command or query | compute a business value, branch on domain state |
| `await mediator.Send(…)` once | inject `IUnitOfWork`, a provider or a service |
| choose the success status; turn a result into `File(…)` | `try/catch` to shape an error |

---

## 4. Responses

| Return type | Use for |
|---|---|
| `Task<TResult>`, returning `mediator.Send(…)` directly | a query: 200 + payload |
| `Task<IActionResult>` + `[ProducesResponseType<T>(Status201Created)]` | a creation. `CreatedAtAction` when a read endpoint exists; otherwise `StatusCode(201, …)` as in `CategoriesController` |
| `Task<IActionResult>` + `NoContent()` | an update, a status change, a delete |

Declare the **success** status whenever it is not 200, and declare what is really returned. Failures are
the same everywhere and come from the exception handler:

| Status | Produced by |
|---|---|
| 400 | model binding, before the action: malformed JSON, or a missing or `null` value for a non-nullable string or list |
| 401 / 403 | authentication, endpoint policy; `ForbiddenException` from a handler |
| 404 | `NotFoundException` |
| 409 | `AppConcurrencyException` |
| 422 | `ValidatorException`, `DomainException` |
| 502 | `ExternalServiceException` |

> A binding 400 is ASP.NET Core's own `ValidationProblemDetails`, not our error body, and the
> `Validator` has not run. So `"name": ""` gives a 422 with our message, a missing `name` a 400 with
> the framework's. A missing number is not an error: it
> arrives as `0`, so the `Validator` must refuse 0 where it is meaningless.

Mapping and body: [exceptions-design](../ArchitectureDesign/exceptions-design.md).

---

## 5. Authorization

Every endpoint requires a signed-in user by default (the fallback policy). **A new endpoint must state
its policy:**

| Who may call | Write |
|---|---|
| any signed-in user | nothing — the fallback policy applies; say so in the spec |
| administrators | `[Authorize(Policy = Policies.Admin)]` on the action |
| everyone | `[AllowAnonymous]`, with a reason |

The policy answers "may this user call this endpoint". "May this user see or change *this row*" is
decided in the handler through `ICurrentUser`: `GetOrderById` filters by owner, and
`OrdersChangeStatus` lets an owner cancel but only an administrator confirm. That second rule depends on
the body, so it cannot be an attribute.

More: [authorization-design](../ArchitectureDesign/authorization-design.md).

---

## 6. Anti-patterns

| Don't | Do |
|---|---|
| business logic, or an `if` on domain state | put it in the handler (§1) |
| `try/catch` to shape errors | throw a typed exception; the exception handler maps it (§4) |
| inject anything but `IMediator` | one dependency (§2) |
| re-declare `Page` / `Limit` / `OrderBy` | bind the `Query` (§3.1) |
| accept an id in both route and body | a body record without the id (§3.1) |
| take the user id from the request | `ICurrentUser` in the handler (§3.1) |
| return 200 for a creation, or declare a status never returned | §4 |
| leave an admin endpoint on the fallback policy | state the policy (§5) |
| omit `CancellationToken` | bind it and pass it to `Send` (§2) |
