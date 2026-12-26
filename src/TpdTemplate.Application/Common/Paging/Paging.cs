namespace TpdTemplate.Application.Common.Paging;

/// <summary>Base of every paged query. Out-of-range values are clamped, so no caller can ask for an unbounded page.</summary>
public abstract class QueryParameter
{
    private const int MaxLimit = 50;

    public int Page { get; set => field = Math.Max(1, value); } = 1;
    public int Limit { get; set => field = Math.Clamp(value, 1, MaxLimit); } = 10;
    public string? OrderBy { get; set; }
    public bool Descending { get; set; }
}

/// <summary>The wire contract of every paged list.</summary>
public sealed record PagedResponse<TItem>(int CurrentPage, int TotalItems, int TotalPages, IReadOnlyList<TItem> Items);

public static class PagingExtensions
{
    /// <summary>The source must be ordered on a unique key last, or pages may overlap.</summary>
    public static async Task<PagedResponse<TItem>> ToPagedResponseAsync<TItem>(
        this IQueryable<TItem> source, QueryParameter parameter, CancellationToken cancellationToken)
    {
        int total = await source.CountAsync(cancellationToken);
        int totalPages = (int)Math.Ceiling(total / (double)parameter.Limit);
        // A page past the end is empty. Checking first also keeps the offset below from overflowing.
        List<TItem> items = parameter.Page > totalPages
            ? []
            : await source.Skip((parameter.Page - 1) * parameter.Limit).Take(parameter.Limit).ToListAsync(cancellationToken);
        return new PagedResponse<TItem>(parameter.Page, total, totalPages, items);
    }
}
