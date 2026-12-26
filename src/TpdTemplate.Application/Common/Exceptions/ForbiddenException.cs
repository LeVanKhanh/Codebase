namespace TpdTemplate.Application.Common.Exceptions;

/// <summary>Authenticated, but not allowed.</summary>
public sealed class ForbiddenException(string message, string? code = null) : AppException(code, message);
