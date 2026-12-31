using TpdTemplate.Domain.Enums;
using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Domain.Settings;

/// <summary>
/// What somebody gets who has not chosen for themselves. There is exactly one, and it comes with the database: the change history
/// records what is modified, not what is added, so the first change is recorded too.
/// </summary>
public sealed class SiteSettings : AggregateRoot, ITrackingHistoryEntity
{
    /// <summary>Of the only one there is.</summary>
    public const int SingleId = 1;
    /// <summary>In place of a language: each browser decides.</summary>
    public const string LanguageByDevice = "device";
    public const int LanguageMaxLength = 8;

    private SiteSettings() { }     // EF Core

    /// <summary><see cref="LanguageByDevice"/>, or the short code of a language. Which ones the site offers, only the web client knows.</summary>
    public string Language { get; private set; } = LanguageByDevice;
    public Appearance Appearance { get; private set; } = Appearance.ByDevice;

    public static bool IsLanguage(string? language) =>
        language == LanguageByDevice || (language is { Length: 2 or 3 } && language.All(char.IsAsciiLetterLower));

    /// <summary>What is null stays as it is, so two administrators who change different settings do not undo each other.</summary>
    public void Change(string? language, Appearance? appearance)
    {
        string newLanguage = language ?? Language;
        Appearance newAppearance = appearance ?? Appearance;
        if (!IsLanguage(newLanguage) || !Enum.IsDefined(newAppearance))
            throw new DomainException("SITE_SETTINGS_INVALID", $"'{newLanguage}' and '{newAppearance}' are not settings of the site.");
        if (newLanguage == Language && newAppearance == Appearance) return;

        Language = newLanguage;
        Appearance = newAppearance;
        MarkChanged();
    }
}
