using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Customers.Queries;

public static class GetMyCustomer
{
    public sealed record Query : IRequest<Result>;

    public sealed record Result(int CustomerId, string Email, string FullName);

    public sealed class Handler(IUnitOfWork unitOfWork, ICurrentUser currentUser) : IRequestHandler<Query, Result>
    {
        public async Task<Result> Handle(Query request, CancellationToken cancellationToken)
        {
            string externalId = currentUser.Id;
            return await unitOfWork.Customer.Entities
                .Where(c => c.ExternalId == externalId)
                .Select(c => new Result(c.Id, c.Email, c.FullName))
                .FirstOrDefaultAsync(cancellationToken)
                ?? throw CustomerErrors.NotRegistered.NotFoundException();
        }
    }
}
