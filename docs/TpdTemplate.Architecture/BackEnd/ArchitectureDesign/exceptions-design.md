# Exceptions Design

**Scope:** how a refusal or a failure is raised, and how it becomes an HTTP response: the exception
hierarchy, the error catalogue, the exception handler, `ValidationDiagnostic`.

**Open this document when the change introduces a new way to say no.** Where the rule itself belongs is
[validation-workflow-design](../CodeFlow/validation-workflow-design.md).

---

## 1. Responsibility

An expected failure is an exception with a stable code. Application and Domain throw it; one exception handler, and
nothing else, turns it into a status and a body. A handler therefore never knows about HTTP, and a controller
never contains a `try`.

---

## 2. Canonical code

### 2.1 The hierarchy

[`AppException.cs`](../../../../src/TpdTemplate.Application/Common/Exceptions/AppException.cs), in Application
because use cases throw it. Each subclass has its own file next to it:

```csharp
public abstract class AppException(string? code, string message, Exception? innerException = null) : Exception(message, innerException)
```

It says what happened, never which HTTP status or title that is: the API decides. There is one subclass per **kind of outcome**, not per
error; the code tells the errors apart.

`DomainException` stands apart, in Domain, which references nothing.

### 2.2 The handler

[`ExpectedExceptionHandler.cs`](../../../../src/TpdTemplate.Api/ErrorHandling/ExpectedExceptionHandler.cs) is an ASP.NET Core
`IExceptionHandler`, called by the framework's exception middleware:

```csharp
if (ToProblem(exception) is not { } problem) return false;
```

`ToProblem` is one `switch`: a line per exception type, giving the status, the title and the body. The framework does the rest:

| Failure | Who answers | Log |
|---|---|---|
| expected, below 500 | `ExpectedExceptionHandler` | information |
| `ExternalServiceException` (502) | `ExpectedExceptionHandler` | error |
| anything else: a bug | ASP.NET Core: a generic 500, without `errorCode` | error, with the exception |
| the client went away | ASP.NET Core: 499 | debug |

The body is Problem Details (RFC 9457, `application/problem+json`): `{ type, title, status, detail, traceId }` plus our own
`errorCode`, `errors` and `diagnostic`. `detail` always says why: for a 422 it is the messages of `errors`, joined, and the log line
carries the same text. So a message holds no personal data. A 500 never carries the message of its exception: it may name tables, hosts or users.

The handler writes with `TypedResults.Problem`, not with `IProblemDetailsService` directly: the service writes nothing when the client's
`Accept` header excludes JSON, and the refusal would end as a 500. `TypedResults.Problem` falls back to JSON.

Two responses do not come from this handler: the automatic 400 of `[ApiController]` when the body cannot be bound
(`ValidationProblemDetails`, without `errorCode`), and the 401 or 403 of an authentication or policy failure (no body).

### 2.3 Throwing a plain refusal

Declare the text once, in the feature's catalogue
([`OrderErrors.cs`](../../../../src/TpdTemplate.Application/Features/Orders/Common/OrderErrors.cs)), and build the
exception from it:

```csharp
public static readonly ErrorType NotFound = new("ORDER_NOT_FOUND", "Order(s) {0} not found, or you may not access them.");
```

```csharp
if (missing.Count > 0) throw OrderErrors.NotFound.NotFoundException(string.Join(", ", missing));
```

[`ErrorType`](../../../../src/TpdTemplate.Application/Common/Errors/ErrorType.cs) offers one factory per status:
`ValidatorException`, `ValidatorExceptionWithDiagnostic`, `NotFoundException`, `ForbiddenException`, and `Format`
for a FluentValidation message. A new `<Feature>Errors` class extends the partial `ErrorMessageTypes`.

### 2.4 Throwing a refusal with a diagnostic

From [`ValidateStockAvailability.cs`](../../../../src/TpdTemplate.Application/Features/Orders/Validators/ValidateStockAvailability.cs):

```csharp
if (shortages.Count > 0)
    throw OrderErrors.StockInsufficient.ValidatorExceptionWithDiagnostic(
        new StockInsufficientDiagnosticData(shortages), string.Join(", ", shortages.Select(s => s.Sku)));
```

---

## 3. Choosing the exception

| Situation | Throw | HTTP |
|---|---|---|
| the body cannot be read: malformed JSON, a missing field | nothing: `[ApiController]` answers | 400 |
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
[`ValidationDiagnosticCatalog.cs`](../../../../src/TpdTemplate.Application/Common/Exceptions/ValidationDiagnosticCatalog.cs):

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
6. Its row in [ticket-analysis-playbook.md](../../../TpdTemplate.Specs/Support/ticket-analysis-playbook.md).

A refusal with a diagnostic is thrown from a handler, typically a `Validate<Rule>` sub-request. A FluentValidation
rule cannot carry one: `ValidationBehavior` only collects messages per property.

---

## 6. Anti-patterns

| Don't | Do |
|---|---|
| rename or reuse an error code | add a new one: clients and support match on it |
| inline text in a `throw` or in `WithMessage` | an `ErrorType` |
| one code for two causes | one each |
| `try/catch` in a handler to return a status | let it reach the exception handler |
| throw `Exception` for an expected refusal | it becomes a 500 and wakes someone up |
| return the message of an unexpected exception | it is logged; the caller gets a fixed text |

---

## 7. Registration

In [`Program.cs`](../../../../src/TpdTemplate.Api/Program.cs): `AddProblemDetails()`, `AddExceptionHandler<ExpectedExceptionHandler>()`, and
`app.UseExceptionHandler()` first in the pipeline, so that it covers everything after it. Without the last one the handler is never called. A new
exception type needs a line in `ToProblem`, otherwise it is a 500.

## 8. Testing

Scenarios assert the code (`Then it is refused with "ORDER_STOCK_INSUFFICIENT"`) and the numbers of the diagnostic.
The status mapping is proven once per exception type, over HTTP, in
[`ExceptionResponseTests.cs`](../../../../tests/TpdTemplate.Api.Tests/ExceptionResponseTests.cs): a new type needs its line there. See
[testing-design](testing-design.md).
