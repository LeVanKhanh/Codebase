using System.Text.Json;
using TpdTemplate.Application.Features.Categories.Commands;
using TpdTemplate.Application.Features.Products.Commands;
using TpdTemplate.Application.Features.Products.Queries;
using TpdTemplate.Application.Features.Settings.Commands;
using TpdTemplate.Application.Features.Settings.Queries;
using TpdTemplate.Domain.Enums;
using TpdTemplate.Domain.History;

namespace TpdTemplate.Application.Tests.Steps.Settings;

[Binding, Scope(Feature = "SiteSettingsChange")]
public sealed class SiteSettingsChangeSteps(ScenarioContextBase context)
{
    [Given("the site setting {string} has been changed to {string}")]
    public Task GivenChanged(string setting, string value) => context.Send(ChangeOf(setting, value));

    [Given("a product {string} is added with stock {int} at {decimal} {string}")]
    public async Task GivenProduct(string sku, int stock, decimal price, string currency)
    {
        CategoryAdd.Result category = await context.Send(new CategoryAdd.Command("Pens", null));
        await context.Send(new ProductAdd.Command(sku, "A product", category.CategoryId, stock, price, currency));
    }

    [When("the site setting {string} is changed to {string}")]
    public Task WhenChanged(string setting, string value) => context.TrySend(ChangeOf(setting, value));

    [When("the site setting \"Appearance\" is changed to the unknown value {int}")]
    public Task WhenUnknownAppearance(int value) => context.TrySend(new SiteSettingsChange.Command(null, (Appearance)value, null));

    [When("the site settings are changed without naming one")]
    public Task WhenNothingNamed() => context.TrySend(new SiteSettingsChange.Command(null, null, null));

    [When("the site setting {string} is changed to {string} while someone else is changing the site settings")]
    public Task WhenChangedMeanwhile(string setting, string value) =>
        context.ChangeSiteSettingsWhile(() => context.Send(ChangeOf(setting, value)));

    [Then("the one who saves last is refused with {string}")]
    public void ThenLastRefused(string code) => context.Error.Should().BeAssignableTo<AppException>().Which.Code.Should().Be(code);

    [Then("the site setting {string} is {string}")]
    public async Task ThenSetting(string setting, string value)
    {
        GetSiteSettings.Result settings = await context.Send(new GetSiteSettings.Query());
        string actual = setting switch
        {
            "Language" => settings.Language,
            "Appearance" => settings.Appearance.ToString(),
            "TimeZone" => settings.TimeZone,
            _ => throw new ArgumentOutOfRangeException(nameof(setting), setting, "There is no such site setting.")
        };
        actual.Should().Be(value);
    }

    [Then("the outcome for the language {string} is {string}")]
    public Task ThenLanguageOutcome(string value, string outcome) =>
        ThenOutcome("Language", value, outcome, "device", "Language must be 'device', or a language code of two or three lower-case letters.");

    [Then("the outcome for the time zone {string} is {string}")]
    public Task ThenTimeZoneOutcome(string value, string outcome) =>
        ThenOutcome("TimeZone", value, outcome, "Asia/Ho_Chi_Minh", "TimeZone must be the name of a time zone, such as 'Asia/Ho_Chi_Minh'.");

    [Then("the catalogue says that {string} can be ordered")]
    public async Task ThenCanBeOrdered(string sku) => (await InCatalogue(sku)).CanBeOrdered.Should().BeTrue();

    [Then("the catalogue says that {string} cannot be ordered")]
    public async Task ThenCannotBeOrdered(string sku) => (await InCatalogue(sku)).CanBeOrdered.Should().BeFalse();

    [Then("the history of the site settings shows {string} going from {string} to {string} by {string}")]
    public void ThenHistory(string field, string oldValue, string newValue, string by) =>
        History().Should().Contain(h => h.ChangedBy == by && JsonDocument.Parse(h.Changes, default).RootElement.EnumerateArray().Any(c =>
            c.GetProperty("field").GetString() == field &&
            c.GetProperty("oldValue").GetString() == oldValue &&
            c.GetProperty("newValue").GetString() == newValue));

    [Then("the history of the site settings is empty")]
    public void ThenNoHistory() => History().Should().BeEmpty();

    private async Task ThenOutcome(string setting, string value, string outcome, string before, string message)
    {
        if (outcome == "refused")
            context.Error.Should().BeOfType<ValidatorException>().Which.Errors.Should().ContainKey(setting).WhoseValue.Should().Equal(message);
        else
            context.Error.Should().BeNull();
        await ThenSetting(setting, outcome == "refused" ? before : value);
    }

    private async Task<GetProductsPaged.Result> InCatalogue(string sku) =>
        (await context.Send(new GetProductsPaged.Query { Search = sku })).Items.Should().ContainSingle().Which;

    private List<EntityChangeHistory> History() =>
        context.Query(db => db.EntityChangeHistories.Where(h => h.EntityName == "SiteSettings").ToList());

    private static SiteSettingsChange.Command ChangeOf(string setting, string value) => setting switch
    {
        "Language" => new(value, null, null),
        "Appearance" => new(null, Enum.Parse<Appearance>(value), null),
        "TimeZone" => new(null, null, value),
        _ => throw new ArgumentOutOfRangeException(nameof(setting), setting, "There is no such site setting.")
    };
}
