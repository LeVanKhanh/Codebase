using System.Globalization;
using ClosedXML.Excel;
using TpdTemplate.Application.Common.Paging;
using TpdTemplate.Application.Features.Orders.Commands;
using TpdTemplate.Application.Features.Orders.Queries;

namespace TpdTemplate.Application.Tests.Steps.Orders;

[Binding, Scope(Feature = "OrderQueries")]
public sealed class OrderQueriesSteps(ScenarioContextBase context)
{
    private GetOrderById.Result? _order;
    private PagedResponse<GetMyOrdersPaged.Result>? _page;
    private ExportOrders.Result? _file;

    [Given("the customer has ordered {int} {string}")]
    public Task GivenOrder(int quantity, string sku) =>
        context.Send(new OrderPlace.Command("EUR", [new(context.Product(sku).Id, quantity)]));

    [When("order {int} is requested")]
    public Task WhenRequested(int id) => context.TrySend(new GetOrderById.Query(id), r => _order = r);

    [When("page {int} of my orders is requested with {int} per page")]
    public Task WhenPage(int page, int limit) =>
        context.TrySend(new GetMyOrdersPaged.Query { Page = page, Limit = limit }, r => _page = r);

    [When("the orders from {string} to {string} are exported")]
    public async Task WhenExported(string from, string to) =>
        _file = await context.Send(Period(from, to));

    [When("the orders from {string} to {string} are requested as a file")]
    public Task WhenFileRequested(string from, string to) => context.TrySend(Period(from, to));

    private static ExportOrders.Query Period(string from, string to) =>
        new(DateOnly.Parse(from, CultureInfo.InvariantCulture), DateOnly.Parse(to, CultureInfo.InvariantCulture));

    [Then("the order shows {int} x {string} for {decimal} {string}")]
    public void ThenOrder(int quantity, string name, decimal total, string currency)
    {
        _order!.Lines.Should().ContainSingle().Which.Should().Match<GetOrderById.Result.Line>(l => l.Quantity == quantity && l.ProductName == name);
        (_order.Total, _order.Currency).Should().Be((total, currency));
        _order.PlacedDate.Kind.Should().Be(DateTimeKind.Utc);
    }

    [Then("the page shows order {int} out of {int}")]
    public void ThenPage(int id, int total)
    {
        _page!.Items.Should().ContainSingle().Which.OrderId.Should().Be(id);
        _page.TotalItems.Should().Be(total);
    }

    [Then("the page is empty")]
    public void ThenEmpty() => _page!.Items.Should().BeEmpty();

    [Then("the file {string} has {int} order rows")]
    public void ThenFile(string name, int rows)
    {
        _file!.FileName.Should().Be(name);
        using var workbook = new XLWorkbook(new MemoryStream(_file.Content));
        workbook.Worksheet("Orders").RowsUsed().Count().Should().Be(rows + 1, "there is a header row");
    }

    [Then("the file says that the order was placed on {string}")]
    public void ThenPlaced(string time)
    {
        using var workbook = new XLWorkbook(new MemoryStream(_file!.Content));
        IXLWorksheet sheet = workbook.Worksheet("Orders");
        int column = sheet.Row(1).CellsUsed().Single(c => c.GetString() == "Placed").Address.ColumnNumber;
        sheet.RowsUsed().Skip(1).Should().ContainSingle().Which.Cell(column).GetDateTime()
            .Should().Be(DateTime.ParseExact(time, "yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture));
    }
}
