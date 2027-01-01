using TpdTemplate.Application.Features.Settings.Queries;

namespace TpdTemplate.Application.Tests.Steps.Settings;

[Binding, Scope(Feature = "GetMySettings")]
public sealed class GetMySettingsSteps(ScenarioContextBase context)
{
    private GetMySettings.Result? _settings;

    [Given("his own setting {string} has been changed to {string}")]
    public Task GivenChanged(string setting, string value) => context.Send(MySettingsChangeSteps.ChangeOf(setting, value));

    [When("{word} reads their own settings")]
    public Task WhenRead(string name)
    {
        context.CurrentUser.SignIn(name);
        return Read();
    }

    [When("{word}, an administrator reads their own settings")]
    public Task WhenAdministratorReads(string name)
    {
        context.CurrentUser.SignIn(name, isAdmin: true);
        return Read();
    }

    [Then("the own setting \"Language\" is {string}")]
    public void ThenLanguage(string value) => (_settings!.Language ?? "not set").Should().Be(value);

    [Then("the own settings \"Appearance\" and \"TimeZone\" are not set")]
    public void ThenOthers()
    {
        _settings!.Appearance.Should().BeNull();
        _settings.TimeZone.Should().BeNull();
    }

    private Task Read() => context.TrySend(new GetMySettings.Query(), r => _settings = r);
}
