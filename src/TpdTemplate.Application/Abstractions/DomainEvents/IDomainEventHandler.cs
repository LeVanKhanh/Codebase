using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Application.Abstractions.DomainEvents;

/// <summary>
/// Runs inside <see cref="IUnitOfWork.SaveChangesAsync"/>, before the write: what it changes is saved with what caused it.
/// It must not call SaveChangesAsync itself, nor do I/O outside the database.
/// </summary>
public interface IDomainEventHandler<in TEvent> where TEvent : IDomainEvent
{
    Task Handle(TEvent domainEvent, CancellationToken cancellationToken);
}
