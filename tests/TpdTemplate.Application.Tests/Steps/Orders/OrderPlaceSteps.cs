using System.Globalization;
using TpdTemplate.Application.Features.Orders.Commands;
using TpdTemplate.Application.Features.Orders.Queries;
using TpdTemplate.Application.Features.Products.Commands;
using TpdTemplate.Application.Features.Settings.Commands;

namespace TpdTemplate.Application.Tests.Steps.Orders;

[Binding, Scope(Feature = "OrderPlace")]
public sealed class OrderPlaceSteps(ScenarioContextBase context)
{
    private OrderPlace.Result? _result;

    [Given("the rate from {string} to {string} is {decimal}")]
    public void GivenRate(string source, string target, decimal rate) => context.External.Rates[(source, target)] = rate;

    [Given("the exchange rate provider is down")]
    public void GivenProviderDown() => context.External.IsDown = true;

    [Given("the price of {string} is scheduled to {decimal} {string} from {string}")]
    public Task GivenScheduled(string sku, decimal price, string currency, string from) =>
        context.Send(new ProductPriceSchedule.Command(context.Product(sku).Id, price, currency, DateOnly.Parse(from, CultureInfo.InvariantCulture)));

    [Given("the customer has ordered {int} {string}")]
    public async Task GivenOrder(int quantity, string sku) =>
        _result = await context.Send(new OrderPlace.Command("EUR", [new(context.Product(sku).Id, quantity)]));

    [When("the time zone of the shop is changed to {string}")]
    public Task WhenTimeZoneChanged(string timeZone) => context.TrySend(new SiteSettingsChange.Command(null, null, timeZone));

    [When("the customer orders in {string}")]
    public Task WhenOrders(string currency, DataTable table) =>
        Place(currency, table.Rows
            .Select(r => new OrderPlace.Command.Line(context.Product(r["Sku"]).Id, int.Parse(r["Quantity"], CultureInfo.InvariantCulture)))
            .ToList());

    [When("the customer orders nothing in {string}")]
    public Task WhenOrdersNothing(string currency) => Place(currency, []);

    [When("the background notifications are processed")]
    public Task WhenNotificationsProcessed() => context.RunPublishedNotifications();

    [Then("the outcome is {string}")]
    public void ThenOutcome(string outcome)
    {
        if (outcome == "success") context.Error.Should().BeNull();
        else context.Error.Should().BeAssignableTo<AppException>().Which.Code.Should().Be(outcome);
    }

    [Then("the order total is {decimal} {string}")]
    public void ThenTotal(decimal total, string currency) => (_result!.Total, _result.Currency).Should().Be((total, currency));

    [Then("the order number is {string}")]
    public void ThenNumber(string number) => _result!.Number.Should().Be(number);

    [Then("the number of the order is still {string}")]
    public async Task ThenStillNumber(string number) => (await Saved()).Number.Should().Be(number);

    [Then("the total of the order is still {decimal} {string}")]
    public async Task ThenStillTotal(decimal total, string currency)
    {
        GetOrderById.Result order = await Saved();
        (order.Total, order.Currency).Should().Be((total, currency));
    }

    [Then("the exchange rate provider is not called")]
    public void ThenNoCall() => context.External.Calls.Should().Be(0);

    [Then("an e-mail {string} is sent to {string}")]
    public void ThenEmail(string subject, string to) =>
        context.Emails.Sent.Should().ContainSingle().Which.Should().Match<Application.Abstractions.Email.EmailMessage>(m => m.Subject == subject && m.To == to);

    [Then("the diagnostic lists")]
    public void ThenDiagnostic(DataTable table)
    {
        ValidationDiagnostic diagnostic = context.Error.Should().BeOfType<ValidatorException>().Which.Diagnostic!;
        diagnostic.Kind.Should().Be("StockInsufficient");
        diagnostic.Data.Should().BeOfType<StockInsufficientDiagnosticData>().Which
            .Lines.Select(l => (l.Sku, l.RequestedQuantity, l.AvailableQuantity))
            .Should().BeEquivalentTo(table.Rows.Select(r => (r["Sku"], int.Parse(r["Requested"]), int.Parse(r["Available"]))));
    }

    [Then("no notification is published")]
    public void ThenNoNotification() => context.Notifications.Published.Should().BeEmpty();

    /// <summary>The order as somebody reads it now. The change before it has to have worked, or this would prove nothing.</summary>
    private Task<GetOrderById.Result> Saved()
    {
        context.Error.Should().BeNull();
        return context.Send(new GetOrderById.Query(_result!.OrderId));
    }

    private Task Place(string currency, IReadOnlyList<OrderPlace.Command.Line> lines) =>
        context.TrySend(new OrderPlace.Command(currency, lines), r => _result = r);
}
