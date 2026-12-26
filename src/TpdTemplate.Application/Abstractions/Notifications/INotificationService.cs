namespace TpdTemplate.Application.Abstractions.Notifications;

/// <summary>Queues a side effect that runs after the response is sent. Call it only after the commit.</summary>
public interface INotificationService
{
    /// <summary>Never throws on a delivery problem: the state it announces is already durable.</summary>
    Task PublishAsync<TNotification>(TNotification notification, CancellationToken cancellationToken)
        where TNotification : HostedServiceNotification;
}

/// <summary>
/// Base of every post-commit notification. The context is stamped at publish time, because the handler has no HTTP request.
/// It deliberately carries no access token: background work uses the application's own credentials.
/// </summary>
public abstract class HostedServiceNotification : INotification
{
    /// <summary>W3C trace id of the request that published it, to correlate both in telemetry.</summary>
    public string? TraceParent { get; set; }
    public string UserId { get; set; } = string.Empty;
}
