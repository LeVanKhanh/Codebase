using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace TpdTemplate.Infrastructure.Identity;

public interface IJwtTokenValidator
{
    /// <summary>Never throws for a bad token: returns why it was refused.</summary>
    Task<JwtValidationResult> ValidateAsync(string token, CancellationToken cancellationToken);
}

public sealed record JwtValidationResult(ClaimsPrincipal? Principal, string? Error)
{
    public static JwtValidationResult Fail(string error) => new(null, error);
}

/// <summary>
/// Our own JWT check. The issuer selects the provider; then signature, algorithm, issuer, audience and lifetime are all verified.
/// The cryptography is Microsoft.IdentityModel's: "manual" means we own the rules, not the algorithms.
/// </summary>
internal sealed class JwtTokenValidator : IJwtTokenValidator
{
    private static readonly JsonWebTokenHandler s_handler = new() { MapInboundClaims = false };
    private readonly AuthenticationSettings _settings;
    private readonly Dictionary<string, Provider> _providersByIssuer;

    public JwtTokenValidator(
        IOptions<AuthenticationSettings> settings, IHttpClientFactory httpClientFactory, TimeProvider clock, ILogger<JwtTokenValidator> logger)
    {
        _settings = settings.Value;
        _providersByIssuer = _settings.EnabledProviders
            .Select(p => new Provider(p.Key, p.Value, CreateOidcKeys(p.Value)))
            .SelectMany(p => p.Settings.Issuers.Select(issuer => (issuer, p)))
            .ToDictionary(x => x.issuer, x => x.p, StringComparer.Ordinal);

        OidcSigningKeys? CreateOidcKeys(JwtProviderSettings provider) =>
            string.IsNullOrEmpty(provider.Authority) ? null : new OidcSigningKeys(provider.Authority, httpClientFactory, clock, logger);
    }

    public async Task<JwtValidationResult> ValidateAsync(string token, CancellationToken cancellationToken)
    {
        if (!s_handler.CanReadToken(token)) return JwtValidationResult.Fail("The token is not a JWT.");

        // Reading the issuer before the signature is verified is safe: it only selects which keys must have signed it.
        string issuer;
        try
        {
            issuer = s_handler.ReadJsonWebToken(token).Issuer;
        }
        catch (Exception exception) when (exception is ArgumentException or SecurityTokenException)
        {
            return JwtValidationResult.Fail("The token is malformed.");
        }
        if (!_providersByIssuer.TryGetValue(issuer, out Provider? provider)) return JwtValidationResult.Fail("The issuer is unknown.");

        ICollection<SecurityKey> keys = provider.OidcKeys is { } oidcKeys
            ? await oidcKeys.GetAsync(cancellationToken)
            : [new SymmetricSecurityKey(Encoding.UTF8.GetBytes(provider.Settings.SigningKey!))];

        TokenValidationResult result = await ValidateAsync(token, provider, keys);
        if (!result.IsValid && result.Exception is SecurityTokenSignatureKeyNotFoundException && provider.OidcKeys is not null)
        {
            // The provider may have rotated its keys: fetch them and try once more.
            ICollection<SecurityKey> refreshed = await provider.OidcKeys.RefreshAsync(keys, cancellationToken);
            if (!ReferenceEquals(refreshed, keys)) result = await ValidateAsync(token, provider, refreshed);
        }
        return result.IsValid
            ? new JwtValidationResult(CreatePrincipal(provider, result.ClaimsIdentity), null)
            : JwtValidationResult.Fail(Describe(result.Exception));
    }

    private static Task<TokenValidationResult> ValidateAsync(string token, Provider provider, ICollection<SecurityKey> keys) =>
        s_handler.ValidateTokenAsync(token, new TokenValidationParameters
        {
            ValidIssuers = provider.Settings.Issuers,
            ValidAudiences = provider.Settings.Audiences,
            IssuerSigningKeys = keys,
            // Pinned per provider: prevents "none" and passing a public key off as an HMAC secret.
            ValidAlgorithms = provider.OidcKeys is null
                ? [SecurityAlgorithms.HmacSha256]
                : [SecurityAlgorithms.RsaSha256, SecurityAlgorithms.EcdsaSha256],
            ValidateIssuerSigningKey = true,
            RequireSignedTokens = true,
            RequireExpirationTime = true,
            ClockSkew = TimeSpan.FromMinutes(1)
        });

    /// <summary>Copies only the claims the application uses, under one vocabulary whatever the provider.</summary>
    private ClaimsPrincipal CreatePrincipal(Provider provider, ClaimsIdentity token)
    {
        // The subject is only unique within a provider.
        var identity = new ClaimsIdentity(provider.Name, ClaimTypes.Name, ClaimTypes.Role);
        identity.AddClaim(new Claim(ClaimTypes.NameIdentifier, $"{provider.Name}|{token.FindFirst(JwtRegisteredClaimNames.Sub)?.Value}"));

        if (token.FindFirst(JwtRegisteredClaimNames.Name)?.Value is { } name) identity.AddClaim(new Claim(ClaimTypes.Name, name));

        // An unverified address is whatever its owner typed: it must not reach the application.
        string? email = token.FindFirst(JwtRegisteredClaimNames.Email)?.Value;
        bool isVerified = bool.TryParse(token.FindFirst("email_verified")?.Value, out bool verified) && verified;
        if (email is not null && isVerified)
        {
            identity.AddClaim(new Claim(ClaimTypes.Email, email));
            if (_settings.AdminEmails.Contains(email)) identity.AddClaim(new Claim(ClaimTypes.Role, Roles.Admin));
        }

        if (provider.Settings.TrustRoleClaims)
            identity.AddClaims(token.FindAll("role").Select(r => new Claim(ClaimTypes.Role, r.Value)));

        return new ClaimsPrincipal(identity);
    }

    private static string Describe(Exception? exception) => exception switch
    {
        SecurityTokenExpiredException => "The token has expired.",
        SecurityTokenInvalidAudienceException => "The audience is not accepted.",
        SecurityTokenNotYetValidException => "The token is not valid yet.",
        _ => "The token is invalid."
    };

    private sealed record Provider(string Name, JwtProviderSettings Settings, OidcSigningKeys? OidcKeys);
}
