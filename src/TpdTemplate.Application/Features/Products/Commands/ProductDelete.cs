using TpdTemplate.Domain.Products;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Products.Commands;

/// <summary>Soft delete with a referential guard.</summary>
public static class ProductDelete
{
    public sealed record Command(int ProductId) : IRequest;

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Command>
    {
        public async Task Handle(Command request, CancellationToken cancellationToken)
        {
            Product product = await unitOfWork.Product.Entities
                .FirstOrDefaultAsync(p => p.Id == request.ProductId, cancellationToken)
                ?? throw ProductErrors.NotFound.NotFoundException(request.ProductId);

            bool isOrdered = await unitOfWork.Order.ExistAsync(
                o => o.StatusId == OrderStatus.Pending && o.Lines.Any(l => l.ProductId == request.ProductId), cancellationToken);
            if (isOrdered) throw ProductErrors.HasPendingOrders.ValidatorException(request.ProductId);

            product.Disable();
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
