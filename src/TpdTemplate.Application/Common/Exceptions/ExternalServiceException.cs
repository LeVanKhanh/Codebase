namespace TpdTemplate.Application.Common.Exceptions;

/// <summary>A system we depend on failed.</summary>
public sealed class ExternalServiceException(string service, string message, Exception? innerException = null)
    : AppException("EXTERNAL_SERVICE_FAILED", $"{service}: {message}", innerException);
