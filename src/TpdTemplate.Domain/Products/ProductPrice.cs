using TpdTemplate.Domain.Primitives;
using TpdTemplate.Domain.ValueObjects;

namespace TpdTemplate.Domain.Products;

/// <summary>One dated version of a product's price. In force from <see cref="EffectiveFrom"/> until the next version starts.</summary>
public sealed class ProductPrice : BaseEntity
{
    private ProductPrice() { }     // EF Core

    internal ProductPrice(Money price, DateOnly effectiveFrom)
    {
        Price = price;
        EffectiveFrom = effectiveFrom;
    }

    public int ProductId { get; private set; }
    public Money Price { get; private set; } = null!;
    public DateOnly EffectiveFrom { get; private set; }
}
