using TpdTemplate.Application.Features.Settings.Common;
using TpdTemplate.Domain.Primitives;
using TpdTemplate.Domain.Products;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Products.Queries;

public static class GetProductsPaged
{
    /// <summary>Long enough for what somebody types. SQL Server fails on a pattern of about 4000 characters.</summary>
    public const int SearchMaxLength = 100;

    public sealed class Query : QueryParameter, IRequest<PagedResponse<Result>>
    {
        public string? Search { get; set; }
        public int? CategoryId { get; set; }
    }

    public sealed class Result
    {
        public required int ProductId { get; init; }
        public required string Sku { get; init; }
        public required string Name { get; init; }
        public required string? Description { get; init; }
        public required string? Picture { get; init; }

        /// <summary>In stock, and with a price in force today.</summary>
        public required bool CanBeOrdered { get; init; }

        /// <summary>Only an administrator gets it: everybody may read the catalogue, signed in or not.</summary>
        public required int? StockQuantity { get; init; }

        /// <summary>The price in force today.</summary>
        public required decimal Price { get; init; }
        public required string? Currency { get; init; }
    }

    /// <summary>Sortable columns are a closed list: a caller never reaches an arbitrary property.</summary>
    private static readonly HashSet<string> s_sortable = new(StringComparer.OrdinalIgnoreCase)
    {
        nameof(Result.Name), nameof(Result.Sku), nameof(Result.StockQuantity)
    };

    public sealed class Validator : AbstractValidator<Query>
    {
        public Validator()
        {
            RuleFor(q => q.OrderBy)
                .Must(orderBy => string.IsNullOrEmpty(orderBy) || s_sortable.Contains(orderBy))
                .WithMessage(q => CommonErrors.NotSortable.Format(q.OrderBy!));

            RuleFor(q => q.Search)
                .MaximumLength(SearchMaxLength)
                .WithMessage(CommonErrors.MaxLength.Format(nameof(Query.Search), SearchMaxLength));
        }
    }

    public sealed class Handler(IUnitOfWork unitOfWork, IDateTimeProvider clock, ICurrentUser currentUser) : IRequestHandler<Query, PagedResponse<Result>>
    {
        public async Task<PagedResponse<Result>> Handle(Query request, CancellationToken cancellationToken)
        {
            DateOnly today = (await unitOfWork.GetShopTimeZoneAsync(cancellationToken)).DayOf(clock.UtcNow);
            bool showStock = currentUser.IsAdmin;
            IQueryable<Product> products = unitOfWork.Product.Entities;

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                string search = SearchableText.Normalize(request.Search.Trim());
                products = products.Where(p => p.SearchText.Contains(search));
            }
            if (request.CategoryId is int categoryId) products = products.Where(p => p.CategoryId == categoryId);

            return await Sort(products, request)
                .Select(p => new Result
                {
                    ProductId = p.Id,
                    Sku = p.Sku,
                    Name = p.Name,
                    Description = p.Description,
                    Picture = p.Picture,
                    CanBeOrdered = p.StockQuantity > 0 && p.Prices.Any(v => v.EffectiveFrom <= today),
                    StockQuantity = showStock ? p.StockQuantity : null,
                    Price = p.Prices.Where(v => v.EffectiveFrom <= today).OrderByDescending(v => v.EffectiveFrom)
                        .Select(v => v.Price.Amount).FirstOrDefault(),
                    Currency = p.Prices.Where(v => v.EffectiveFrom <= today).OrderByDescending(v => v.EffectiveFrom)
                        .Select(v => v.Price.Currency).FirstOrDefault()
                })
                .ToPagedResponseAsync(request, cancellationToken);
        }

        private static IQueryable<Product> Sort(IQueryable<Product> products, Query request)
        {
            IOrderedQueryable<Product> ordered = (request.OrderBy?.ToUpperInvariant(), request.Descending) switch
            {
                ("SKU", false) => products.OrderBy(p => p.Sku),
                ("SKU", true) => products.OrderByDescending(p => p.Sku),
                ("STOCKQUANTITY", false) => products.OrderBy(p => p.StockQuantity),
                ("STOCKQUANTITY", true) => products.OrderByDescending(p => p.StockQuantity),
                (_, true) => products.OrderByDescending(p => p.Name),
                _ => products.OrderBy(p => p.Name)
            };
            return ordered.ThenBy(p => p.Id);
        }
    }
}
