using TpdTemplate.Domain.Enums;

namespace TpdTemplate.Application.Features.Settings.Queries;

/// <summary>For everybody, visitors included: nothing about who changed them, or when.</summary>
public static class GetSiteSettings
{
    public sealed record Query : IRequest<Result>;

    /// <param name="Language">"device", or the short code of a language.</param>
    /// <param name="TimeZone">The IANA name of the time zone of the shop.</param>
    public sealed record Result(string Language, Appearance Appearance, string TimeZone);

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Query, Result>
    {
        public Task<Result> Handle(Query request, CancellationToken cancellationToken) =>
            unitOfWork.SiteSettings.Entities.Select(s => new Result(s.Language, s.Appearance, s.TimeZone)).SingleAsync(cancellationToken);
    }
}
