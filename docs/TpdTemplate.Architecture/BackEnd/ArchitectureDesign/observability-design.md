# Observability Design

**Scope:** logging, correlation, health, and where a product adds its telemetry.

**Open this document when you add a log line, a background process, or connect a monitoring tool.**

---

## 1. Responsibility

Operators must be able to answer "what failed, for which request, and why" without a debugger. Application code only uses `ILogger<T>`
and never depends on a telemetry SDK. A product adds one in the composition root, and can replace it there.

---

## 2. Wiring

The template ships no telemetry SDK: **the application only logs to the console**, through the default ASP.NET Core logging. The monitoring tool
depends on where a product runs, so the product chooses it:

1. add its package to the API project, with the version in [`Directory.Packages.props`](../../../../Directory.Packages.props);
2. register it in [`Program.cs`](../../../../src/TpdTemplate.Api/Program.cs), enabled by a setting, so that development runs without it;
3. register the activity source of the background work (§5);
4. fill in the `telemetry` slot of the [solution profile](../../SolutionProfile/README.md).

---

## 3. What is logged

| Filter | Set in |
|---|---|
| log level: `Information`, but `Warning` for ASP.NET Core, EF Core and `HttpClient` | `Logging:LogLevel` in [`appsettings.json`](../../../../src/TpdTemplate.Api/appsettings.json) |

There is no custom filter. **Expected refusals are not errors**: the
[exception handler](exceptions-design.md) logs a 4xx as information and only statuses from 500 up as errors. An alert on errors therefore means something. A
502 is an error too: another system failed, and someone should know.

---

## 4. Who made the request

The logs do not record the user. When an investigation needs it, log `ICurrentUser.Id`, which is a technical id and not an address. For changes to data, the
audit columns and `EntityChangeHistory` already say who did what ([data-accessor-design §6](data-accessor-design.md)).

---

## 5. Background work

A notification is handled after the request has ended. To keep both in one trace, `NotificationService` stamps the request's trace id on the message, and
[`PublishNotificationHostedService`](../../../../src/TpdTemplate.Infrastructure/Notifications/PublishNotificationHostedService.cs) starts an activity whose parent it is:

```csharp
using Activity? activity = s_activitySource.StartActivity(name, ActivityKind.Consumer, notification.TraceParent);
```

Nothing listens to this source in the template, so `StartActivity` returns null and the code allows for it. A telemetry SDK only exports the sources it is
told about: register `Setup.NotificationsActivitySource`, and every new source, where the SDK is registered.

Any new background process does the same: one activity per unit of work, one scope, and a `catch` that logs. An exception that escapes a `BackgroundService` stops the host.

---

## 6. Logging conventions

- **Placeholders, never interpolation**: `logger.LogWarning("Order {OrderId} no longer exists: no confirmation sent.", notification.OrderId);`. `OrderId` becomes a
  searchable property.
- PascalCase placeholders, the same name everywhere for the same thing.
- **No personal data, token or secret**: no e-mail address, no message body, no header. Ids are enough.
- Pass the exception as the first argument, not its message.

| Level | For |
|---|---|
| `Error` | something failed and somebody should look |
| `Warning` | unexpected, and handled |
| `Information` | a business milestone; sparingly |
| `Debug` | not collected by default |

---

## 7. Anti-patterns

| Don't | Do |
|---|---|
| log and rethrow | let the exception handler log once |
| log every refusal in the handler | the exception handler does |
| log the start and end of each handler | a monitoring tool records requests by itself |
| `TelemetryClient` in Application | `ILogger` |
| swallow an exception without a log | log it with its context |

---

## 8. Registration

Nothing to register for logging. `/health` is public and checks the database
connection; use it for the platform's probe.

## 9. Testing

Logging has no automated test. In a product with a monitoring tool: after a deployment, call an endpoint, then find the request there with its SQL call.
