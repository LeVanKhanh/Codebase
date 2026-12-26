using System.Diagnostics;

namespace TpdTemplate.Infrastructure.Notifications;

internal sealed class NotificationService(NotificationQueue queue, ICurrentUser currentUser, ILogger<NotificationService> logger)
    : INotificationService
{
    public Task PublishAsync<TNotification>(TNotification notification, CancellationToken cancellationToken)
        where TNotification : HostedServiceNotification
    {
        notification.UserId = currentUser.Id;
        notification.TraceParent = Activity.Current?.Id;

        // The state is committed: a full queue must not turn a success into an error for the caller.
        if (!queue.TryEnqueue(notification))
            logger.LogError("Notification queue full: {Notification} dropped.", notification.GetType().FullName);
        return Task.CompletedTask;
    }
}
