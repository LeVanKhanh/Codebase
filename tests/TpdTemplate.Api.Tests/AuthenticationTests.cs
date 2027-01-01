using System.Text.Json;
using Microsoft.IdentityModel.Tokens;

namespace TpdTemplate.Api.Tests;

/// <summary>What a caller gets for each kind of token, through the real HTTP pipeline.</summary>
public sealed class AuthenticationTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string Url = "/api/v1/orders";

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

    /// <summary>MAINT:BR1. Everybody may look at the shop; only what is for a signed-in user asks for a token.</summary>
    [Theory]
    [InlineData("/api/v1/products", HttpStatusCode.OK)]
    [InlineData("/api/v1/categories", HttpStatusCode.OK)]
    [InlineData("/api/v1/products/1", HttpStatusCode.Unauthorized)]
    public async Task A_visitor_reads_the_catalogue_but_not_a_product_detail(string url, HttpStatusCode expected) =>
        (await factory.CreateClientWith(null).GetAsync(url)).StatusCode.Should().Be(expected);

    /// <summary>MAINT:BR14. The stock follows the token, although the address is open to everybody.</summary>
    [Fact]
    public async Task The_catalogue_gives_the_stock_to_an_administrator_only()
    {
        HttpClient admin = factory.CreateClientWith(TestTokens.Local("root", isAdmin: true));
        JsonElement category = await (await admin.PostAsJsonAsync("/api/v1/categories", new { name = "Drinks" })).Content.ReadFromJsonAsync<JsonElement>();
        (await admin.PostAsJsonAsync("/api/v1/products", new
        {
            sku = "TEA", name = "Trà đào", categoryId = category.GetProperty("categoryId").GetInt32(), stockQuantity = 7, price = 40000, currency = "VND",
            description = "Trà đen, đào", picture = "tra-dao.webp"
        })).StatusCode.Should().Be(HttpStatusCode.Created);

        (await Stock(admin)).GetInt32().Should().Be(7);
        (await Stock(factory.CreateClientWith(TestTokens.Local()))).ValueKind.Should().Be(JsonValueKind.Null);
        (await Stock(factory.CreateClientWith(null))).ValueKind.Should().Be(JsonValueKind.Null);

        static async Task<JsonElement> Stock(HttpClient client)
        {
            JsonElement product = (await client.GetFromJsonAsync<JsonElement>("/api/v1/products?search=tra dao")).GetProperty("items").EnumerateArray().Single();
            product.GetProperty("canBeOrdered").GetBoolean().Should().BeTrue();
            product.GetProperty("picture").GetString().Should().Be("tra-dao.webp");
            return product.GetProperty("stockQuantity");
        }
    }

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
    [InlineData("POST", "/api/v1/products/1/stock-adjustments")]
    [InlineData("PATCH", "/api/v1/site-settings")]
    [InlineData("GET", "/api/v1/orders/export?from=2026-01-01&to=2026-01-31")]
    public async Task Administration_is_closed_to_everybody_else(string method, string url)
    {
        using var request = new HttpRequestMessage(new HttpMethod(method), url);
        if (method is "POST" or "PUT" or "PATCH") request.Content = JsonContent.Create(new { });
        (await factory.CreateClientWith(TestTokens.Local()).SendAsync(request)).StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    /// <summary>SETTINGS:BR1. The administrator puts back what was there, because the tests of this class share one database.</summary>
    [Fact]
    public async Task Only_an_administrator_changes_the_site_settings()
    {
        (await Change(null)).Should().Be(HttpStatusCode.Unauthorized);
        (await Change(TestTokens.Local())).Should().Be(HttpStatusCode.Forbidden);
        (await Change(TestTokens.Local("root", isAdmin: true))).Should().Be(HttpStatusCode.NoContent);

        async Task<HttpStatusCode> Change(string? token) =>
            (await factory.CreateClientWith(token).PatchAsJsonAsync("/api/v1/site-settings", new { appearance = "ByDevice" })).StatusCode;
    }

    /// <summary>DEFAULTS:BR5, SETTINGS:BR2. Not who changed them, nor when.</summary>
    [Fact]
    public async Task A_visitor_reads_the_site_settings_and_nothing_else()
    {
        JsonElement settings = await factory.CreateClientWith(null).GetFromJsonAsync<JsonElement>("/api/v1/site-settings");

        settings.EnumerateObject().Select(p => (p.Name, p.Value.GetString()))
            .Should().BeEquivalentTo([("language", "device"), ("appearance", "ByDevice"), ("timeZone", "Asia/Ho_Chi_Minh")]);
    }

    /// <summary>MYSET:BR1. A visitor has none, and everybody else has their own, whatever the request says.</summary>
    [Fact]
    public async Task Everybody_reads_and_changes_their_own_settings_only()
    {
        const string url = "/api/v1/users/me/settings";
        HttpClient visitor = factory.CreateClientWith(null);
        (await visitor.GetAsync(url)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await visitor.PatchAsJsonAsync(url, new { language = "vi" })).StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        HttpClient alice = factory.CreateClientWith(TestTokens.Local("settings-alice"));
        HttpClient root = factory.CreateClientWith(TestTokens.Local("settings-root", isAdmin: true));
        (await alice.PatchAsJsonAsync(url, new { language = "vi", appearance = "BySite", externalId = "settings-root" }))
            .StatusCode.Should().Be(HttpStatusCode.NoContent);

        (await SettingsOf(alice)).Should().BeEquivalentTo([("language", "vi"), ("appearance", "BySite"), ("timeZone", null)]);
        (await SettingsOf(root)).Should().BeEquivalentTo([("language", null), ("appearance", null), ("timeZone", (string?)null)]);

        static async Task<IEnumerable<(string, string?)>> SettingsOf(HttpClient client) =>
            (await client.GetFromJsonAsync<JsonElement>(url)).EnumerateObject().Select(p => (p.Name, p.Value.GetString()));
    }

    /// <summary>A client shows the actions of an administrator by this answer, so it must agree with the policy.</summary>
    [Theory]
    [InlineData(false, HttpStatusCode.Forbidden)]
    [InlineData(true, HttpStatusCode.Created)]
    public async Task The_current_user_is_an_administrator_exactly_when_the_policy_says_so(bool isAdmin, HttpStatusCode expected)
    {
        HttpClient client = factory.CreateClientWith(TestTokens.Local(isAdmin: isAdmin));

        JsonElement me = await client.GetFromJsonAsync<JsonElement>("/api/v1/users/me");

        me.GetProperty("isAdmin").GetBoolean().Should().Be(isAdmin);
        (await client.PostAsJsonAsync("/api/v1/categories", new { name = "Same answer" })).StatusCode.Should().Be(expected);
    }

    [Fact]
    public async Task Nobody_is_the_current_user_without_a_token() =>
        (await factory.CreateClientWith(null).GetAsync("/api/v1/users/me")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);

    [Fact]
    public async Task Health_is_public_and_the_development_token_endpoint_is_absent()
    {
        HttpClient client = factory.CreateClientWith(null);
        (await client.GetAsync("/health")).StatusCode.Should().Be(HttpStatusCode.OK);
        (await factory.CreateClientWith(TestTokens.Local()).PostAsJsonAsync("/dev/token", new { }))
            .StatusCode.Should().Be(HttpStatusCode.NotFound);
    }
}
