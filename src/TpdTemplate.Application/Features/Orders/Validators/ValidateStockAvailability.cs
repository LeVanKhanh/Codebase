using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Orders.Validators;

/// <summary>
/// A business rule with numbers, as its own request: reusable, testable, and its refusal carries a diagnostic
/// (which a FluentValidation rule cannot do).
/// </summary>
public static class ValidateStockAvailability
{
    /// <param name="QuantityByProductId">Requested quantity per product.</param>
    public sealed record Command(IReadOnlyDictionary<int, int> QuantityByProductId) : IRequest;

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Command>
    {
        public async Task Handle(Command request, CancellationToken cancellationToken)
        {
            List<int> ids = request.QuantityByProductId.Keys.ToList();
            var stocks = await unitOfWork.Product.Entities
                .Where(p => ids.Contains(p.Id))
                .Select(p => new { p.Id, p.Sku, p.StockQuantity })
                .ToListAsync(cancellationToken);

            List<StockInsufficientDiagnosticData.Line> shortages = stocks
                .Where(s => request.QuantityByProductId[s.Id] > s.StockQuantity)
                .Select(s => new StockInsufficientDiagnosticData.Line(s.Id, s.Sku, request.QuantityByProductId[s.Id], s.StockQuantity))
                .ToList();

            if (shortages.Count > 0)
                throw OrderErrors.StockInsufficient.ValidatorExceptionWithDiagnostic(
                    new StockInsufficientDiagnosticData(shortages), string.Join(", ", shortages.Select(s => s.Sku)));
        }
    }
}
