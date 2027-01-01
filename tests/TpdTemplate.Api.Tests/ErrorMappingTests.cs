using System.Text.Json;

namespace TpdTemplate.Api.Tests;

/// <summary>Status codes and the error body, as a client sees them.</summary>
public sealed class ErrorMappingTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task An_unknown_resource_is_404_with_its_code()
    {
        HttpResponseMessage response = await factory.CreateClientWith(TestTokens.Local()).GetAsync("/api/v1/products/999");

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await Body(response)).GetProperty("errorCode").GetString().Should().Be("PRODUCT_NOT_FOUND");
    }

    /// <summary>MAINT:BR13, VR14. Everybody may search, so nothing in the address may end as a failure of the server.</summary>
    [Theory]
    [InlineData("%EF%BF%BE", HttpStatusCode.OK)]               // U+FFFE, which is no character
    [InlineData("%ED%A0%80", HttpStatusCode.OK)]               // half of a character
    [InlineData("%00", HttpStatusCode.OK)]
    [InlineData("%25_%5B", HttpStatusCode.OK)]
    public async Task A_search_never_fails(string search, HttpStatusCode expected) =>
        (await factory.CreateClientWith(null).GetAsync($"/api/v1/products?search={search}")).StatusCode.Should().Be(expected);

    [Fact]
    public async Task A_search_that_is_too_long_is_422_on_its_field()
    {
        HttpResponseMessage response = await factory.CreateClientWith(null).GetAsync($"/api/v1/products?search={new string('a', 101)}");

        response.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await Body(response)).GetProperty("errors").GetProperty("Search")[0].GetString().Should().Be("Search must be at most 100 characters long.");
    }

    /// <summary>SETTINGS:VR4, MYSET:VR5. The body can be read, so it is no 400.</summary>
    [Theory]
    [InlineData("/api/v1/site-settings", "{}")]
    [InlineData("/api/v1/site-settings", "{\"language\":null,\"appearance\":null,\"timeZone\":null}")]
    [InlineData("/api/v1/users/me/settings", "{}")]
    [InlineData("/api/v1/users/me/settings", "{\"language\":null,\"appearance\":null,\"timeZone\":null}")]
    public async Task A_change_that_names_no_setting_is_422(string url, string body)
    {
        HttpClient admin = factory.CreateClientWith(TestTokens.Local("root", isAdmin: true));
        HttpResponseMessage response = await admin.PatchAsync(url, new StringContent(body, System.Text.Encoding.UTF8, "application/json"));

        response.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await Body(response)).GetProperty("errors").GetProperty("Settings")[0].GetString().Should().Be("Name at least one setting to change.");
    }

    [Fact]
    public async Task The_whole_order_flow_over_http()
    {
        HttpClient admin = factory.CreateClientWith(TestTokens.Local("root", isAdmin: true));
        HttpClient customer = factory.CreateClientWith(TestTokens.Local("carol"));

        int categoryId = (await Body(await admin.PostAsJsonAsync("/api/v1/categories", new { name = "Flow" }))).GetProperty("categoryId").GetInt32();
        HttpResponseMessage added = await admin.PostAsJsonAsync("/api/v1/products",
            new { sku = "FLOW", name = "Flow", categoryId, stockQuantity = 2, price = 10, currency = "EUR" });
        added.StatusCode.Should().Be(HttpStatusCode.Created);
        int productId = (await Body(added)).GetProperty("productId").GetInt32();

        (await customer.PostAsJsonAsync("/api/v1/customers/me", new { fullName = "Carol" })).StatusCode.Should().Be(HttpStatusCode.Created);

        HttpResponseMessage refused = await Order(customer, productId, 3);
        refused.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);
        JsonElement diagnostic = (await Body(refused)).GetProperty("diagnostic");
        diagnostic.GetProperty("kind").GetString().Should().Be("StockInsufficient");
        diagnostic.GetProperty("data").GetProperty("lines")[0].GetProperty("availableQuantity").GetInt32().Should().Be(2);

        HttpResponseMessage placed = await Order(customer, productId, 2);
        placed.StatusCode.Should().Be(HttpStatusCode.Created);

        JsonElement order = await Body(await customer.GetAsync(placed.Headers.Location));
        order.GetProperty("status").GetString().Should().Be("Pending");
        order.GetProperty("total").GetDecimal().Should().Be(20);

        int[] orderIds = [order.GetProperty("orderId").GetInt32()];
        (await customer.PatchAsJsonAsync("/api/v1/orders/status", new { orderIds, status = "Confirmed" })).StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await admin.PatchAsJsonAsync("/api/v1/orders/status", new { orderIds, status = "Confirmed" })).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await admin.PatchAsJsonAsync("/api/v1/orders/status", new { orderIds, status = "Confirmed" })).StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);
    }

    [Fact]
    public async Task A_stock_adjustment_over_http()
    {
        HttpClient admin = factory.CreateClientWith(TestTokens.Local("root", isAdmin: true));
        int categoryId = (await Body(await admin.PostAsJsonAsync("/api/v1/categories", new { name = "Stock" }))).GetProperty("categoryId").GetInt32();
        int productId = (await Body(await admin.PostAsJsonAsync("/api/v1/products",
            new { sku = "STOCK", name = "Stock", categoryId, stockQuantity = 3, price = 10, currency = "EUR" }))).GetProperty("productId").GetInt32();
        string url = $"/api/v1/products/{productId}/stock-adjustments";

        HttpResponseMessage adjusted = await admin.PostAsJsonAsync(url, new { quantity = 5 });
        adjusted.StatusCode.Should().Be(HttpStatusCode.OK);
        (await Body(adjusted)).GetProperty("stockQuantity").GetInt32().Should().Be(8);

        HttpResponseMessage refused = await admin.PostAsJsonAsync(url, new { quantity = -9 });
        refused.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);
        JsonElement body = await Body(refused);
        body.GetProperty("errorCode").GetString().Should().Be("PRODUCT_ADJUSTMENT_EXCEEDS_STOCK");
        JsonElement diagnostic = body.GetProperty("diagnostic");
        diagnostic.GetProperty("kind").GetString().Should().Be("AdjustmentExceedsStock");
        diagnostic.GetProperty("data").GetProperty("productId").GetInt32().Should().Be(productId);
        diagnostic.GetProperty("data").GetProperty("sku").GetString().Should().Be("STOCK");
        diagnostic.GetProperty("data").GetProperty("adjustment").GetInt32().Should().Be(-9);
        diagnostic.GetProperty("data").GetProperty("availableQuantity").GetInt32().Should().Be(8);
    }

    private static Task<HttpResponseMessage> Order(HttpClient client, int productId, int quantity) =>
        client.PostAsJsonAsync("/api/v1/orders", new { currency = "EUR", lines = new[] { new { productId, quantity } } });

    private static Task<JsonElement> Body(HttpResponseMessage response) => response.Content.ReadFromJsonAsync<JsonElement>();
}
