using TpdTemplate.Domain.Orders;
using TpdTemplate.Domain.Products;

namespace TpdTemplate.Application.Features.Orders.DomainEventHandlers;

/// <summary>Keeps two aggregates consistent: a cancelled order gives its stock back, in the same transaction.</summary>
public sealed class RestockOnOrderCancelled(IUnitOfWork unitOfWork) : IDomainEventHandler<OrderCancelledDomainEvent>
{
    public async Task Handle(OrderCancelledDomainEvent domainEvent, CancellationToken cancellationToken)
    {
        List<int> ids = domainEvent.Lines.Select(l => l.ProductId).ToList();
        Dictionary<int, Product> products = await unitOfWork.Product.Entities
            .IgnoreQueryFilters()     // a product deleted since the order still gets its stock back
            .Where(p => ids.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, cancellationToken);

        foreach (OrderCancelledDomainEvent.Line line in domainEvent.Lines) products[line.ProductId].Restock(line.Quantity);
    }
}
