using TpdTemplate.Application.Features.Settings.Commands;
using TpdTemplate.Application.Features.Settings.Queries;

namespace TpdTemplate.Api.Controllers;

[ApiController, ApiVersion(1)]
[Route("api/v{version:apiVersion}/site-settings")]
public sealed class SiteSettingsController(IMediator mediator) : ControllerBase
{
    // Open to everybody: the site needs them before anybody signs in (DEFAULTS:BR5).
    [HttpGet, AllowAnonymous]
    public Task<GetSiteSettings.Result> Get(CancellationToken cancellationToken) =>
        mediator.Send(new GetSiteSettings.Query(), cancellationToken);

    /// <summary>A setting that is left out is not changed.</summary>
    [HttpPatch, Authorize(Policy = Policies.Admin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Change(SiteSettingsChange.Command command, CancellationToken cancellationToken)
    {
        await mediator.Send(command, cancellationToken);
        return NoContent();
    }
}
