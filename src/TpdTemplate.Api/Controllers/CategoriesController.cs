using TpdTemplate.Application.Features.Categories.Commands;
using TpdTemplate.Application.Features.Categories.Queries;

namespace TpdTemplate.Api.Controllers;

[ApiController, ApiVersion(1)]
[Route("api/v{version:apiVersion}/categories")]
public sealed class CategoriesController(IMediator mediator) : ControllerBase
{
    // Open to everybody: a visitor reads the menu before signing in (MAINT:BR1).
    [HttpGet, AllowAnonymous]
    public Task<IReadOnlyList<GetCategories.Result>> GetAll(CancellationToken cancellationToken) =>
        mediator.Send(new GetCategories.Query(), cancellationToken);

    [HttpPost, Authorize(Policy = Policies.Admin)]
    [ProducesResponseType<CategoryAdd.Result>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Add(CategoryAdd.Command command, CancellationToken cancellationToken) =>
        StatusCode(StatusCodes.Status201Created, await mediator.Send(command, cancellationToken));
}
