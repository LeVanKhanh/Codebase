namespace TpdTemplate.Application.Common.Exceptions;

/// <summary>Base of every expected failure. The API middleware maps each subclass to one HTTP status.</summary>
public abstract class CustomException(string? code, string title, string message, Exception? innerException = null)
    : Exception(message, innerException)
{
    public string? Code { get; } = code;
    public string Title { get; } = title;
}

/// <summary>400: the request is not well-formed.</summary>
public sealed class BadRequestException(string message, string? code = null) : CustomException(code, "Bad Request", message);

/// <summary>403: authenticated, but not allowed.</summary>
public sealed class ForbiddenException(string message, string? code = null) : CustomException(code, "Not Authorized", message);

/// <summary>404: does not exist, or the caller may not know that it exists.</summary>
public sealed class NotFoundException(string message, string? code = null) : CustomException(code, "Not Found", message);

/// <summary>409: someone else changed the data first. The caller should reload and retry.</summary>
public sealed class AppConcurrencyException(Exception? innerException = null)
    : CustomException("CONCURRENCY_CONFLICT", "Conflict", "The data was changed by someone else. Reload it and try again.", innerException);

/// <summary>502: a system we depend on failed.</summary>
public sealed class ExternalServiceException(string service, string message, Exception? innerException = null)
    : CustomException("EXTERNAL_SERVICE_FAILED", "Bad Gateway", $"{service}: {message}", innerException);

/// <summary>422: understood, and the answer is no.</summary>
public sealed class ValidatorException(
    IReadOnlyDictionary<string, string[]> errors,
    string? code = null,
    ValidationDiagnostic? diagnostic = null)
    : CustomException(code, "Validation Failure", "One or more validation errors occurred.")
{
    public IReadOnlyDictionary<string, string[]> Errors { get; } = errors;
    public ValidationDiagnostic? Diagnostic { get; } = diagnostic;
}
