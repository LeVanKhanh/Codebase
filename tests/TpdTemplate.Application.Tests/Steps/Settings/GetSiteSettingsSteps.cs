using TpdTemplate.Application.Features.Settings.Queries;

namespace TpdTemplate.Application.Tests.Steps.Settings;

[Binding, Scope(Feature = "GetSiteSettings")]
public sealed class GetSiteSettingsSteps(ScenarioContextBase context)
{
    private GetSiteSettings.Result? _settings;

    [Given("nobody has changed the site settings")]
    public void GivenUnchanged() =>
        context.Query(db => db.EntityChangeHistories.Count(h => h.EntityName == "SiteSettings")).Should().Be(0);

    // Otherwise the shared sentence "… is signed in" would sign in somebody called "nobody".
    [Given("nobody is signed in")]
    public void GivenVisitor() => context.CurrentUser.SignOut();

    [When("the site settings are read")]
    public Task WhenRead() => context.TrySend(new GetSiteSettings.Query(), r => _settings = r);

    [Then("the language is {string} and the appearance is {string}")]
    public void ThenSettings(string language, string appearance)
    {
        _settings!.Language.Should().Be(language);
        _settings.Appearance.ToString().Should().Be(appearance);
    }

    [Then("the time zone of the shop is {string}")]
    public void ThenTimeZone(string timeZone) => _settings!.TimeZone.Should().Be(timeZone);
}
