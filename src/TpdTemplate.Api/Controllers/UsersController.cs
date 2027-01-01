using TpdTemplate.Application.Features.Settings.Commands;
using TpdTemplate.Application.Features.Settings.Queries;
using TpdTemplate.Application.Features.Users.Queries;

namespace TpdTemplate.Api.Controllers;

[ApiController, ApiVersion(1)]
[Route("api/v{version:apiVersion}/users")]
public sealed class UsersController(IMediator mediator) : ControllerBase
{
    /// <summary>Any signed-in user, about themselves only.</summary>
    [HttpGet("me")]
    public Task<GetCurrentUser.Result> GetMe(CancellationToken cancellationToken) =>
        mediator.Send(new GetCurrentUser.Query(), cancellationToken);

    /// <summary>Any signed-in user, their own only.</summary>
    [HttpGet("me/settings")]
    public Task<GetMySettings.Result> GetMySettings(CancellationToken cancellationToken) =>
        mediator.Send(new GetMySettings.Query(), cancellationToken);

    /// <summary>Any signed-in user, their own only. A setting that is left out is not changed.</summary>
    [HttpPatch("me/settings")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ChangeMySettings(MySettingsChange.Command command, CancellationToken cancellationToken)
    {
        await mediator.Send(command, cancellationToken);
        return NoContent();
    }
}
