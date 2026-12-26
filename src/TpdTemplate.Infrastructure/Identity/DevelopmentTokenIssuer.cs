using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace TpdTemplate.Infrastructure.Identity;

/// <summary>Issues tokens of the "Local" provider, so the API can be tried without an identity provider. Development only.</summary>
public sealed class DevelopmentTokenIssuer(IOptions<AuthenticationSettings> settings)
{
    public const string ProviderName = "Local";

    public string Issue(string subject, string email, string name, bool isAdmin)
    {
        JwtProviderSettings provider = settings.Value.Providers[ProviderName];
        List<Claim> claims =
        [
            new(JwtRegisteredClaimNames.Sub, subject),
            new(JwtRegisteredClaimNames.Email, email),
            new("email_verified", "true", ClaimValueTypes.Boolean),
            new(JwtRegisteredClaimNames.Name, name)
        ];
        if (isAdmin) claims.Add(new Claim("role", Roles.Admin));

        return new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = provider.Issuers[0],
            Audience = provider.Audiences[0],
            Subject = new ClaimsIdentity(claims),
            Expires = DateTime.UtcNow.AddHours(8),
            SigningCredentials = new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(provider.SigningKey!)), SecurityAlgorithms.HmacSha256)
        });
    }
}
