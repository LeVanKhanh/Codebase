using TpdTemplate.Application.Features.Settings.Commands;
using TpdTemplate.Application.Features.Settings.Queries;
using TpdTemplate.Domain.Enums;

namespace TpdTemplate.Application.Tests.Steps.Settings;

[Binding, Scope(Feature = "MySettingsChange")]
public sealed class MySettingsChangeSteps(ScenarioContextBase context)
{
    private static readonly string[] Settings = ["Language", "Appearance", "TimeZone"];
    private string _changed = "";

    [Given("he is not registered as a customer")]
    public void GivenNoCustomer() => context.Query(db => db.Customers.Count()).Should().Be(0);

    [Given("his own setting {string} has been changed to {string}")]
    public Task GivenChanged(string setting, string value) => context.Send(ChangeOf(setting, value));

    [When("the own setting {string} is changed to {string}")]
    public Task WhenChanged(string setting, string value)
    {
        _changed = setting;
        return context.TrySend(ChangeOf(setting, value));
    }

    [When("the own settings are changed without naming one")]
    public Task WhenNothingNamed() => context.TrySend(new MySettingsChange.Command(null, null, null));

    [When("the own setting \"TimeZone\" is changed to a name of {int} letters")]
    public Task WhenLongTimeZone(int length) => WhenChanged("TimeZone", new string('a', length));

    [When("the own setting \"Appearance\" is changed to the unknown value {int}")]
    public Task WhenUnknownAppearance(int value) => context.TrySend(new MySettingsChange.Command(null, (UserAppearance)value, null));

    [When("{word}, an administrator, changes the own setting {string} to {string}")]
    public Task WhenSomebodyElse(string name, string setting, string value)
    {
        context.CurrentUser.SignIn(name, isAdmin: true);
        return WhenChanged(setting, value);
    }

    [When("the own setting {string} is changed to {string} while he is changing his settings on another device")]
    public Task WhenChangedMeanwhile(string setting, string value) => context.ChangeUserSettingsWhile(() => context.Send(ChangeOf(setting, value)));

    [Then("the one that is saved last is refused with {string}")]
    public void ThenLastRefused(string code) => context.Error.Should().BeAssignableTo<AppException>().Which.Code.Should().Be(code);

    [Then("the own setting {string} is {string}")]
    public async Task ThenSetting(string setting, string value) => (await Read(setting)).Should().Be(value);

    [Then("the own setting {string} is not set")]
    public async Task ThenNotSet(string setting) => (await Read(setting)).Should().BeNull();

    [Then("the other own settings are not set")]
    public async Task ThenOthersNotSet()
    {
        foreach (string setting in Settings.Where(s => s != _changed)) await ThenNotSet(setting);
    }

    [Then("the own setting {string} of {word} is {string}")]
    public Task ThenSettingOf(string setting, string name, string value)
    {
        context.CurrentUser.SignIn(name);
        return ThenSetting(setting, value);
    }

    [Then("the change history is empty")]
    public void ThenNoHistory()
    {
        context.Error.Should().BeNull();
        context.Query(db => db.EntityChangeHistories.Count()).Should().Be(0);
    }

    [Then("the outcome for the language {string} is {string}")]
    public Task ThenLanguageOutcome(string value, string outcome) => ThenOutcome(
        "Language", value, outcome, "Language must be 'site', 'device', or a language code of two or three lower-case letters.");

    [Then("the outcome for the time zone {string} is {string}")]
    public Task ThenTimeZoneOutcome(string value, string outcome) => ThenOutcome(
        "TimeZone", value, outcome, "TimeZone must be 'device', or the name of a time zone such as 'Asia/Ho_Chi_Minh'.");

    [Then("the outcome for the time zone a name of {int} letters is {string}")]
    public Task ThenLongTimeZoneOutcome(int length, string outcome) => ThenTimeZoneOutcome(new string('a', length), outcome);

    private async Task ThenOutcome(string setting, string value, string outcome, string message)
    {
        if (outcome == "refused")
        {
            context.Error.Should().BeOfType<ValidatorException>().Which.Errors.Should().ContainKey(setting).WhoseValue.Should().Equal(message);
            await ThenNotSet(setting);
        }
        else
        {
            context.Error.Should().BeNull();
            await ThenSetting(setting, value);
        }
    }

    private async Task<string?> Read(string setting)
    {
        GetMySettings.Result settings = await context.Send(new GetMySettings.Query());
        return setting switch
        {
            "Language" => settings.Language,
            "Appearance" => settings.Appearance?.ToString(),
            "TimeZone" => settings.TimeZone,
            _ => throw new ArgumentOutOfRangeException(nameof(setting), setting, "There is no such setting.")
        };
    }

    internal static MySettingsChange.Command ChangeOf(string setting, string value) => setting switch
    {
        "Language" => new(value, null, null),
        "Appearance" => new(null, Enum.Parse<UserAppearance>(value), null),
        "TimeZone" => new(null, null, value),
        _ => throw new ArgumentOutOfRangeException(nameof(setting), setting, "There is no such setting.")
    };
}
