namespace TpdTemplate.Application.Features.Orders.Queries;

public static class GetMyOrdersPaged
{
    /// <summary>Always newest first; <see cref="QueryParameter.OrderBy"/> is not used.</summary>
    public sealed class Query : QueryParameter, IRequest<PagedResponse<Result>>
    {
        public OrderStatus? Status { get; set; }
    }

    public sealed class Result
    {
        public required int OrderId { get; init; }
        public required string? Number { get; init; }
        public required OrderStatus Status { get; init; }
        public required DateTime PlacedDate { get; init; }
        public required decimal Total { get; init; }
        public required string Currency { get; init; }
    }

    public sealed class Handler(IUnitOfWork unitOfWork, ICurrentUser currentUser) : IRequestHandler<Query, PagedResponse<Result>>
    {
        public async Task<PagedResponse<Result>> Handle(Query request, CancellationToken cancellationToken)
        {
            string externalId = currentUser.Id;
            return await unitOfWork.Order.Entities
                .Where(o => unitOfWork.Customer.Entities.Any(c => c.Id == o.CustomerId && c.ExternalId == externalId))
                .Where(o => request.Status == null || o.StatusId == request.Status)
                .OrderByDescending(o => o.Id)
                .Select(o => new Result
                {
                    OrderId = o.Id,
                    Number = o.Number,
                    Status = o.StatusId,
                    PlacedDate = o.PlacedDate,
                    Total = o.Total.Amount,
                    Currency = o.Total.Currency
                })
                .ToPagedResponseAsync(request, cancellationToken);
        }
    }
}
