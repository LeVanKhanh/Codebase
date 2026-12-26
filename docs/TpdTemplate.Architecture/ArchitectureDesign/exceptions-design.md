# Exceptions Design

**Scope:** how a refusal or a failure is raised, and how it becomes an HTTP response: the exception
hierarchy, the error catalogue, the middleware, `ValidationDiagnostic`.

**Open this document when the change introduces a new way to say no.** Where the rule itself belongs is
[validation-workflow-design](../CodeFlow/validation-workflow-design.md).

---

## 1. Responsibility

An expected failure is an exception with a stable code. Application and Domain throw it; one middleware, and
nothing else, turns it into a status and a body. A handler therefore never knows about HTTP, and a controller
never contains a `try`.

---

## 2. Canonical code

### 2.1 The hierarchy

[`CustomException.cs`](../../../src/TpdTemplate.Application/Common/Exceptions/CustomException.cs), in Application
because use cases throw it:

```csharp
/// <summary>Base of every expected failure. The API middleware maps each subclass to one HTTP status.</summary>
public abstract class CustomException(string? code, string title, string message, Exception? innerException = null)
    : Exception(message, innerException)
```

`DomainException` stands apart, in Domain, which references nothing.

### 2.2 The middleware

[`ExceptionHandlingMiddleware.cs`](../../../src/TpdTemplate.Api/Middleware/ExceptionHandlingMiddleware.cs):

```csharp
private static int GetStatusCode(Exception exception) => exception switch
{
    BadRequestException => StatusCodes.Status400BadRequest,
    ForbiddenException => StatusCodes.Status403Forbidden,
    NotFoundException => StatusCodes.Status404NotFound,
    AppConcurrencyException => StatusCodes.Status409Conflict,
    ValidatorException or DomainException => StatusCodes.Status422UnprocessableEntity,
    ExternalServiceException => StatusCodes.Status502BadGateway,
    _ => StatusCodes.Status500InternalServerError
};
```

The body is `{ title, status, detail, errorCode, errors, diagnostic }`. For an unexpected exception it is a
fixed text: the details are in the logs, since they may name tables, hosts or users. Statuses from 500 up are
logged as errors, refusals as information. A request cancelled by the client ends as 499.

Two responses do not come from this middleware and have another shape: the automatic 400 of `[ApiController]`
when the body cannot be bound (`ValidationProblemDetails`), and the 401 or 403 of an authentication or policy
failure (no body).

### 2.3 Throwing a plain refusal

Declare the text once, in the feature's catalogue
([`OrderErrors.cs`](../../../src/TpdTemplate.Application/Features/Orders/Common/OrderErrors.cs)), and build the
exception from it:

```csharp
public static readonly ErrorType NotFound = new("ORDER_NOT_FOUND", "Order(s) {0} not found, or you may not access them.");
```

```csharp
if (missing.Count > 0) throw OrderErrors.NotFound.NotFoundException(string.Join(", ", missing));
```

[`ErrorType`](../../../src/TpdTemplate.Application/Common/Errors/ErrorType.cs) offers one factory per status:
`ValidatorException`, `ValidatorExceptionWithDiagnostic`, `NotFoundException`, `ForbiddenException`, and `Format`
for a FluentValidation message. A new `<Feature>Errors` class extends the partial `ErrorMessageTypes`.

### 2.4 Throwing a refusal with a diagnostic

From [`ValidateStockAvailability.cs`](../../../src/TpdTemplate.Application/Features/Orders/Validators/ValidateStockAvailability.cs):

```csharp
if (shortages.Count > 0)
    throw OrderErrors.StockInsufficient.ValidatorExceptionWithDiagnostic(
        new StockInsufficientDiagnosticData(shortages), string.Join(", ", shortages.Select(s => s.Sku)));
```

---

## 3. Choosing the exception

| Situation | Throw | HTTP |
|---|---|---|
| the request makes no sense, whatever the data | `BadRequestException` | 400 |
| authenticated, but this action is not for them | `ForbiddenException` | 403 |
| does not exist, **or belongs to someone else** | `NotFoundException` | 404 |
| someone else changed it first | nothing: `UnitOfWork` throws `AppConcurrencyException` | 409 |
| input shape | nothing: the `Validator` does | 422 |
| a business rule of the use case | `ErrorType.ValidatorException(...)` | 422 |
| an invariant of an aggregate | `DomainException` | 422 |
| another system failed | nothing: `HandleResponse` throws `ExternalServiceException` | 502 |
| a bug, or a missing configuration | any other exception | 500 |

Someone else's row is "not found", not "forbidden": a 403 would confirm that it exists.

---

## 4. `ValidationDiagnostic`

The numbers as computed at the moment of refusal: `SchemaVersion`, `RequestType`, `Kind`, and a typed `Data`.
It is for support, not for the end user. By the time a ticket is read, the stock has changed; what the rule saw
has not. **A 422 that compares numbers carries one.** Plain input validation does not need one.

Every diagnostic is declared in
[`ValidationDiagnosticCatalog.cs`](../../../src/TpdTemplate.Application/Common/Exceptions/ValidationDiagnosticCatalog.cs):

```csharp
[ValidationDiagnosticErrorCodes.OrderStockInsufficient] = new("Order", "StockInsufficient", typeof(StockInsufficientDiagnosticData))
```

`Create` refuses a payload of another type, so the code and its payload cannot drift apart. The payload is
returned to the caller: put in it nothing that this caller may not read.

---

## 5. Adding a refusal — the checklist

1. An `ErrorType` in `Features/<F>/Common/<F>Errors.cs`. One cause, one code.
2. The throw, at the right place (§3).
3. A scenario asserting the **code**, not the text.

If it quotes a number, also:

4. The code in `ValidationDiagnosticErrorCodes`.
5. The payload record, and its entry in `ValidationDiagnosticCatalog.ByErrorCode`.
6. Its row in [ticket-analysis-playbook.md](../../TpdTemplate.Specs/Support/ticket-analysis-playbook.md).

A refusal with a diagnostic is thrown from a handler, typically a `Validate<Rule>` sub-request. A FluentValidation
rule cannot carry one: `ValidationBehavior` only collects messages per property.

---

## 6. Anti-patterns

| Don't | Do |
|---|---|
| rename or reuse an error code | add a new one: clients and support match on it |
| inline text in a `throw` or in `WithMessage` | an `ErrorType` |
| one code for two causes | one each |
| `try/catch` in a handler to return a status | let it reach the middleware |
| throw `Exception` for an expected refusal | it becomes a 500 and wakes someone up |
| return the message of an unexpected exception | it is logged; the caller gets a fixed text |

---

## 7. Registration

`app.UseMiddleware<ExceptionHandlingMiddleware>()`, first in the pipeline of
[`Program.cs`](../../../src/TpdTemplate.Api/Program.cs), so that it covers everything after it. A new exception type
needs a line in `GetStatusCode`, otherwise it is a 500.

## 8. Testing

Scenarios assert the code (`Then it is refused with "ORDER_STOCK_INSUFFICIENT"`) and the numbers of the diagnostic.
The status mapping is proven once per exception type, over HTTP, in the API tests. See
[testing-design](testing-design.md).
