using TpdTemplate.Application.Features.Categories.Commands;
using TpdTemplate.Application.Features.Orders.Commands;
using TpdTemplate.Application.Features.Products.Commands;
using TpdTemplate.Application.Features.Products.Queries;

namespace TpdTemplate.Application.Tests.Steps.Products;

[Binding, Scope(Feature = "ProductMaintenance")]
public sealed class ProductMaintenanceSteps(ScenarioContextBase context)
{
    [Given("the customer has ordered {int} {string}")]
    public Task GivenOrder(int quantity, string sku) =>
        context.Send(new OrderPlace.Command("EUR", [new(context.Product(sku).Id, quantity)]));

    [When("the product {string} is renamed to {string}")]
    public Task WhenRenamed(string sku, string name) =>
        context.TrySend(new ProductUpdate.Command(context.Product(sku).Id, name, context.Product(sku).CategoryId));

    [When("an unknown product is renamed")]
    public Task WhenUnknownRenamed() =>
        context.TrySend(new ProductUpdate.Command(999, "Name", context.Product("BOOK").CategoryId));

    [When("the product {string} is deleted")]
    public Task WhenDeleted(string sku) => context.TrySend(new ProductDelete.Command(context.Product(sku).Id));

    [When("the catalogue is sorted by {string}")]
    public Task WhenSorted(string column) => context.TrySend(new GetProductsPaged.Query { OrderBy = column });

    [When("the category {string} is added")]
    public Task WhenCategory(string name) => context.TrySend(new CategoryAdd.Command(name, null));

    [When("two people change the stock of {string} at the same time")]
    public Task WhenConcurrent(string sku) => context.ChangeStockConcurrently(sku);

    [Then("the product {string} is named {string} in category {string}")]
    public async Task ThenNamed(string sku, string name, string category)
    {
        GetProductById.Result product = await context.Send(new GetProductById.Query(context.Product(sku).Id));
        (product.Name, product.CategoryName).Should().Be((name, category));
    }

    [Then("the catalogue sorted by {string} shows {string}")]
    public async Task ThenCatalogue(string column, string skus) =>
        string.Join(", ", (await context.Send(new GetProductsPaged.Query { OrderBy = column })).Items.Select(p => p.Sku)).Should().Be(skus);
}
