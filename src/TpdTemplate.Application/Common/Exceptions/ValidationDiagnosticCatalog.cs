namespace TpdTemplate.Application.Common.Exceptions;

/// <summary>Stable wire codes. Clients and support match on them: never rename one.</summary>
public static class ValidationDiagnosticErrorCodes
{
    public const string OrderStockInsufficient = "ORDER_STOCK_INSUFFICIENT";
    public const string ProductAdjustmentExceedsStock = "PRODUCT_ADJUSTMENT_EXCEEDS_STOCK";
}

/// <summary>
/// Every diagnostic the API can emit: code → request type → kind → payload. Adding one takes three edits here
/// (code, payload, definition) plus its row in docs/TpdTemplate.Specs/Support/ticket-analysis-playbook.md.
/// </summary>
public static class ValidationDiagnosticCatalog
{
    private const string SchemaVersion = "1.0";

    public static IReadOnlyDictionary<string, Definition> ByErrorCode { get; } = new Dictionary<string, Definition>
    {
        [ValidationDiagnosticErrorCodes.OrderStockInsufficient] = new("Order", "StockInsufficient", typeof(StockInsufficientDiagnosticData)),
        [ValidationDiagnosticErrorCodes.ProductAdjustmentExceedsStock] = new("Product", "AdjustmentExceedsStock", typeof(AdjustmentExceedsStockDiagnosticData))
    };

    public static ValidationDiagnostic Create(string errorCode, object data)
    {
        Definition definition = ByErrorCode[errorCode];
        if (data.GetType() != definition.PayloadType)
            throw new ArgumentException($"{errorCode} expects {definition.PayloadType.Name}.", nameof(data));
        return new ValidationDiagnostic(SchemaVersion, definition.RequestType, definition.Kind, data);
    }

    public sealed record Definition(string RequestType, string Kind, Type PayloadType);
}

public sealed record StockInsufficientDiagnosticData(IReadOnlyCollection<StockInsufficientDiagnosticData.Line> Lines)
{
    public sealed record Line(int ProductId, string Sku, int RequestedQuantity, int AvailableQuantity);
}

public sealed record AdjustmentExceedsStockDiagnosticData(int ProductId, string Sku, int Adjustment, int AvailableQuantity);
