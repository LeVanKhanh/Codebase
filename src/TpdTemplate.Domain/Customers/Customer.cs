using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Domain.Customers;

public sealed class Customer : AggregateRoot
{
    public const int FullNameMaxLength = 128;

    private Customer() { }     // EF Core

    /// <summary>Identity of the signed-in user ("provider|subject"). Links a social account to a customer.</summary>
    public string ExternalId { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string FullName { get; private set; } = string.Empty;

    public static Customer Register(string externalId, string email, string fullName) => new()
    {
        ExternalId = externalId,
        Email = email.Trim(),
        FullName = fullName.Trim()
    };
}
