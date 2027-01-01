using TpdTemplate.Application.Features.Settings.Common;
using TpdTemplate.Domain.Products;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Products.Commands;

/// <summary>Dated data: a price in force is never edited, a future version is added.</summary>
public static class ProductPriceSchedule
{
    public sealed record Command(int ProductId, decimal Price, string Currency, DateOnly EffectiveFrom) : IRequest;

    public sealed class Validator : AbstractValidator<Command>
    {
        public Validator()
        {
            RuleFor(c => c.Price)
                .Must(Money.IsPositive).WithMessage(CommonErrors.GreaterThan.Format(nameof(Command.Price), 0));
            RuleFor(c => c.Currency)
                .Must(Money.IsCurrencyCode).WithMessage(CommonErrors.CurrencyInvalid.Format(nameof(Command.Currency)));
        }
    }

    public sealed class Handler(IUnitOfWork unitOfWork, IDateTimeProvider clock) : IRequestHandler<Command>
    {
        public async Task Handle(Command request, CancellationToken cancellationToken)
        {
            Product product = await unitOfWork.Product.Entities
                .Include(p => p.Prices)
                .FirstOrDefaultAsync(p => p.Id == request.ProductId, cancellationToken)
                ?? throw ProductErrors.NotFound.NotFoundException(request.ProductId);

            DateOnly today = (await unitOfWork.GetShopTimeZoneAsync(cancellationToken)).DayOf(clock.UtcNow);

            // The timeline rules are invariants of the aggregate, not of this use case.
            product.SchedulePrice(Money.Of(request.Price, request.Currency), request.EffectiveFrom, today);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
