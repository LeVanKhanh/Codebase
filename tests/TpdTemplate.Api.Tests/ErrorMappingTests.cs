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

    private static Task<HttpResponseMessage> Order(HttpClient client, int productId, int quantity) =>
        client.PostAsJsonAsync("/api/v1/orders", new { currency = "EUR", lines = new[] { new { productId, quantity } } });

    private static Task<JsonElement> Body(HttpResponseMessage response) => response.Content.ReadFromJsonAsync<JsonElement>();
}
