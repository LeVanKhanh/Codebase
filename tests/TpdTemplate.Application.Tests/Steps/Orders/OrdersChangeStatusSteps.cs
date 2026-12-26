using System.Text.Json;
using TpdTemplate.Application.Features.Orders.Commands;
using TpdTemplate.Application.Features.Products.Commands;

namespace TpdTemplate.Application.Tests.Steps.Orders;

[Binding, Scope(Feature = "OrdersChangeStatus")]
public sealed class OrdersChangeStatusSteps(ScenarioContextBase context)
{
    [Given("the customer has ordered {int} {string}")]
    public Task GivenOrder(int quantity, string sku) =>
        context.Send(new OrderPlace.Command("EUR", [new(context.Product(sku).Id, quantity)]));

    [Given("the product {string} is deleted")]
    public Task GivenDeleted(string sku) => context.Send(new ProductDelete.Command(context.Product(sku).Id));

    [Given("order {int} is changed to {string}")]
    public Task GivenChanged(int id, string status) => context.Send(Command(status, id));

    [When("order {int} is changed to {string}")]
    public Task WhenChanged(int id, string status) => context.TrySend(Command(status, id));

    [When("orders {int} and {int} are changed to {string}")]
    public Task WhenChanged(int first, int second, string status) => context.TrySend(Command(status, first, second));

    [Then("order {int} is {string}")]
    public void ThenStatus(int id, string status) =>
        context.Query(db => db.Orders.Single(o => o.Id == id).StatusId).Should().Be(Enum.Parse<OrderStatus>(status));

    [Then("the history of order {int} shows {string} going from {string} to {string} by {string}")]
    public void ThenHistory(int id, string field, string oldValue, string newValue, string by)
    {
        var history = context.Query(db => db.EntityChangeHistories.Where(h => h.EntityName == "Order" && h.EntityId == id).ToList());
        history.Should().Contain(h => h.ChangedBy == by && JsonDocument.Parse(h.Changes, default).RootElement.EnumerateArray().Any(c =>
            c.GetProperty("field").GetString() == field &&
            c.GetProperty("oldValue").GetString() == oldValue &&
            c.GetProperty("newValue").GetString() == newValue));
    }

    private static OrdersChangeStatus.Command Command(string status, params int[] ids) => new(ids, Enum.Parse<OrderStatus>(status));
}
