using Microsoft.IdentityModel.Tokens;

namespace TpdTemplate.Api.Tests;

/// <summary>What a caller gets for each kind of token, through the real HTTP pipeline.</summary>
public sealed class AuthenticationTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string Url = "/api/v1/products";

    public static TheoryData<string, string?> RefusedTokens => new()
    {
        { "no token", null },
        { "not a JWT", "abc" },
        { "three garbage segments", "a.b.c" },
        { "other key", TestTokens.Local(key: "another-signing-key-of-32-bytes-or-more") },
        { "unknown issuer", TestTokens.Local(issuer: "https://evil.example.com") },
        { "other audience", TestTokens.Local(audience: "another-api") },
        { "expired", TestTokens.Local(expires: DateTime.UtcNow.AddMinutes(-2)) },
        { "algorithm not allowed", TestTokens.Local(key: new string('k', 64), algorithm: SecurityAlgorithms.HmacSha512) },
        { "unsigned", TestTokens.Create(TestTokens.LocalIssuer, TestTokens.LocalAudience, "alice", null, null, []) }
    };

    [Theory, MemberData(nameof(RefusedTokens))]
    public async Task A_bad_token_is_answered_401(string reason, string? token)
    {
        HttpResponseMessage response = await factory.CreateClientWith(token).GetAsync(Url);

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized, reason);
        response.Headers.WwwAuthenticate.ToString().Should().Be("Bearer");
    }

    [Fact]
    public async Task A_valid_token_is_accepted() =>
        (await factory.CreateClientWith(TestTokens.Local()).GetAsync(Url)).StatusCode.Should().Be(HttpStatusCode.OK);

    [Theory]
    [InlineData(false, HttpStatusCode.Forbidden)]
    [InlineData(true, HttpStatusCode.Created)]
    public async Task Only_an_administrator_adds_a_category(bool isAdmin, HttpStatusCode expected) =>
        (await factory.CreateClientWith(TestTokens.Local(isAdmin: isAdmin))
            .PostAsJsonAsync("/api/v1/categories", new { name = "Category" })).StatusCode.Should().Be(expected);

    [Theory]
    [InlineData("POST", "/api/v1/products")]
    [InlineData("PUT", "/api/v1/products/1")]
    [InlineData("DELETE", "/api/v1/products/1")]
    [InlineData("POST", "/api/v1/products/1/prices")]
    [InlineData("GET", "/api/v1/orders/export?from=2026-01-01&to=2026-01-31")]
    public async Task Administration_is_closed_to_everybody_else(string method, string url)
    {
        using var request = new HttpRequestMessage(new HttpMethod(method), url);
        if (method is "POST" or "PUT") request.Content = JsonContent.Create(new { });
        (await factory.CreateClientWith(TestTokens.Local()).SendAsync(request)).StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Health_is_public_and_the_development_token_endpoint_is_absent()
    {
        HttpClient client = factory.CreateClientWith(null);
        (await client.GetAsync("/health")).StatusCode.Should().Be(HttpStatusCode.OK);
        (await factory.CreateClientWith(TestTokens.Local()).PostAsJsonAsync("/dev/token", new { }))
            .StatusCode.Should().Be(HttpStatusCode.NotFound);
    }
}
