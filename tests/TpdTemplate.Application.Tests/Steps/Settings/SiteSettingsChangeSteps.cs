using System.Text.Json;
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
        (setting == "Language" ? settings.Language : settings.Appearance.ToString()).Should().Be(value);
    }

    [Then("the outcome for the language {string} is {string}")]
    public async Task ThenLanguageOutcome(string value, string outcome)
    {
        if (outcome == "refused")
            context.Error.Should().BeOfType<ValidatorException>().Which.Errors.Should().ContainKey("Language").WhoseValue
                .Should().Equal("Language must be 'device', or a language code of two or three lower-case letters.");
        else
            context.Error.Should().BeNull();
        await ThenSetting("Language", outcome == "refused" ? "device" : value);
    }

    [Then("the history of the site settings shows {string} going from {string} to {string} by {string}")]
    public void ThenHistory(string field, string oldValue, string newValue, string by) =>
        History().Should().Contain(h => h.ChangedBy == by && JsonDocument.Parse(h.Changes, default).RootElement.EnumerateArray().Any(c =>
            c.GetProperty("field").GetString() == field &&
            c.GetProperty("oldValue").GetString() == oldValue &&
            c.GetProperty("newValue").GetString() == newValue));

    [Then("the history of the site settings is empty")]
    public void ThenNoHistory() => History().Should().BeEmpty();

    private List<EntityChangeHistory> History() =>
        context.Query(db => db.EntityChangeHistories.Where(h => h.EntityName == "SiteSettings").ToList());

    private static SiteSettingsChange.Command ChangeOf(string setting, string value) => setting switch
    {
        "Language" => new(value, null, null),
        "Appearance" => new(null, Enum.Parse<Appearance>(value), null),
        _ => throw new ArgumentOutOfRangeException(nameof(setting), setting, "There is no such site setting.")
    };
}
