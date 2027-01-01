using TpdTemplate.Domain.Enums;
using TpdTemplate.Domain.Primitives;
using TpdTemplate.Domain.ValueObjects;

namespace TpdTemplate.Domain.Orders;

public sealed class Order : AggregateRoot, ITrackingHistoryEntity
{
    private readonly List<OrderLine> _lines = [];

    private Order() { }     // EF Core

    /// <summary>Human-readable reference, derived from the generated id. Null only between the two saves of a placement.</summary>
    public string? Number { get; private set; }
    public int CustomerId { get; private set; }

    [HistoryReadable("Status")]
    public OrderStatus StatusId { get; private set; }

    public DateTime PlacedDate { get; private set; }
    public Money Total { get; private set; } = null!;
    public IReadOnlyCollection<OrderLine> Lines => _lines;

    public static Order Place(int customerId, string currency, IReadOnlyCollection<OrderLineDraft> lines, DateTime placedDate)
    {
        if (lines.Count == 0) throw new DomainException("ORDER_EMPTY", "An order must have at least one line.");
        if (lines.Any(l => l.Quantity <= 0)) throw new DomainException("ORDER_QUANTITY_INVALID", "A quantity must be greater than zero.");

        var order = new Order
        {
            CustomerId = customerId,
            StatusId = OrderStatus.Pending,
            PlacedDate = placedDate,
            Total = lines.Aggregate(Money.Of(0, currency), (total, line) => total.Add(line.UnitPrice.Multiply(line.Quantity)))
        };
        order._lines.AddRange(lines.Select(l => new OrderLine(l)));
        return order;
    }

    /// <summary>Requires the generated id, hence a second save.</summary>
    /// <param name="day">The day of the shop on which it was placed. <see cref="PlacedDate"/> is in UTC, and can be in another year.</param>
    public void AssignNumber(DateOnly day)
    {
        if (Id == 0) throw new InvalidOperationException("The order must be saved before it gets a number.");
        if (Number is not null) return;

        Number = $"ORD-{day:yyyy}-{Id:D6}";
        MarkChanged();
    }

    public bool CanChangeTo(OrderStatus status) => (StatusId, status) switch
    {
        (OrderStatus.Pending, OrderStatus.Confirmed) => true,
        (OrderStatus.Pending or OrderStatus.Confirmed, OrderStatus.Cancelled) => true,
        _ => false
    };

    public void ChangeStatus(OrderStatus status)
    {
        if (!CanChangeTo(status))
            throw new DomainException("ORDER_STATUS_TRANSITION_INVALID", $"An order cannot go from {StatusId} to {status}.");

        StatusId = status;
        MarkChanged();

        if (status == OrderStatus.Cancelled)
            Raise(new OrderCancelledDomainEvent(Id, _lines.Select(l => new OrderCancelledDomainEvent.Line(l.ProductId, l.Quantity)).ToList()));
    }
}
