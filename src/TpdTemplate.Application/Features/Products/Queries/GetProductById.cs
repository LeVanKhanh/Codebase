using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Products.Queries;

public static class GetProductById
{
    public sealed record Query(int ProductId) : IRequest<Result>;

    public sealed class Result
    {
        public required int ProductId { get; init; }
        public required string Sku { get; init; }
        public required string Name { get; init; }
        public required string? Description { get; init; }
        public required string? Picture { get; init; }
        public required int CategoryId { get; init; }
        public required string? CategoryName { get; init; }
        public required int StockQuantity { get; init; }
        public required IReadOnlyList<PriceVersion> Prices { get; init; }

        public sealed record PriceVersion(decimal Amount, string Currency, DateOnly EffectiveFrom);
    }

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Query, Result>
    {
        public async Task<Result> Handle(Query request, CancellationToken cancellationToken) =>
            await unitOfWork.Product.Entities
                .Where(p => p.Id == request.ProductId)
                .Select(p => new Result
                {
                    ProductId = p.Id,
                    Sku = p.Sku,
                    Name = p.Name,
                    Description = p.Description,
                    Picture = p.Picture,
                    CategoryId = p.CategoryId,
                    CategoryName = unitOfWork.Category.Entities.Where(c => c.Id == p.CategoryId).Select(c => c.Name).FirstOrDefault(),
                    StockQuantity = p.StockQuantity,
                    Prices = p.Prices
                        .OrderBy(v => v.EffectiveFrom)
                        .Select(v => new Result.PriceVersion(v.Price.Amount, v.Price.Currency, v.EffectiveFrom))
                        .ToList()
                })
                .FirstOrDefaultAsync(cancellationToken)
            ?? throw ProductErrors.NotFound.NotFoundException(request.ProductId);
    }
}
