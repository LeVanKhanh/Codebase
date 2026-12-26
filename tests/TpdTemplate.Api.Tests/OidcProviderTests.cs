using System.Security.Claims;
using System.Text.Json;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using TpdTemplate.Infrastructure.Identity;

namespace TpdTemplate.Api.Tests;

/// <summary>An OpenID Connect provider (as Google is), with its discovery document and keys served by a stub.</summary>
public sealed class OidcProviderTests
{
    private readonly RsaSecurityKey _key = TestTokens.NewRsaKey("key-1");
    private readonly ProviderStub _provider = new();
    private readonly ManualClock _clock = new();

    public OidcProviderTests() => _provider.Keys.Add(_key);

    [Fact]
    public async Task A_verified_admin_email_gets_the_admin_role_and_token_roles_are_ignored()
    {
        ClaimsPrincipal boss = await Accept(new() { ["email"] = "boss@example.com" });
        boss.FindFirstValue(ClaimTypes.NameIdentifier).Should().Be("Google|subject");
        boss.IsInRole("Admin").Should().BeTrue();

        ClaimsPrincipal liar = await Accept(new() { ["email"] = "liar@example.com", ["role"] = "Admin" });
        liar.IsInRole("Admin").Should().BeFalse();
    }

    [Fact]
    public async Task An_unverified_email_is_not_trusted()
    {
        ClaimsPrincipal user = await Accept(new() { ["email"] = "boss@example.com", ["email_verified"] = false });
        user.IsInRole("Admin").Should().BeFalse();
        user.FindFirstValue(ClaimTypes.Email).Should().BeNull();
    }

    [Fact]
    public async Task A_token_signed_by_another_key_is_refused()
    {
        JwtValidationResult result = await CreateValidator().ValidateAsync(TestTokens.Oidc(TestTokens.NewRsaKey("key-1"), []), default);
        result.Principal.Should().BeNull();
    }

    [Fact]
    public async Task The_public_key_cannot_be_used_as_a_shared_secret()
    {
        byte[] publicKey = _key.Rsa.ExportSubjectPublicKeyInfo();
        string token = TestTokens.Create(TestTokens.OidcIssuer, TestTokens.OidcAudience, "subject", null,
            new SigningCredentials(new SymmetricSecurityKey(publicKey), SecurityAlgorithms.HmacSha256), []);
        (await CreateValidator().ValidateAsync(token, default)).Principal.Should().BeNull();
    }

    [Fact]
    public async Task A_rotated_key_is_picked_up_without_a_restart()
    {
        JwtTokenValidator validator = CreateValidator();
        (await validator.ValidateAsync(TestTokens.Oidc(_key, []), default)).Principal.Should().NotBeNull();

        RsaSecurityKey rotated = TestTokens.NewRsaKey("key-2");
        _provider.Keys.Add(rotated);

        (await validator.ValidateAsync(TestTokens.Oidc(rotated, []), default)).Error.Should().BeNull();
    }

    [Fact]
    public async Task Tokens_with_unknown_keys_cannot_flood_the_provider()
    {
        JwtTokenValidator validator = CreateValidator();
        for (int i = 0; i < 5; i++)
            (await validator.ValidateAsync(TestTokens.Oidc(TestTokens.NewRsaKey($"unknown-{i}"), []), default)).Principal.Should().BeNull();

        // One load and one refresh, two documents each.
        _provider.Requests.Should().Be(4);
    }

    [Fact]
    public async Task Known_keys_stay_in_use_while_the_provider_is_down()
    {
        JwtTokenValidator validator = CreateValidator();
        (await validator.ValidateAsync(TestTokens.Oidc(_key, []), default)).Principal.Should().NotBeNull();

        _clock.Now += TimeSpan.FromHours(13);
        _provider.IsDown = true;

        (await validator.ValidateAsync(TestTokens.Oidc(_key, []), default)).Error.Should().BeNull();
        (await validator.ValidateAsync(TestTokens.Oidc(TestTokens.NewRsaKey("unknown"), []), default)).Principal.Should().BeNull();
    }

    private async Task<ClaimsPrincipal> Accept(Dictionary<string, object> claims)
    {
        JwtValidationResult result = await CreateValidator().ValidateAsync(TestTokens.Oidc(_key, claims), default);
        result.Error.Should().BeNull();
        return result.Principal!;
    }

    private JwtTokenValidator CreateValidator() => new(
        Options.Create(new AuthenticationSettings
        {
            AdminEmails = { "boss@example.com" },
            Providers =
            {
                ["Google"] = new JwtProviderSettings
                {
                    Enabled = true,
                    Authority = TestTokens.OidcIssuer,
                    Issuers = [TestTokens.OidcIssuer],
                    Audiences = [TestTokens.OidcAudience]
                }
            }
        }),
        _provider, _clock, NullLogger<JwtTokenValidator>.Instance);

    private sealed class ManualClock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UtcNow;
        public override DateTimeOffset GetUtcNow() => Now;
    }

    private sealed class ProviderStub : HttpMessageHandler, IHttpClientFactory
    {
        public List<RsaSecurityKey> Keys { get; } = [];

        public bool IsDown { get; set; }
        public int Requests { get; private set; }

        public HttpClient CreateClient(string name) => new(this, disposeHandler: false);

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests++;
            if (IsDown) throw new HttpRequestException("down");
            object body = request.RequestUri!.AbsolutePath == "/.well-known/openid-configuration"
                ? new { issuer = TestTokens.OidcIssuer, jwks_uri = $"{TestTokens.OidcIssuer}/keys" }
                : new
                {
                    keys = Keys.Select(k =>
                    {
                        JsonWebKey jwk = JsonWebKeyConverter.ConvertFromRSASecurityKey(k);
                        return new { kty = "RSA", use = "sig", kid = k.KeyId, n = jwk.N, e = jwk.E };
                    })
                };
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(JsonSerializer.Serialize(body)) });
        }
    }
}
