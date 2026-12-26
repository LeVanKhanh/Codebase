namespace TpdTemplate.Domain.Primitives;

/// <summary>An invariant refused the operation. Surfaces as HTTP 422.</summary>
public sealed class DomainException(string code, string message) : Exception(message)
{
    public string Code { get; } = code;
}
