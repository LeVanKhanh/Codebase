using TpdTemplate.Domain.Enums;
using TpdTemplate.Domain.Settings;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Settings.Commands;

/// <summary>The signed-in user changes their own settings. Whose they are comes from the token, never from the body.</summary>
public static class MySettingsChange
{
    /// <summary>A setting that is null is not changed.</summary>
    public sealed record Command(string? Language, UserAppearance? Appearance, string? TimeZone) : IRequest;

    public sealed class Validator : AbstractValidator<Command>
    {
        public Validator()
        {
            RuleFor(c => c.Language)
                .Must(UserSettings.IsLanguage).WithMessage(UserSettingsErrors.LanguageInvalid.Message)
                .When(c => c.Language is not null);
            RuleFor(c => c.Appearance)
                .Must(appearance => Enum.IsDefined(appearance!.Value)).WithMessage(UserSettingsErrors.AppearanceInvalid.Message)
                .When(c => c.Appearance is not null);
            RuleFor(c => c.TimeZone)
                .Must(UserSettings.IsTimeZone).WithMessage(UserSettingsErrors.TimeZoneInvalid.Message)
                .When(c => c.TimeZone is not null);
            RuleFor(c => c)
                .Must(c => c is not { Language: null, Appearance: null, TimeZone: null }).WithMessage(UserSettingsErrors.NothingNamed.Message)
                .OverridePropertyName("Settings");
        }
    }

    public sealed class Handler(IUnitOfWork unitOfWork, ICurrentUser currentUser) : IRequestHandler<Command>
    {
        public async Task Handle(Command request, CancellationToken cancellationToken)
        {
            string externalId = currentUser.Id;
            UserSettings? settings = await unitOfWork.UserSettings.Entities.SingleOrDefaultAsync(s => s.ExternalId == externalId, cancellationToken);
            if (settings is null)
            {
                settings = UserSettings.Of(externalId);
                await unitOfWork.UserSettings.AddAsync(settings, cancellationToken);
            }

            settings.Change(request.Language, request.Appearance, request.TimeZone);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
