using TpdTemplate.Application.Features.Customers.Commands;
using TpdTemplate.Application.Features.Settings.Commands;
using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Application.Tests.Steps;

/// <summary>Sentences every feature may use. Anything specific to a use case belongs to its own scoped steps class.</summary>
[Binding]
public sealed class CommonSteps(ScenarioContextBase context)
{
    [Given("today is {string}")]
    public void GivenToday(string date) =>
        context.Clock.UtcNow = DateTime.SpecifyKind(DateTime.Parse(date, System.Globalization.CultureInfo.InvariantCulture), DateTimeKind.Utc).AddHours(9);

    /// <summary>Such as "2026-03-10 18:00".</summary>
    [Given("it is {string} in UTC")]
    [When("it is {string} in UTC")]
    public void GivenMoment(string moment) =>
        context.Clock.UtcNow = DateTime.ParseExact(moment, "yyyy-MM-dd HH:mm", System.Globalization.CultureInfo.InvariantCulture,
            System.Globalization.DateTimeStyles.AssumeUniversal | System.Globalization.DateTimeStyles.AdjustToUniversal);

    [Given("the time zone of the shop is {string}")]
    public Task GivenTimeZoneOfTheShop(string timeZone) => context.Send(new SiteSettingsChange.Command(null, null, timeZone));

    [Given("the products")]
    public void GivenProducts(DataTable table)
    {
        foreach (DataTableRow row in table.Rows)
            context.SeedProduct(row["Sku"], int.Parse(row["Stock"]), decimal.Parse(row["Price"], System.Globalization.CultureInfo.InvariantCulture), row["Currency"]);
    }

    [Given("{word} is signed in")]
    public void GivenSignedIn(string name) => context.CurrentUser.SignIn(name);

    [Given("{word} is signed in as administrator")]
    public void GivenAdministrator(string name) => context.CurrentUser.SignIn(name, isAdmin: true);

    [Given("{word} is a registered customer")]
    public async Task GivenCustomer(string name)
    {
        context.CurrentUser.SignIn(name);
        await context.Send(new CustomerRegister.Command(name));
    }

    [Then("it succeeds")]
    public void ThenSucceeds() => context.Error.Should().BeNull();

    [Then("it is refused with {string}")]
    public void ThenRefused(string code)
    {
        string? actual = context.Error switch
        {
            AppException e => e.Code,
            DomainException e => e.Code,
            _ => null
        };
        actual.Should().Be(code, "the error was {0}", context.Error);
    }

    /// <summary>For the rules of a nested Validator, which report messages by property.</summary>
    [Then("validation fails on {string} with {string}")]
    public void ThenValidationFails(string property, string message) =>
        context.Error.Should().BeOfType<ValidatorException>().Which
            .Errors.Should().ContainKey(property).WhoseValue.Should().Contain(message);

    [Then("the resource is not found")]
    public void ThenNotFound() => context.Error.Should().BeOfType<NotFoundException>();

    [Then("the stock of {string} is {int}")]
    public void ThenStock(string sku, int stock) => context.Product(sku).StockQuantity.Should().Be(stock);
}
