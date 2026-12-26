namespace TpdTemplate.Infrastructure.Mediator;

internal abstract class NotificationProcessorBase
{
    public abstract Task Handle(INotification notification, IServiceProvider serviceProvider, CancellationToken cancellationToken);
}

internal sealed class NotificationProcessor<TNotification> : NotificationProcessorBase where TNotification : INotification
{
    public override async Task Handle(INotification notification, IServiceProvider serviceProvider, CancellationToken cancellationToken)
    {
        // One after the other: the handlers share the scoped DbContext.
        List<Exception> failures = [];
        foreach (INotificationHandler<TNotification> handler in serviceProvider.GetServices<INotificationHandler<TNotification>>())
        {
            try
            {
                await handler.Handle((TNotification)notification, cancellationToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                failures.Add(exception);     // one failing handler does not silence the others
            }
        }
        if (failures.Count > 0) throw new AggregateException(failures);
    }
}
