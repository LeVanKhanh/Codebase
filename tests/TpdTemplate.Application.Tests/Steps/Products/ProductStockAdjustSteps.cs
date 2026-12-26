using System.Text.Json;
using TpdTemplate.Application.Features.Orders.Commands;
using TpdTemplate.Application.Features.Products.Commands;
using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Application.Tests.Steps.Products;

[Binding, Scope(Feature = "ProductStockAdjust")]
public sealed class ProductStockAdjustSteps(ScenarioContextBase context)
{
    private ProductStockAdjust.Result? _result;

    [Given("the customer has ordered {int} {string}")]
    public Task GivenOrder(int quantity, string sku) =>
        context.Send(new OrderPlace.Command("EUR", [new(context.Product(sku).Id, quantity)]));

    [Given("the product {string} is deleted")]
    public Task GivenDeleted(string sku) => context.Send(new ProductDelete.Command(context.Product(sku).Id));

    [Given("the stock of {string} has been adjusted by {int}")]
    public Task GivenAdjusted(string sku, int quantity) => context.Send(Adjustment(sku, quantity));

    [When("the stock of {string} is adjusted by {int}")]
    public Task WhenAdjusted(string sku, int quantity) => context.TrySend(Adjustment(sku, quantity), r => _result = r);

    [When("the stock of an unknown product is adjusted")]
    public Task WhenUnknownAdjusted() => context.TrySend(new ProductStockAdjust.Command(999, 5));

    [When("the stock of {string} is adjusted by {int} while someone else is changing the same product")]
    public Task WhenAdjustedMeanwhile(string sku, int quantity) =>
        context.ChangeStockWhile(sku, () => context.Send(Adjustment(sku, quantity)));

    [Then("the one who saves last is refused with {string}")]
    public void ThenLastRefused(string code) => Outcome.Should().Be(code);

    [Then("the outcome is {string}")]
    public void ThenOutcome(string outcome) => Outcome.Should().Be(outcome);

    [Then("the adjustment reports a stock of {int}")]
    public void ThenReported(int stock) => _result!.StockQuantity.Should().Be(stock);

    [Then("the diagnostic shows an adjustment of {int} on {string} with {int} in stock")]
    public void ThenDiagnostic(int adjustment, string sku, int stock)
    {
        ValidationDiagnostic diagnostic = context.Error.Should().BeOfType<ValidatorException>().Which.Diagnostic!;
        diagnostic.Kind.Should().Be("AdjustmentExceedsStock");
        diagnostic.Data.Should().Be(new AdjustmentExceedsStockDiagnosticData(context.Product(sku).Id, sku, adjustment, stock));
    }

    [Then("the history of product {string} shows {string} going from {string} to {string} by {string}")]
    public void ThenHistory(string sku, string field, string oldValue, string newValue, string by)
    {
        int id = context.Product(sku).Id;
        var history = context.Query(db => db.EntityChangeHistories.Where(h => h.EntityName == "Product" && h.EntityId == id).ToList());
        history.Should().Contain(h => h.ChangedBy == by && JsonDocument.Parse(h.Changes, default).RootElement.EnumerateArray().Any(c =>
            c.GetProperty("field").GetString() == field &&
            c.GetProperty("oldValue").GetString() == oldValue &&
            c.GetProperty("newValue").GetString() == newValue));
    }

    private string Outcome => context.Error switch
    {
        null => "success",
        AppException e => e.Code ?? e.ToString(),
        DomainException e => e.Code,
        Exception e => e.ToString()
    };

    private ProductStockAdjust.Command Adjustment(string sku, int quantity) => new(context.Product(sku).Id, quantity);
}
