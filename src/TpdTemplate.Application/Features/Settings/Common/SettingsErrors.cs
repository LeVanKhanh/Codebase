namespace TpdTemplate.Application.Common.Errors;

public static partial class ErrorMessageTypes
{
    public static class SettingsErrors
    {
        public static readonly ErrorType LanguageInvalid = new("SETTINGS_LANGUAGE_INVALID", "Language must be 'device', or a language code of two or three lower-case letters.");
        public static readonly ErrorType AppearanceInvalid = new("SETTINGS_APPEARANCE_INVALID", "Appearance must be ByDevice, Light or Dark.");
    }
}
