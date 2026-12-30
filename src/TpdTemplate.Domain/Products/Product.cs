using System.Text.RegularExpressions;
using TpdTemplate.Domain.Primitives;
using TpdTemplate.Domain.ValueObjects;

namespace TpdTemplate.Domain.Products;

public sealed partial class Product : AggregateRoot, ITrackingHistoryEntity
{
    public const int SkuMaxLength = 32;
    public const int NameMaxLength = 128;
    public const int DescriptionMaxLength = 200;
    public const int PictureMaxLength = 64;

    /// <summary>Far below the largest int, so that a cancelled order can always give its units back.</summary>
    public const int MaxAdjustedStock = 1_000_000_000;

    private readonly List<ProductPrice> _prices = [];

    private Product() { }     // EF Core

    public string Sku { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string? Description { get; private set; }

    /// <summary>The name of a picture file that comes with the site, never an address.</summary>
    public string? Picture { get; private set; }

    /// <summary>What the catalogue is searched in: name, description and SKU, see <see cref="SearchableText"/>.</summary>
    [HistoryIgnored]
    public string SearchText { get; private set; } = string.Empty;

    /// <summary>Other aggregates are referenced by id, never by navigation.</summary>
    [HistoryReadable("Category")]
    public int CategoryId { get; private set; }

    [HistoryReadable("Stock")]
    public int StockQuantity { get; private set; }

    /// <summary>Soft delete: a disabled product is hidden by a global query filter.</summary>
    public bool Disabled { get; private set; }

    public IReadOnlyCollection<ProductPrice> Prices => _prices;

    public static Product Create(
        string sku, string name, int categoryId, int stockQuantity, Money price, DateOnly effectiveFrom,
        string? description = null, string? picture = null)
    {
        if (stockQuantity < 0) throw new DomainException("PRODUCT_STOCK_NEGATIVE", "The stock cannot be negative.");

        var product = new Product
        {
            Sku = NormalizeSku(sku),
            StockQuantity = stockQuantity
        };
        product.SetDetails(name, categoryId, description, picture);
        product._prices.Add(new ProductPrice(price, effectiveFrom));
        return product;
    }

    /// <summary>One rule for what is stored and what uniqueness is checked against.</summary>
    public static string NormalizeSku(string sku) => sku.Trim().ToUpperInvariant();

    /// <summary>A file name only: an address elsewhere would tell another company who looks at the catalogue.</summary>
    public static bool IsPictureName(string picture) => picture.Length <= PictureMaxLength && PictureName().IsMatch(picture);

    /// <summary>Replaces all of them: a description or a picture that is null is removed.</summary>
    public void Update(string name, int categoryId, string? description, string? picture)
    {
        SetDetails(name, categoryId, description, picture);
        MarkChanged();
    }

    public void Disable()
    {
        Disabled = true;
        MarkChanged();
    }

    public void ReserveStock(int quantity)
    {
        EnsurePositive(quantity);
        if (quantity > StockQuantity)
            throw new DomainException("PRODUCT_STOCK_INSUFFICIENT", $"Only {StockQuantity} unit(s) of {Sku} are in stock.");

        StockQuantity -= quantity;
        MarkChanged();
    }

    public void Restock(int quantity)
    {
        EnsurePositive(quantity);
        StockQuantity += quantity;
        MarkChanged();
    }

    /// <summary>Adds units, or takes them away when negative. Never sets a total: units ordered in the meantime still count.</summary>
    public void AdjustStock(int quantity)
    {
        if (quantity < 0)
        {
            ReserveStock(-quantity);
            return;
        }

        if (quantity > MaxAdjustedStock - StockQuantity)
            throw new DomainException("PRODUCT_STOCK_TOO_HIGH", $"The stock of {Sku} would become too high.");
        Restock(quantity);
    }

    /// <summary>The past is read-only: a price in force is never edited, a new version is scheduled after today.</summary>
    public void SchedulePrice(Money price, DateOnly effectiveFrom, DateOnly today)
    {
        if (effectiveFrom <= today)
            throw new DomainException("PRODUCT_PRICE_NOT_FUTURE", "A new price must take effect after today.");
        if (_prices.Any(p => p.EffectiveFrom == effectiveFrom))
            throw new DomainException("PRODUCT_PRICE_DUPLICATE", $"A price already takes effect on {effectiveFrom:yyyy-MM-dd}.");
        if (_prices.Any(p => p.Price.Currency != price.Currency))
            throw new DomainException("PRODUCT_PRICE_CURRENCY_CHANGED", "All prices of a product must use the same currency.");

        _prices.Add(new ProductPrice(price, effectiveFrom));
        MarkChanged();
    }

    public Money PriceAt(DateOnly date) =>
        _prices.Where(p => p.EffectiveFrom <= date).MaxBy(p => p.EffectiveFrom)?.Price
        ?? throw new DomainException("PRODUCT_PRICE_MISSING", $"Product {Sku} has no price on {date:yyyy-MM-dd}.");

    private void SetDetails(string name, int categoryId, string? description, string? picture)
    {
        Name = name.Trim();
        CategoryId = categoryId;
        Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        Picture = string.IsNullOrEmpty(picture) ? null : picture;
        SearchText = SearchableText.Of(Name, Description, Sku);
    }

    [GeneratedRegex(@"\A[a-z0-9-]+\.(webp|avif|jpg|jpeg|png)\z")]
    private static partial Regex PictureName();

    private static void EnsurePositive(int quantity)
    {
        if (quantity <= 0) throw new DomainException("PRODUCT_QUANTITY_INVALID", "A quantity must be greater than zero.");
    }
}
