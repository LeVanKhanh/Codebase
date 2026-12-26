using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Domain.Orders;

public sealed record OrderCancelledDomainEvent(int OrderId, IReadOnlyCollection<OrderCancelledDomainEvent.Line> Lines) : IDomainEvent
{
    public sealed record Line(int ProductId, int Quantity);
}
