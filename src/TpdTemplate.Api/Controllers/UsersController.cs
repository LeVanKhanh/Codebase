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
}
