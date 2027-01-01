namespace TpdTemplate.Application.Common.Errors;

public static partial class ErrorMessageTypes
{
    public static class SettingsErrors
    {
        public static readonly ErrorType LanguageInvalid = new("SETTINGS_LANGUAGE_INVALID", "Language must be 'device', or a language code of two or three lower-case letters.");
        public static readonly ErrorType AppearanceInvalid = new("SETTINGS_APPEARANCE_INVALID", "Appearance must be ByDevice, Light or Dark.");
        public static readonly ErrorType TimeZoneInvalid = new("SETTINGS_TIME_ZONE_INVALID", "TimeZone must be the name of a time zone, such as 'Asia/Ho_Chi_Minh'.");
        public static readonly ErrorType NothingNamed = new("SETTINGS_NOTHING_NAMED", "Name at least one setting to change.");
    }

    public static class UserSettingsErrors
    {
        public static readonly ErrorType LanguageInvalid = new("USER_SETTINGS_LANGUAGE_INVALID", "Language must be 'site', 'device', or a language code of two or three lower-case letters.");
        public static readonly ErrorType AppearanceInvalid = new("USER_SETTINGS_APPEARANCE_INVALID", "Appearance must be BySite, ByDevice, Light or Dark.");
        public static readonly ErrorType TimeZoneInvalid = new("USER_SETTINGS_TIME_ZONE_INVALID", "TimeZone must be 'device', or the name of a time zone such as 'Asia/Ho_Chi_Minh'.");
        public static readonly ErrorType NothingNamed = new("USER_SETTINGS_NOTHING_NAMED", "Name at least one setting to change.");
    }
}
