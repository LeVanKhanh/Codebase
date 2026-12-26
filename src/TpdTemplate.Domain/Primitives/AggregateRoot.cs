namespace TpdTemplate.Domain.Primitives;

/// <summary>
/// The consistency boundary. Only roots have a repository; children are reached through their root.
/// </summary>
public abstract class AggregateRoot : BaseEntity
{
    private readonly List<IDomainEvent> _domainEvents = [];

    /// <summary>Optimistic-concurrency token. Renewed by every mutation, including one that only touches a child.</summary>
    public Guid Version { get; private set; } = Guid.NewGuid();

    public IReadOnlyCollection<IDomainEvent> DomainEvents => _domainEvents;

    public void ClearDomainEvents() => _domainEvents.Clear();

    protected void Raise(IDomainEvent domainEvent) => _domainEvents.Add(domainEvent);

    /// <summary>Call from every method that changes the aggregate.</summary>
    protected void MarkChanged() => Version = Guid.NewGuid();
}
