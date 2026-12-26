namespace TpdTemplate.Application.Abstractions.Identity;

/// <summary>Who is asking.</summary>
public interface ICurrentUser
{
    /// <summary>"provider|subject", unique across identity providers. "system" outside a request.</summary>
    string Id { get; }
    string? Email { get; }
    string? Name { get; }
    bool IsAuthenticated { get; }
    bool IsAdmin { get; }
}

public static class Roles
{
    public const string Admin = "Admin";
}
