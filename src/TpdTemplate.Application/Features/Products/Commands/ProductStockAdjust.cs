using TpdTemplate.Domain.Products;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Products.Commands;

public static class ProductStockAdjust
{
    /// <param name="Quantity">Units to add, or to take away when negative.</param>
    public sealed record Command(int ProductId, int Quantity) : IRequest<Result>;

    /// <param name="StockQuantity">The stock after the adjustment.</param>
    public sealed record Result(int StockQuantity);

    public sealed class Validator : AbstractValidator<Command>
    {
        private const int MaxQuantity = 10_000;

        public Validator() =>
            RuleFor(c => c.Quantity)
                .Must(quantity => quantity is >= -MaxQuantity and <= MaxQuantity and not 0)
                .WithMessage($"Quantity must be between -{MaxQuantity} and {MaxQuantity}, and not 0.");
    }

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Command, Result>
    {
        public async Task<Result> Handle(Command request, CancellationToken cancellationToken)
        {
            Product product = await unitOfWork.Product.Entities
                .FirstOrDefaultAsync(p => p.Id == request.ProductId, cancellationToken)
                ?? throw ProductErrors.NotFound.NotFoundException(request.ProductId);

            // Judged on the loaded row, the one that is changed: a second read could see another stock.
            if (-request.Quantity > product.StockQuantity)
                throw ProductErrors.AdjustmentExceedsStock.ValidatorExceptionWithDiagnostic(
                    new AdjustmentExceedsStockDiagnosticData(product.Id, product.Sku, request.Quantity, product.StockQuantity),
                    product.StockQuantity, product.Sku);

            product.AdjustStock(request.Quantity);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return new Result(product.StockQuantity);
        }
    }
}
