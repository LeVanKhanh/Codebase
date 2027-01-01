using System.Data;
using TpdTemplate.Application.Features.Orders.Notifications;
using TpdTemplate.Application.Features.Orders.Validators;
using TpdTemplate.Application.Features.Settings.Common;
using TpdTemplate.Domain.Customers;
using TpdTemplate.Domain.Orders;
using TpdTemplate.Domain.Products;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Orders.Commands;

/// <summary>
/// The reference flow: validation, a diagnostic rule, an external service, a storage lookup, two aggregates,
/// an explicit transaction and a post-commit notification.
/// </summary>
public static class OrderPlace
{
    public sealed record Command(string Currency, IReadOnlyList<Command.Line> Lines) : IRequest<Result>
    {
        public sealed record Line(int ProductId, int Quantity);
    }

    public sealed record Result(int OrderId, string Number, decimal Total, string Currency);

    public sealed class Validator : AbstractValidator<Command>
    {
        private const int MaxQuantity = 10_000;

        public Validator()
        {
            RuleFor(c => c.Currency)
                .Must(Money.IsCurrencyCode).WithMessage(CommonErrors.CurrencyInvalid.Format(nameof(Command.Currency)));
            RuleFor(c => c.Lines)
                .NotEmpty().WithMessage(CommonErrors.Required.Format(nameof(Command.Lines)));
            RuleForEach(c => c.Lines).ChildRules(line => line
                .RuleFor(l => l.Quantity)
                .InclusiveBetween(1, MaxQuantity).WithMessage($"Quantity must be between 1 and {MaxQuantity}."));
        }
    }

    public sealed class Handler(
        IUnitOfWork unitOfWork,
        IExternalServiceProvider externalServiceProvider,
        IStorageServiceProvider storageServiceProvider,
        INotificationService notificationService,
        ICurrentUser currentUser,
        IDateTimeProvider clock,
        IMediator mediator) : IRequestHandler<Command, Result>
    {
        public async Task<Result> Handle(Command request, CancellationToken cancellationToken)
        {
            string currency = request.Currency.ToUpperInvariant();
            Dictionary<int, int> quantities = request.Lines
                .GroupBy(l => l.ProductId)
                .ToDictionary(g => g.Key, g => g.Sum(l => l.Quantity));

            // The price and the number go by one moment: around midnight a second look at the clock could give another day, or year.
            DateTime now = clock.UtcNow;
            DateOnly today = (await unitOfWork.GetShopTimeZoneAsync(cancellationToken)).DayOf(now);

            // 1. Load what the decision needs.
            Customer customer = await GetCustomerAsync(cancellationToken);
            List<Product> products = await GetProductsAsync(quantities.Keys, cancellationToken);

            // 2. Business rules, then external data. Both before the transaction: never hold a lock during an HTTP call.
            await mediator.Send(new ValidateStockAvailability.Command(quantities), cancellationToken);
            Dictionary<int, Money> unitPrices = await GetUnitPricesAsync(products, today, currency, cancellationToken);

            // 3. Explicit transaction because the number needs the generated id: two saves, one commit.
            // A concurrent order on the same product fails on Product.Version (409) instead of overselling.
            await using IUnitOfWorkTransaction transaction =
                await unitOfWork.BeginTransactionAsync(IsolationLevel.ReadCommitted, cancellationToken);

            foreach (Product product in products) product.ReserveStock(quantities[product.Id]);

            Order order = Order.Place(
                customer.Id,
                currency,
                products.Select(p => new OrderLineDraft(p.Id, p.Name, quantities[p.Id], unitPrices[p.Id])).ToList(),
                now);
            await unitOfWork.Order.AddAsync(order, cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);

            order.AssignNumber(today);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            // 4. Side effects only once the order is durable.
            await notificationService.PublishAsync(new OrderPlaced.Notification { OrderId = order.Id }, cancellationToken);

            return new Result(order.Id, order.Number!, order.Total.Amount, order.Total.Currency);
        }

        private async Task<Customer> GetCustomerAsync(CancellationToken cancellationToken)
        {
            string externalId = currentUser.Id;
            return await unitOfWork.Customer.Entities
                .FirstOrDefaultAsync(c => c.ExternalId == externalId, cancellationToken)
                ?? throw CustomerErrors.NotRegistered.ValidatorException();
        }

        private async Task<List<Product>> GetProductsAsync(IReadOnlyCollection<int> ids, CancellationToken cancellationToken)
        {
            List<Product> products = await unitOfWork.Product.Entities
                .Include(p => p.Prices)
                .Where(p => ids.Contains(p.Id))
                .ToListAsync(cancellationToken);

            List<int> missing = ids.Except(products.Select(p => p.Id)).ToList();
            if (missing.Count > 0) throw ProductErrors.NotFound.NotFoundException(string.Join(", ", missing));
            return products;
        }

        /// <summary>The price of each product on that day, in the currency of the order.</summary>
        private async Task<Dictionary<int, Money>> GetUnitPricesAsync(
            List<Product> products, DateOnly day, string currency, CancellationToken cancellationToken)
        {
            Dictionary<int, Money> prices = products.ToDictionary(p => p.Id, p => p.PriceAt(day));
            List<string> foreignCurrencies = prices.Values.Select(p => p.Currency).Where(c => c != currency).Distinct().ToList();
            if (foreignCurrencies.Count == 0) return prices;

            // Reference data: cached. The rate: asked live.
            if (await storageServiceProvider.Currency.GetItem(currency, cancellationToken) is null)
                throw OrderErrors.CurrencyNotSupported.ValidatorException(currency);

            var rates = new Dictionary<string, decimal> { [currency] = 1m };
            foreach (string source in foreignCurrencies)
                rates[source] = (await externalServiceProvider.ExchangeRate.GetLatestAsync(source, currency, cancellationToken)).Rate;

            return prices.ToDictionary(p => p.Key, p => p.Value.ConvertTo(currency, rates[p.Value.Currency]));
        }
    }
}
