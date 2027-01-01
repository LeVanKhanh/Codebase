using TpdTemplate.Application.Features.Products.Validators;
using TpdTemplate.Application.Features.Settings.Common;
using TpdTemplate.Domain.Products;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Products.Commands;

public static class ProductAdd
{
    public sealed record Command(
        string Sku, string Name, int CategoryId, int StockQuantity, decimal Price, string Currency,
        string? Description = null, string? Picture = null)
        : IProductDetails, IRequest<Result>;

    public sealed record Result(int ProductId);

    public sealed class Validator : ProductBaseValidator<Command>
    {
        public Validator(IUnitOfWork unitOfWork) : base(unitOfWork)
        {
            RuleFor(c => c.Sku)
                .Cascade(CascadeMode.Stop)
                .NotEmpty().WithMessage(CommonErrors.Required.Format(nameof(Command.Sku)))
                .MaximumLength(Product.SkuMaxLength)
                    .WithMessage(CommonErrors.MaxLength.Format(nameof(Command.Sku), Product.SkuMaxLength))
                .MustAsync(async (sku, cancellationToken) =>
                {
                    string normalized = Product.NormalizeSku(sku);
                    // IgnoreQueryFilters: a deleted product still owns its SKU (unique index).
                    return !await unitOfWork.Product.Entities.IgnoreQueryFilters()
                        .AnyAsync(p => p.Sku == normalized, cancellationToken);
                })
                .WithMessage(c => ProductErrors.SkuExists.Format(Product.NormalizeSku(c.Sku)));

            RuleFor(c => c.StockQuantity)
                .GreaterThanOrEqualTo(0).WithMessage(CommonErrors.NotNegative.Format(nameof(Command.StockQuantity)));
            RuleFor(c => c.Price)
                .Must(Money.IsPositive).WithMessage(CommonErrors.GreaterThan.Format(nameof(Command.Price), 0));
            RuleFor(c => c.Currency)
                .Must(Money.IsCurrencyCode).WithMessage(CommonErrors.CurrencyInvalid.Format(nameof(Command.Currency)));
        }
    }

    public sealed class Handler(IUnitOfWork unitOfWork, IDateTimeProvider clock) : IRequestHandler<Command, Result>
    {
        public async Task<Result> Handle(Command request, CancellationToken cancellationToken)
        {
            DateOnly today = (await unitOfWork.GetShopTimeZoneAsync(cancellationToken)).DayOf(clock.UtcNow);
            Product product = Product.Create(
                request.Sku, request.Name, request.CategoryId, request.StockQuantity,
                Money.Of(request.Price, request.Currency), today,
                request.Description, request.Picture);

            await unitOfWork.Product.AddAsync(product, cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return new Result(product.Id);
        }
    }
}
