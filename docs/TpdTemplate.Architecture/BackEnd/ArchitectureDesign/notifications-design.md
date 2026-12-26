# Notifications Design

**Scope:** what must happen **after** the commit, such as an e-mail or a call to a downstream system:
`INotificationService`, `HostedServiceNotification`, the queue and its background service.

**Open this document when the spec says "…and notify / e-mail / inform".** When another aggregate must change
together with the first one, you want a domain event ([domain-design §5](domain-design.md)).

---

## 1. Responsibility

A side effect must not slow the caller down, and its failure must not undo what is already saved. The command
commits, puts a small message in a queue and answers. A background service handles the message in its own DI scope.

| | Domain event | Notification |
|---|---|---|
| Runs | in `SaveChangesAsync`, before the write | after the commit, in the background |
| A failure | cancels the whole operation | is logged |
| For | consistency between aggregates | e-mail, calls to other systems |
| Contract | `IDomainEventHandler<T>` | `INotificationHandler<T>` |

---

## 2. The pipeline

```
Handler ── commit ──► INotificationService.PublishAsync ──► NotificationQueue (in memory, 1000 slots)
   │                      stamps UserId and TraceParent                │
   └──► response                                                       ▼
                                   PublishNotificationHostedService: one at a time, one scope each
                                                                       │
                                                                       ▼
                                             IMediator.Publish ──► every NotificationHandler
```

- **The queue is in memory, so it is lossy.** What is queued when the process stops abruptly is lost, and a full
  queue drops the message with an error log. On a normal shutdown the queue is drained, within the host's
  shutdown timeout.
- There is no retry. A handler that throws is logged, and the message is gone.
- With several instances, each one drains its own queue.

> **When a side effect must never be lost, use an outbox:** write the message to a table in the same transaction as
> the change, and let a background service send it and mark it done. Handlers must then be idempotent, because a
> message may be delivered twice. The ports stay the same; replace `NotificationQueue` and `NotificationService`.

---

## 3. Canonical code

### 3.1 Publishing — after the commit

From [`OrderPlace.cs`](../../../../src/TpdTemplate.Application/Features/Orders/Commands/OrderPlace.cs):

```csharp
await transaction.CommitAsync(cancellationToken);

// 4. Side effects only once the order is durable.
await notificationService.PublishAsync(new OrderPlaced.Notification { OrderId = order.Id }, cancellationToken);
```

`PublishAsync` does not throw on a delivery problem: the order exists, and the caller must be told so.

### 3.2 The notification and its handler

From [`OrderPlaced.cs`](../../../../src/TpdTemplate.Application/Features/Orders/Notifications/OrderPlaced.cs):

```csharp
public sealed class Notification : HostedServiceNotification
{
    public required int OrderId { get; init; }
}

public sealed class NotificationHandler(IUnitOfWork unitOfWork, IEmailSender emailSender, ILogger<NotificationHandler> logger)
    : INotificationHandler<Notification>
```

### 3.3 The base class

[`HostedServiceNotification`](../../../../src/TpdTemplate.Application/Abstractions/Notifications/INotificationService.cs)
carries what is stamped at publish time, because the handler has no HTTP request:

| Property | Use |
|---|---|
| `UserId` | who caused it |
| `TraceParent` | correlates the background work with the request ([observability-design §5](observability-design.md)) |

**It deliberately carries no access token.** A user's token may expire before the message is handled, and must not be
kept beyond the request it was sent for. Background work uses the application's own credentials.

---

## 4. Naming and file mapping

| Element | Name |
|---|---|
| file | `Features/<F>/Notifications/<PastTenseEvent>.cs`, e.g. `OrderPlaced` |
| message | nested `sealed class Notification : HostedServiceNotification` |
| handler | nested `sealed class NotificationHandler : INotificationHandler<Notification>` |

---

## 5. Writing a handler — the rules

1. **Carry ids, not entities.** Reload the current state; it may have changed, or be gone. Log and return in that case.
2. **Do not decide.** Business rules were settled by the command. The only way to refuse left is a log line.
3. **Inject the same ports as anywhere else.** The handler gets its own DI scope, so `IUnitOfWork` and
   `IExternalServiceProvider` are fresh. There is no second set of interfaces for background work.
4. **There is no current user.** `ICurrentUser.Id` is `"system"`, and a save made here is audited as such. Use
   `notification.UserId` when it matters who caused it.
5. **Be safe to run twice** if you may move to an outbox.

---

## 6. Several reactions to one event

Any number of handlers may implement `INotificationHandler<T>` for the same notification. They run one after the other
and share a scope. One that fails does not prevent the others from running.

---

## 7. Anti-patterns

| Don't | Do |
|---|---|
| publish before the commit | commit first, or the message announces something that may not exist |
| publish from a domain event handler | it runs before the commit; publish from the use case |
| send the e-mail in the command handler | the caller waits, and a mail failure looks like a refused order |
| put the user's token, an entity or a `DbContext` in the message | ids |
| `Task.Run` | no scope, no log, no drain at shutdown |
| rely on it for money or legal obligations | an outbox |

---

## 8. Registration

`AddNotifications` in
[`PublishNotificationHostedService.cs`](../../../../src/TpdTemplate.Infrastructure/Notifications/PublishNotificationHostedService.cs):
the queue is a singleton, the service is scoped (it reads `ICurrentUser`), plus the hosted service. Handlers are found by
the mediator scan.

`IEmailSender` is implemented by
[`LoggingEmailSender`](../../../../src/TpdTemplate.Infrastructure/Services/LoggingEmailSender.cs), a placeholder that logs the
subject. Replace it before going live.

## 9. Testing

In scenarios `INotificationService` is a fake that records what was published. A scenario asserts that nothing was
published when the command failed, or runs the recorded handlers for real and asserts the e-mail. See
[testing-design](testing-design.md).
