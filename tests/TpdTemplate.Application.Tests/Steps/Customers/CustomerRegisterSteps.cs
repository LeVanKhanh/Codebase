using TpdTemplate.Application.Features.Customers.Commands;
using TpdTemplate.Application.Features.Customers.Queries;

namespace TpdTemplate.Application.Tests.Steps.Customers;

[Binding, Scope(Feature = "CustomerRegister")]
public sealed class CustomerRegisterSteps(ScenarioContextBase context)
{
    [Given("their account has no verified e-mail address")]
    public void GivenNoEmail() => context.CurrentUser.LoseEmail();

    [When("they register as {string}")]
    public Task WhenRegister(string name) => context.TrySend(new CustomerRegister.Command(name));

    [When("they register with a name of {int} characters")]
    public Task WhenRegister(int length) => WhenRegister(new string('a', length));

    [When("their customer record is requested")]
    public Task WhenRequested() => context.TrySend(new GetMyCustomer.Query());

    [Then("their customer record shows {string} and {string}")]
    public async Task ThenRecord(string name, string email)
    {
        GetMyCustomer.Result customer = await context.Send(new GetMyCustomer.Query());
        (customer.FullName, customer.Email).Should().Be((name, email));
    }
}
