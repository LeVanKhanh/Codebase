using TpdTemplate.Domain.Enums;
using TpdTemplate.Domain.Settings;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Settings.Commands;

public static class SiteSettingsChange
{
    /// <summary>A setting that is null is not changed.</summary>
    public sealed record Command(string? Language, Appearance? Appearance, string? TimeZone) : IRequest;

    public sealed class Validator : AbstractValidator<Command>
    {
        public Validator()
        {
            RuleFor(c => c.Language)
                .Must(SiteSettings.IsLanguage).WithMessage(SettingsErrors.LanguageInvalid.Message)
                .When(c => c.Language is not null);
            RuleFor(c => c.Appearance)
                .Must(appearance => Enum.IsDefined(appearance!.Value)).WithMessage(SettingsErrors.AppearanceInvalid.Message)
                .When(c => c.Appearance is not null);
            RuleFor(c => c.TimeZone)
                .Must(ShopTimeZone.IsKnown).WithMessage(SettingsErrors.TimeZoneInvalid.Message)
                .When(c => c.TimeZone is not null);
            RuleFor(c => c)
                .Must(c => c is not { Language: null, Appearance: null, TimeZone: null }).WithMessage(SettingsErrors.NothingNamed.Message)
                .OverridePropertyName("Settings");
        }
    }

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Command>
    {
        public async Task Handle(Command request, CancellationToken cancellationToken)
        {
            SiteSettings settings = await unitOfWork.SiteSettings.Entities.SingleAsync(cancellationToken);

            settings.Change(request.Language, request.Appearance, request.TimeZone);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
