using System.Text;
using Microsoft.Extensions.Options;

namespace TpdTemplate.Infrastructure.Identity;

/// <summary>Section "Authentication". Providers are keyed by name, so an environment variable can target one of them.</summary>
public sealed class AuthenticationSettings
{
    public const string SectionName = "Authentication";

    public Dictionary<string, JwtProviderSettings> Providers { get; set; } = new(StringComparer.OrdinalIgnoreCase);

    /// <summary>Accounts that get the Admin role. Social providers know nothing of our roles. Only a verified e-mail counts.</summary>
    public HashSet<string> AdminEmails { get; set; } = new(StringComparer.OrdinalIgnoreCase);

    public IEnumerable<KeyValuePair<string, JwtProviderSettings>> EnabledProviders => Providers.Where(p => p.Value.Enabled);
}

/// <summary>
/// One token issuer. Set <see cref="Authority"/> for an OpenID Connect provider (Google, Entra ID, Auth0, ...), whose public
/// keys are downloaded and rotated automatically, or <see cref="SigningKey"/> for tokens signed with a shared key.
/// </summary>
public sealed class JwtProviderSettings
{
    public bool Enabled { get; set; }
    public string? Authority { get; set; }

    /// <summary>Accepted "iss" values.</summary>
    public string[] Issuers { get; set; } = [];

    /// <summary>Accepted "aud" values. For Google: the OAuth client id.</summary>
    public string[] Audiences { get; set; } = [];

    /// <summary>Shared HS256 key, at least 32 bytes. A secret: outside development it comes from a vault or an environment variable.</summary>
    public string? SigningKey { get; set; }

    /// <summary>Accept the "role" claims of the token. Only for an issuer you control.</summary>
    public bool TrustRoleClaims { get; set; }
}

/// <summary>A wrong authentication setup must stop the application at startup, not answer 401 at runtime.</summary>
internal sealed class AuthenticationSettingsValidator : IValidateOptions<AuthenticationSettings>
{
    public const int MinSigningKeyBytes = 32;

    public ValidateOptionsResult Validate(string? name, AuthenticationSettings options)
    {
        List<string> errors = [];
        List<KeyValuePair<string, JwtProviderSettings>> providers = options.EnabledProviders.ToList();
        if (providers.Count == 0) errors.Add("Authentication: enable at least one provider.");

        foreach ((string provider, JwtProviderSettings settings) in providers)
        {
            if (settings.Issuers.Length == 0) errors.Add($"Authentication:{provider}: Issuers is required.");
            if (!settings.Audiences.Any(a => !string.IsNullOrWhiteSpace(a))) errors.Add($"Authentication:{provider}: Audiences is required.");
            if (string.IsNullOrEmpty(settings.Authority) == string.IsNullOrEmpty(settings.SigningKey))
                errors.Add($"Authentication:{provider}: set either Authority or SigningKey.");
            if (!string.IsNullOrEmpty(settings.Authority) && !settings.Authority.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
                errors.Add($"Authentication:{provider}: Authority must use https.");
            if (!string.IsNullOrEmpty(settings.SigningKey) && Encoding.UTF8.GetByteCount(settings.SigningKey) < MinSigningKeyBytes)
                errors.Add($"Authentication:{provider}: SigningKey must be at least {MinSigningKeyBytes} bytes long.");
        }

        IEnumerable<string> duplicates = providers.SelectMany(p => p.Value.Issuers).GroupBy(i => i).Where(g => g.Count() > 1).Select(g => g.Key);
        errors.AddRange(duplicates.Select(i => $"Authentication: issuer '{i}' is declared by more than one provider."));
        return errors.Count == 0 ? ValidateOptionsResult.Success : ValidateOptionsResult.Fail(errors);
    }
}
