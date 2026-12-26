namespace TpdTemplate.Application.Common.Exceptions;

/// <summary>Does not exist, or the caller may not know that it exists.</summary>
public sealed class NotFoundException(string message, string? code = null) : AppException(code, message);
