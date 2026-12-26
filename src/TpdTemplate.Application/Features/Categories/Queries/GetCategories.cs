namespace TpdTemplate.Application.Features.Categories.Queries;

public static class GetCategories
{
    public sealed record Query : IRequest<IReadOnlyList<Result>>;

    public sealed record Result(int CategoryId, string Name, string? Description);

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Query, IReadOnlyList<Result>>
    {
        public async Task<IReadOnlyList<Result>> Handle(Query request, CancellationToken cancellationToken) =>
            await unitOfWork.Category.Entities
                .OrderBy(c => c.Name)
                .Select(c => new Result(c.Id, c.Name, c.Description))
                .ToListAsync(cancellationToken);
    }
}
