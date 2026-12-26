namespace TpdTemplate.Application.Features.Users.Queries;

/// <summary>What the product takes the signed-in user for, customer or not. It helps a client to show or hide actions; it protects nothing.</summary>
public static class GetCurrentUser
{
    public sealed record Query : IRequest<Result>;

    public sealed record Result(bool IsAdmin);

    public sealed class Handler(ICurrentUser currentUser) : IRequestHandler<Query, Result>
    {
        public Task<Result> Handle(Query request, CancellationToken cancellationToken) =>
            Task.FromResult(new Result(currentUser.IsAdmin));
    }
}
