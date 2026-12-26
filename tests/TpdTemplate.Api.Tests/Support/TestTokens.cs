using System.Security.Cryptography;
using System.Text;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace TpdTemplate.Api.Tests.Support;

internal static class TestTokens
{
    public const string LocalIssuer = "https://tests/local";
    public const string LocalAudience = "tests-api";
    public const string LocalKey = "tests-only-signing-key-of-32-bytes-or-more";
    public const string OidcIssuer = "https://oidc.example.com";
    public const string OidcAudience = "client-id";

    public static string Local(
        string subject = "alice", bool isAdmin = false, string key = LocalKey, string issuer = LocalIssuer, string audience = LocalAudience,
        DateTime? expires = null, string algorithm = SecurityAlgorithms.HmacSha256) =>
        Create(issuer, audience, subject, expires, new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)), algorithm),
            isAdmin ? new() { ["role"] = "Admin" } : []);

    public static string Oidc(RsaSecurityKey key, Dictionary<string, object> claims) =>
        Create(OidcIssuer, OidcAudience, "subject", null, new SigningCredentials(key, SecurityAlgorithms.RsaSha256), claims);

    public static RsaSecurityKey NewRsaKey(string id) => new(RSA.Create(2048)) { KeyId = id };

    public static string Create(
        string issuer, string audience, string subject, DateTime? expires, SigningCredentials? credentials, Dictionary<string, object> claims)
    {
        DateTime end = expires ?? DateTime.UtcNow.AddMinutes(5);
        return new JsonWebTokenHandler { SetDefaultTimesOnTokenCreation = false }.CreateToken(new SecurityTokenDescriptor
        {
            Issuer = issuer,
            Audience = audience,
            NotBefore = end.AddHours(-1),
            Expires = end,
            SigningCredentials = credentials,
            Claims = new Dictionary<string, object>(claims)
            {
                ["sub"] = subject,
                ["name"] = subject,
                ["email"] = claims.GetValueOrDefault("email") ?? $"{subject}@example.com",
                ["email_verified"] = claims.GetValueOrDefault("email_verified") ?? true
            }
        });
    }
}
