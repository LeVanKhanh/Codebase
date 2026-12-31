using System.Text.Json;
using TpdTemplate.Application.Features.Categories.Commands;
using TpdTemplate.Application.Features.Orders.Commands;
using TpdTemplate.Application.Features.Products.Commands;
using TpdTemplate.Application.Features.Products.Queries;
using TpdTemplate.Domain.History;
using TpdTemplate.Domain.Products;

namespace TpdTemplate.Application.Tests.Steps.Products;

[Binding, Scope(Feature = "ProductMaintenance")]
public sealed class ProductMaintenanceSteps(ScenarioContextBase context)
{
    private IReadOnlyList<GetProductsPaged.Result> _catalogue = [];

    [Given("the described products")]
    public void GivenDescribed(DataTable table)
    {
        foreach (DataTableRow row in table.Rows)
            context.SeedProduct(row["Sku"], stock: 1, price: 1, "EUR", row["Name"], row["Description"]);
    }

    [Given("a product {string} with {int} units and a price from {word}")]
    public void GivenPriceFrom(string sku, int stock, string from) =>
        context.SeedProduct(sku, stock, price: 1, "EUR", priceFrom: context.Clock.UtcNow.ToDateOnly().AddDays(from == "tomorrow" ? 1 : 0));

    [Given("somebody is not signed in")]
    public void GivenVisitor() => context.CurrentUser.SignOut();

    [Given("the customer has ordered {int} {string}")]
    public Task GivenOrder(int quantity, string sku) =>
        context.Send(new OrderPlace.Command("EUR", [new(context.Product(sku).Id, quantity)]));

    [When("the product {string} is renamed to {string}")]
    public Task WhenRenamed(string sku, string name) =>
        context.TrySend(new ProductUpdate.Command(context.Product(sku).Id, name, context.Product(sku).CategoryId, null, null));

    [When("the product {string} gets the description {string} and the picture {string}")]
    public Task WhenDescribed(string sku, string description, string picture) => Update(sku, description, picture);

    [When("the product {string} is updated without a description and a picture")]
    public Task WhenNotDescribed(string sku) => Update(sku, null, null);

    [When("the product {string} is updated with a {word} of {string}")]
    public Task WhenDetail(string sku, string property, string value) =>
        property == "Description" ? Update(sku, Letters.Of(value), null) : Update(sku, null, Letters.Of(value));

    [When("somebody searches the catalogue for {string}")]
    public Task WhenSearched(string search) => Read(new GetProductsPaged.Query { Search = Letters.Of(search) });

    [When("somebody searches the catalogue for {string} with the code U+FFFE in it")]
    public Task WhenSearchedNoCharacter(string search) => Read(new GetProductsPaged.Query { Search = search.Insert(1, "\uFFFE") });

    [When("somebody reads the catalogue")]
    public Task WhenRead() => Read(new GetProductsPaged.Query());

    [When("an unknown product is renamed")]
    public Task WhenUnknownRenamed() =>
        context.TrySend(new ProductUpdate.Command(999, "Name", context.Product("BOOK").CategoryId, null, null));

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

    [Then("the product {string} has the description {string} and the picture {string}")]
    public async Task ThenDescribed(string sku, string description, string picture)
    {
        GetProductById.Result product = await context.Send(new GetProductById.Query(context.Product(sku).Id));
        (product.Description, product.Picture).Should().Be((description, picture));
        GetProductsPaged.Result item = (await context.Send(new GetProductsPaged.Query())).Items.Single(p => p.Sku == sku);
        (item.Description, item.Picture).Should().Be((description, picture));
    }

    [Then("the product {string} has no description and no picture")]
    public async Task ThenNotDescribed(string sku)
    {
        context.Error.Should().BeNull();
        GetProductById.Result product = await context.Send(new GetProductById.Query(context.Product(sku).Id));
        (product.Description, product.Picture).Should().Be((null, null));
    }

    [Then("the history of product {string} shows {string} and {string}, changed by {string}")]
    public void ThenHistory(string sku, string field, string otherField, string changedBy)
    {
        int id = context.Product(sku).Id;
        EntityChangeHistory history = context.Query(db => db.EntityChangeHistories.Single(h => h.EntityName == "Product" && h.EntityId == id));
        using JsonDocument changes = JsonDocument.Parse(history.Changes);
        changes.RootElement.EnumerateArray().Select(c => c.GetProperty("field").GetString()).Should().BeEquivalentTo(field, otherField);
        history.ChangedBy.Should().Be(changedBy);
    }

    [Then("the outcome on {string} is {string}")]
    public void ThenOutcome(string property, string outcome)
    {
        if (outcome == "success") context.Error.Should().BeNull();
        else
            context.Error.Should().BeOfType<ValidatorException>().Which
                .Errors.Should().ContainKey(property).WhoseValue.Should().Equal(outcome);
    }

    [Then("the catalogue shows {string}")]
    public void ThenFound(string skus) => string.Join(", ", _catalogue.Select(p => p.Sku)).Should().Be(skus);

    [Then("{string} can be ordered")]
    public void ThenCanBeOrdered(string sku) => InCatalogue(sku).CanBeOrdered.Should().BeTrue();

    [Then("{string} cannot be ordered")]
    public void ThenCannotBeOrdered(string sku) => InCatalogue(sku).CanBeOrdered.Should().BeFalse();

    [Then("the stock of {string} there is not given")]
    public void ThenNoStock(string sku) => InCatalogue(sku).StockQuantity.Should().BeNull();

    [Then("the stock of {string} there is {int}")]
    public void ThenStock(string sku, int stock) => InCatalogue(sku).StockQuantity.Should().Be(stock);

    [Then("the catalogue sorted by {string} shows {string}")]
    public async Task ThenCatalogue(string column, string skus) =>
        string.Join(", ", (await context.Send(new GetProductsPaged.Query { OrderBy = column })).Items.Select(p => p.Sku)).Should().Be(skus);

    private GetProductsPaged.Result InCatalogue(string sku) => _catalogue.Single(p => p.Sku == sku);

    private Task Read(GetProductsPaged.Query query) => context.TrySend(query, page => _catalogue = page.Items);

    private Task Update(string sku, string? description, string? picture)
    {
        Product product = context.Product(sku);
        return context.TrySend(new ProductUpdate.Command(product.Id, product.Name, product.CategoryId, description, picture));
    }
}
