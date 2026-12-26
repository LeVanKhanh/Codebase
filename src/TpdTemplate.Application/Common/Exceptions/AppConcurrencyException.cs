namespace TpdTemplate.Application.Common.Exceptions;

/// <summary>Someone else changed the data first. The caller should reload and retry.</summary>
public sealed class AppConcurrencyException(Exception? innerException = null)
    : AppException("CONCURRENCY_CONFLICT", "The data was changed by someone else. Reload it and try again.", innerException);
