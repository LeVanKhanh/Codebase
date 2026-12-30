using TpdTemplate.Application.Features.Products.Validators;
using TpdTemplate.Domain.Products;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Products.Commands;

public static class ProductUpdate
{
    public sealed record Command(int ProductId, string Name, int CategoryId, string? Description, string? Picture)
        : IProductDetails, IRequest;

    public sealed class Validator(IUnitOfWork unitOfWork) : ProductBaseValidator<Command>(unitOfWork);

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Command>
    {
        public async Task Handle(Command request, CancellationToken cancellationToken)
        {
            Product product = await unitOfWork.Product.Entities
                .FirstOrDefaultAsync(p => p.Id == request.ProductId, cancellationToken)
                ?? throw ProductErrors.NotFound.NotFoundException(request.ProductId);

            product.Update(request.Name, request.CategoryId, request.Description, request.Picture);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
