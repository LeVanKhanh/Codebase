using TpdTemplate.Domain.Enums;
using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Domain.Settings;

/// <summary>
/// What a user chose for themselves, at most one per identity. They need not be a customer. A setting that is null was never set,
/// which is not the same as "default of the site": the browser then keeps what it remembers.
/// </summary>
public sealed class UserSettings : AggregateRoot
{
    /// <summary>In place of a language: the default of the site.</summary>
    public const string LanguageBySite = "site";
    /// <summary>In place of a time zone: each device decides.</summary>
    public const string TimeZoneByDevice = "device";
    public const int TimeZoneMaxLength = 64;

    private UserSettings() { }     // EF Core

    /// <summary>Identity of the signed-in user ("provider|subject").</summary>
    public string ExternalId { get; private set; } = string.Empty;
    /// <summary><see cref="LanguageBySite"/>, <see cref="SiteSettings.LanguageByDevice"/>, or the short code of a language.</summary>
    public string? Language { get; private set; }
    public UserAppearance? Appearance { get; private set; }
    /// <summary><see cref="TimeZoneByDevice"/>, or an IANA name. Which ones exist, only the browser of the user knows.</summary>
    public string? TimeZone { get; private set; }

    public static UserSettings Of(string externalId) => new() { ExternalId = externalId };

    public static bool IsLanguage(string? language) => language == LanguageBySite || SiteSettings.IsLanguage(language);

    public static bool IsTimeZone(string? timeZone) =>
        timeZone is { Length: > 0 and <= TimeZoneMaxLength } && timeZone.All(c => char.IsAsciiLetterOrDigit(c) || c is '/' or '_' or '+' or '-');

    /// <summary>What is null stays as it is, so two devices that change different settings do not undo each other.</summary>
    public void Change(string? language, UserAppearance? appearance, string? timeZone)
    {
        if ((language is not null && !IsLanguage(language))
            || (appearance is { } look && !Enum.IsDefined(look))
            || (timeZone is not null && !IsTimeZone(timeZone)))
            throw new DomainException("USER_SETTINGS_INVALID", $"'{language}', '{appearance}' and '{timeZone}' are not settings of a user.");

        Language = language ?? Language;
        Appearance = appearance ?? Appearance;
        TimeZone = timeZone ?? TimeZone;
        MarkChanged();
    }
}
