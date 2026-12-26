using TpdTemplate.Domain.Primitives;
using TpdTemplate.Domain.ValueObjects;

namespace TpdTemplate.Domain.Orders;

/// <summary>A snapshot of what was sold: later product or price changes must not rewrite it.</summary>
public sealed class OrderLine : BaseEntity
{
    private OrderLine() { }     // EF Core

    internal OrderLine(OrderLineDraft draft)
    {
        ProductId = draft.ProductId;
        ProductName = draft.ProductName;
        Quantity = draft.Quantity;
        UnitPrice = draft.UnitPrice;
    }

    public int OrderId { get; private set; }
    public int ProductId { get; private set; }
    public string ProductName { get; private set; } = string.Empty;
    public int Quantity { get; private set; }

    /// <summary>Already converted to the currency of the order.</summary>
    public Money UnitPrice { get; private set; } = null!;
}

/// <summary>Input of <see cref="Order.Place"/>.</summary>
public sealed record OrderLineDraft(int ProductId, string ProductName, int Quantity, Money UnitPrice);
