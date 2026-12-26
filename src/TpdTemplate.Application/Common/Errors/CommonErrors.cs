namespace TpdTemplate.Application.Common.Errors;

/// <summary>Error catalog. Each feature adds its own nested class in Features/&lt;Feature&gt;/Common/&lt;Feature&gt;Errors.cs.</summary>
public static partial class ErrorMessageTypes
{
    public static class CommonErrors
    {
        public static readonly ErrorType Required = new("REQUIRED", "{0} must be provided.");
        public static readonly ErrorType MaxLength = new("MAX_LENGTH", "{0} must be at most {1} characters long.");
        public static readonly ErrorType GreaterThan = new("GREATER_THAN", "{0} must be greater than {1}.");
        public static readonly ErrorType NotNegative = new("NOT_NEGATIVE", "{0} cannot be negative.");
        public static readonly ErrorType CurrencyInvalid = new("CURRENCY_INVALID", "{0} must be a three-letter ISO 4217 code.");
        public static readonly ErrorType NotSortable = new("NOT_SORTABLE", "Cannot sort by '{0}'.");
    }
}
