using System.Diagnostics;
using Microsoft.Extensions.Hosting;

namespace TpdTemplate.Infrastructure.Notifications;

/// <summary>Drains the queue, one notification at a time, each in its own scope.</summary>
internal sealed class PublishNotificationHostedService(
    NotificationQueue queue,
    IServiceScopeFactory scopeFactory,
    ILogger<PublishNotificationHostedService> logger) : BackgroundService
{
    public const string ActivitySourceName = "TpdTemplate.Notifications";
    private static readonly ActivitySource s_activitySource = new(ActivitySourceName);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Not stoppingToken: at shutdown StopAsync closes the queue and what is already in it is still handled,
        // within the host's shutdown timeout.
        await foreach (HostedServiceNotification notification in queue.ReadAllAsync(CancellationToken.None))
            await HandleAsync(notification);
    }

    public override Task StopAsync(CancellationToken cancellationToken)
    {
        queue.Complete();
        // base.StopAsync waits for ExecuteAsync to drain the queue, or for cancellationToken.
        return base.StopAsync(cancellationToken);
    }

    private async Task HandleAsync(HostedServiceNotification notification)
    {
        string name = notification.GetType().FullName!;
        // Same trace as the request that published it, so both read as one operation in telemetry.
        using Activity? activity = s_activitySource.StartActivity(name, ActivityKind.Consumer, notification.TraceParent);
        try
        {
            await using AsyncServiceScope scope = scopeFactory.CreateAsyncScope();
            await scope.ServiceProvider.GetRequiredService<IMediator>().Publish(notification);
        }
        catch (Exception exception)
        {
            activity?.SetStatus(ActivityStatusCode.Error);
            logger.LogError(exception, "Notification {Notification} failed.", name);
        }
    }
}

internal static class NotificationsDependencyInjection
{
    public static IServiceCollection AddNotifications(this IServiceCollection services)
    {
        services.AddSingleton<NotificationQueue>();
        services.AddScoped<INotificationService, NotificationService>();
        services.AddHostedService<PublishNotificationHostedService>();
        return services;
    }
}
