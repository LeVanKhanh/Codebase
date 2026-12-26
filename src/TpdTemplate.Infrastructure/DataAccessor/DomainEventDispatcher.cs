namespace TpdTemplate.Infrastructure.DataAccessor;

/// <summary>Resolves handlers lazily: they depend on IUnitOfWork, which depends on this class.</summary>
internal sealed class DomainEventDispatcher(IServiceProvider serviceProvider)
{
    public Task DispatchAsync(IDomainEvent domainEvent, CancellationToken cancellationToken)
    {
        // dynamic selects DispatchCore<TEvent> from the runtime type of the event.
        return DispatchCore((dynamic)domainEvent, cancellationToken);
    }

    private async Task DispatchCore<TEvent>(TEvent domainEvent, CancellationToken cancellationToken) where TEvent : IDomainEvent
    {
        foreach (IDomainEventHandler<TEvent> handler in serviceProvider.GetServices<IDomainEventHandler<TEvent>>())
            await handler.Handle(domainEvent, cancellationToken);
    }
}
