using TpdTemplate.Domain.Enums;

namespace TpdTemplate.Application.Features.Settings.Queries;

/// <summary>The settings of the signed-in user, and of nobody else.</summary>
public static class GetMySettings
{
    public sealed record Query : IRequest<Result>;

    /// <summary>A setting that is null was never set. That is not the same as "default of the site".</summary>
    /// <param name="Language">"site", "device", or the short code of a language.</param>
    /// <param name="TimeZone">"device", or the IANA name of a time zone.</param>
    public sealed record Result(string? Language, UserAppearance? Appearance, string? TimeZone);

    public sealed class Handler(IUnitOfWork unitOfWork, ICurrentUser currentUser) : IRequestHandler<Query, Result>
    {
        public async Task<Result> Handle(Query request, CancellationToken cancellationToken)
        {
            string externalId = currentUser.Id;
            return await unitOfWork.UserSettings.Entities.Where(s => s.ExternalId == externalId)
                .Select(s => new Result(s.Language, s.Appearance, s.TimeZone))
                .SingleOrDefaultAsync(cancellationToken) ?? new Result(null, null, null);
        }
    }
}
