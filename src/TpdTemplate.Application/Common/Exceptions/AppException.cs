namespace TpdTemplate.Application.Common.Exceptions;

/// <summary>
/// Base of every expected failure: a stable code and the reason. It says what happened, never which HTTP status that is:
/// the API decides (ExpectedExceptionHandler).
/// </summary>
public abstract class AppException(string? code, string message, Exception? innerException = null) : Exception(message, innerException)
{
    public string? Code { get; } = code;
}
