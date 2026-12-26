using TpdTemplate.Application.Features.Products.Commands;

namespace TpdTemplate.Application.Tests.Steps.Products;

[Binding, Scope(Feature = "ProductAdd")]
public sealed class ProductAddSteps(ScenarioContextBase context)
{
    [Given("the product {string} is deleted")]
    public Task GivenDeleted(string sku) => context.Send(new ProductDelete.Command(context.Product(sku).Id));

    [When("a product {string} is added with stock {int} at {decimal} {string}")]
    public Task WhenAdded(string sku, int stock, decimal price, string currency) =>
        context.TrySend(new ProductAdd.Command(sku, "A product", context.Query(db => db.Categories.First().Id), stock, price, currency));

    [When("a product is added to an unknown category")]
    public Task WhenUnknownCategory() => context.TrySend(new ProductAdd.Command("PEN", "Pen", 999, 1, 1, "EUR"));

    [Then("the product {string} costs {decimal} {string} today")]
    public void ThenCosts(string sku, decimal amount, string currency) =>
        context.Product(sku).PriceAt(context.Clock.UtcNow.ToDateOnly()).Should().Be(Money.Of(amount, currency));
}
