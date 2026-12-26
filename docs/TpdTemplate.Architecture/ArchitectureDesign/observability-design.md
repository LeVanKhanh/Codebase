# Observability Design

**Scope:** telemetry (Application Insights), logging, correlation, health.

**Open this document when you add a log line, a background process, or wonder why something is not in the telemetry.**

---

## 1. Responsibility

Operators must be able to answer "what failed, for which request, and why" without a debugger. Application code only uses `ILogger<T>`
and never depends on a telemetry SDK. The SDK is one line in the composition root, and can be replaced there.

---

## 2. Wiring

[`ObservabilityDependencyInjection.cs`](../../../src/TpdTemplate.Api/Observability/ObservabilityDependencyInjection.cs):

```csharp
string? connectionString = configuration["ApplicationInsights:ConnectionString"];
if (string.IsNullOrWhiteSpace(connectionString)) return services;

services.AddApplicationInsightsTelemetry(options => options.ConnectionString = connectionString);
```

Enabled by its connection string alone: `ApplicationInsights:ConnectionString`, or the environment variable
`ApplicationInsights__ConnectionString`. **Without one, the application only logs to the console.** One resource per environment.

The package is version 3, which is built on OpenTelemetry. Requests, outgoing HTTP calls, SQL calls and `ILogger` entries are collected without code.
Samples written for version 2 (`ITelemetryInitializer`, `ITelemetryProcessor`) do not apply.

---

## 3. What reaches the telemetry

| Filter | Set in |
|---|---|
| log level: `Information`, but `Warning` for ASP.NET Core, EF Core and `HttpClient` | `Logging:LogLevel` in [`appsettings.json`](../../../src/TpdTemplate.Api/appsettings.json) |
| sampling | `TracesPerSecond` or `SamplingRatio` in the options of `AddApplicationInsightsTelemetry`; the SDK's default applies today |

There is no custom filter. **Expected refusals are not errors**: the
[exception middleware](exceptions-design.md) logs a 4xx as information and only statuses from 500 up as errors. An alert on errors therefore means something. A
502 is an error too: another system failed, and someone should know.

---

## 4. Who made the request

The telemetry does not record the user. When an investigation needs it, log `ICurrentUser.Id`, which is a technical id and not an address. For changes to data, the
audit columns and `EntityChangeHistory` already say who did what ([data-accessor-design §6](data-accessor-design.md)).

---

## 5. Background work

A notification is handled after the request has ended. To keep both in one trace, `NotificationService` stamps the request's trace id on the message, and
[`PublishNotificationHostedService`](../../../src/TpdTemplate.Infrastructure/Notifications/PublishNotificationHostedService.cs) starts an activity whose parent it is:

```csharp
using Activity? activity = s_activitySource.StartActivity(name, ActivityKind.Consumer, notification.TraceParent);
```

The SDK only exports the activity sources it is told about: `AddObservability` registers this one. A new source needs its own
`AddSource` line there, or `StartActivity` returns null.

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
| log and rethrow | let the middleware log once |
| log every refusal in the handler | the middleware does |
| log the start and end of each handler | the request is already in the telemetry |
| `TelemetryClient` in Application | `ILogger` |
| swallow an exception without a log | log it with its context |

---

## 8. Registration

`builder.Services.AddObservability(builder.Configuration)` in [`Program.cs`](../../../src/TpdTemplate.Api/Program.cs). `/health` is public and checks the database
connection; use it for the platform's probe.

## 9. Testing

Telemetry has no automated test. After a deployment, call an endpoint, then find the request in Application Insights together with its SQL dependency.
