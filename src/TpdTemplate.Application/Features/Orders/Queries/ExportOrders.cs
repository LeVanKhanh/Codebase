using TpdTemplate.Application.Features.Settings.Common;
using TpdTemplate.Domain.Settings;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Orders.Queries;

/// <summary>A query whose result is a file. The handler shapes the rows; how .xlsx is written is Infrastructure's.</summary>
public static class ExportOrders
{
    /// <summary>Two days of the shop, both included.</summary>
    public sealed record Query(DateOnly From, DateOnly To) : IRequest<Result>;

    public sealed record Result(string FileName, string ContentType, byte[] Content);

    public sealed class Validator : AbstractValidator<Query>
    {
        private const int MaxDays = 366;

        public Validator()
        {
            RuleFor(q => q.From)
                .NotEmpty().WithMessage(CommonErrors.Required.Format(nameof(Query.From)));
            RuleFor(q => q.To)
                .Must((query, to) => to >= query.From && to.DayNumber - query.From.DayNumber < MaxDays)
                .WithMessage($"'To' must not be before 'From', and the period cannot exceed {MaxDays} days.");
        }
    }

    public sealed class Handler(IUnitOfWork unitOfWork, ISpreadsheetWriter spreadsheetWriter) : IRequestHandler<Query, Result>
    {
        private static readonly string[] s_headers = ["Number", "Placed", "Status", "Customer", "Total", "Currency"];

        public async Task<Result> Handle(Query request, CancellationToken cancellationToken)
        {
            ShopTimeZone shop = await unitOfWork.GetShopTimeZoneAsync(cancellationToken);
            DateTime from = shop.StartOf(request.From);
            DateTime end = shop.EndOf(request.To);

            var orders = await unitOfWork.Order.Entities
                .Where(o => o.PlacedDate >= from && o.PlacedDate < end)
                .OrderBy(o => o.Id)
                .Select(o => new
                {
                    o.Number,
                    o.PlacedDate,
                    o.StatusId,
                    Customer = unitOfWork.Customer.Entities.Where(c => c.Id == o.CustomerId).Select(c => c.FullName).First(),
                    o.Total.Amount,
                    o.Total.Currency
                })
                .ToListAsync(cancellationToken);

            byte[] content = spreadsheetWriter.Write("Orders", s_headers, orders.Select(o =>
                (IReadOnlyList<object?>)[o.Number, shop.TimeAt(o.PlacedDate), o.StatusId.ToString(), o.Customer, o.Amount, o.Currency]));

            return new Result(
                $"orders_{request.From:yyyyMMdd}_{request.To:yyyyMMdd}.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                content);
        }
    }
}
