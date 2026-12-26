using TpdTemplate.Application.Features.Users.Queries;

namespace TpdTemplate.Application.Tests.Steps.Users;

[Binding, Scope(Feature = "GetCurrentUser")]
public sealed class GetCurrentUserSteps(ScenarioContextBase context)
{
    private GetCurrentUser.Result? _result;

    [When("the signed-in user asks who they are")]
    public Task WhenAsked() => context.TrySend(new GetCurrentUser.Query(), r => _result = r);

    [Then("they are an administrator")]
    public void ThenAdministrator() => _result.Should().Be(new GetCurrentUser.Result(IsAdmin: true));

    [Then("they are not an administrator")]
    public void ThenNotAdministrator() => _result.Should().Be(new GetCurrentUser.Result(IsAdmin: false));
}
