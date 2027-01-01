using System.Globalization;
using TpdTemplate.Application.Features.Products.Commands;
using TpdTemplate.Application.Features.Products.Queries;

namespace TpdTemplate.Application.Tests.Steps.Products;

[Binding, Scope(Feature = "ProductAdd")]
public sealed class ProductAddSteps(ScenarioContextBase context)
{
    [Given("the product {string} is deleted")]
    public Task GivenDeleted(string sku) => context.Send(new ProductDelete.Command(context.Product(sku).Id));

    [When("a product {string} is added with stock {int} at {decimal} {string}")]
    public Task WhenAdded(string sku, int stock, decimal price, string currency) =>
        context.TrySend(new ProductAdd.Command(sku, "A product", context.Query(db => db.Categories.First().Id), stock, price, currency));

    [When("a product {string} is added with the description {string} and the picture {string}")]
    public Task WhenDescribed(string sku, string description, string picture) => Add(sku, description, picture);

    [When("a product {string} is added with a {word} of {string}")]
    public Task WhenDetail(string sku, string property, string value) =>
        property == "Description" ? Add(sku, Letters.Of(value), null) : Add(sku, null, Letters.Of(value));

    [When("a product is added to an unknown category")]
    public Task WhenUnknownCategory() => context.TrySend(new ProductAdd.Command("PEN", "Pen", 999, 1, 1, "EUR"));

    [Then("the product {string} has the description {string} and the picture {string}")]
    public void ThenDescribed(string sku, string description, string picture) =>
        (context.Product(sku).Description, context.Product(sku).Picture).Should().Be((description, picture));

    [Then("the product {string} costs {decimal} {string} today")]
    public async Task ThenCosts(string sku, decimal amount, string currency)
    {
        GetProductsPaged.Result product = (await context.Send(new GetProductsPaged.Query { Search = sku })).Items.Should().ContainSingle().Which;
        (product.Price, product.Currency).Should().Be((amount, currency));
    }

    [Then("the first price of {string} starts on {string}")]
    public void ThenFirstPrice(string sku, string day) =>
        context.Product(sku).Prices.Should().ContainSingle().Which.EffectiveFrom.Should().Be(DateOnly.Parse(day, CultureInfo.InvariantCulture));

    private Task Add(string sku, string? description, string? picture) =>
        context.TrySend(new ProductAdd.Command(sku, "A product", context.Query(db => db.Categories.First().Id), 1, 1, "EUR", description, picture));
}
