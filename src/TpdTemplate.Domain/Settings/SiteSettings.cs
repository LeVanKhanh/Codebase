using TpdTemplate.Domain.Enums;
using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Domain.Settings;

/// <summary>
/// What somebody gets who has not chosen for themselves, and the time zone of the shop. There is exactly one, and it comes with the
/// database: the change history records what is modified, not what is added, so the first change is recorded too.
/// </summary>
public sealed class SiteSettings : AggregateRoot, ITrackingHistoryEntity
{
    /// <summary>Of the only one there is.</summary>
    public const int SingleId = 1;
    /// <summary>In place of a language: each browser decides.</summary>
    public const string LanguageByDevice = "device";
    public const int LanguageMaxLength = 8;
    /// <summary>That of the sample shop, until an administrator changes it.</summary>
    public const string InitialTimeZone = "Asia/Ho_Chi_Minh";

    private SiteSettings() { }     // EF Core

    /// <summary><see cref="LanguageByDevice"/>, or the short code of a language. Which ones the site offers, only the web client knows.</summary>
    public string Language { get; private set; } = LanguageByDevice;
    public Appearance Appearance { get; private set; } = Appearance.ByDevice;
    /// <summary>The IANA name. It decides when a day of the shop starts: see <see cref="ShopTimeZone"/>.</summary>
    public string TimeZone { get; private set; } = InitialTimeZone;

    public static bool IsLanguage(string? language) =>
        language == LanguageByDevice || (language is { Length: 2 or 3 } && language.All(char.IsAsciiLetterLower));

    /// <summary>What is null stays as it is, so two administrators who change different settings do not undo each other.</summary>
    public void Change(string? language, Appearance? appearance, string? timeZone)
    {
        string newLanguage = language ?? Language;
        Appearance newAppearance = appearance ?? Appearance;
        string newTimeZone = timeZone ?? TimeZone;
        // The present time zone is not checked again: another computer may not know it, and that must not stop the other settings.
        if (!IsLanguage(newLanguage) || !Enum.IsDefined(newAppearance) || (newTimeZone != TimeZone && !ShopTimeZone.IsKnown(newTimeZone)))
            throw new DomainException("SITE_SETTINGS_INVALID", $"'{newLanguage}', '{newAppearance}' and '{newTimeZone}' are not settings of the site.");
        if (newLanguage == Language && newAppearance == Appearance && newTimeZone == TimeZone) return;

        Language = newLanguage;
        Appearance = newAppearance;
        TimeZone = newTimeZone;
        MarkChanged();
    }
}
