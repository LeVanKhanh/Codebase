using System.Globalization;
using TpdTemplate.Application.Features.Products.Commands;
using TpdTemplate.Application.Features.Products.Queries;
using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Application.Tests.Steps.Products;

[Binding, Scope(Feature = "ProductPriceSchedule")]
public sealed class ProductPriceScheduleSteps(ScenarioContextBase context)
{
    [Given("the price of {string} is scheduled to {decimal} {string} from {string}")]
    public Task GivenScheduled(string sku, decimal price, string currency, string from) => context.Send(Command(sku, price, currency, from));

    [When("the price of {string} is scheduled to {decimal} {string} from {string}")]
    public Task WhenScheduled(string sku, decimal price, string currency, string from) => context.TrySend(Command(sku, price, currency, from));

    [When("today becomes {string}")]
    public void WhenToday(string date) =>
        context.Clock.UtcNow = Parse(date).ToDateTime(new TimeOnly(0, 0), DateTimeKind.Utc);

    [Then("the catalogue shows {string} at {decimal}")]
    public async Task ThenCatalogue(string sku, decimal price) =>
        (await context.Send(new GetProductsPaged.Query { Search = sku })).Items.Should().ContainSingle().Which.Price.Should().Be(price);

    [Then("the outcome is {string}")]
    public void ThenOutcome(string outcome)
    {
        if (outcome == "success") context.Error.Should().BeNull();
        else context.Error.Should().BeOfType<DomainException>().Which.Code.Should().Be(outcome);
    }

    private ProductPriceSchedule.Command Command(string sku, decimal price, string currency, string from) =>
        new(context.Product(sku).Id, price, currency, Parse(from));

    private static DateOnly Parse(string date) => DateOnly.Parse(date, CultureInfo.InvariantCulture);
}
