using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Orders.Queries;

public static class GetOrderById
{
    public sealed record Query(int OrderId) : IRequest<Result>;

    public sealed class Result
    {
        public required int OrderId { get; init; }
        public required string? Number { get; init; }
        public required OrderStatus Status { get; init; }
        public required DateTime PlacedDate { get; init; }
        public required decimal Total { get; init; }
        public required string Currency { get; init; }
        public required IReadOnlyList<Line> Lines { get; init; }

        public sealed record Line(int ProductId, string ProductName, int Quantity, decimal UnitPrice);
    }

    public sealed class Handler(IUnitOfWork unitOfWork, ICurrentUser currentUser) : IRequestHandler<Query, Result>
    {
        public async Task<Result> Handle(Query request, CancellationToken cancellationToken)
        {
            string externalId = currentUser.Id;
            bool isAdmin = currentUser.IsAdmin;

            return await unitOfWork.Order.Entities
                .Where(o => o.Id == request.OrderId)
                .Where(o => isAdmin || unitOfWork.Customer.Entities.Any(c => c.Id == o.CustomerId && c.ExternalId == externalId))
                .Select(o => new Result
                {
                    OrderId = o.Id,
                    Number = o.Number,
                    Status = o.StatusId,
                    PlacedDate = o.PlacedDate,
                    Total = o.Total.Amount,
                    Currency = o.Total.Currency,
                    Lines = o.Lines.OrderBy(l => l.Id)
                        .Select(l => new Result.Line(l.ProductId, l.ProductName, l.Quantity, l.UnitPrice.Amount)).ToList()
                })
                .FirstOrDefaultAsync(cancellationToken)
                ?? throw OrderErrors.NotFound.NotFoundException(request.OrderId);
        }
    }
}
