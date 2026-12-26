using TpdTemplate.Application.Features.Customers.Commands;
using TpdTemplate.Application.Features.Customers.Queries;

namespace TpdTemplate.Api.Controllers;

[ApiController, ApiVersion(1)]
[Route("api/v{version:apiVersion}/customers")]
public sealed class CustomersController(IMediator mediator) : ControllerBase
{
    [HttpGet("me")]
    public Task<GetMyCustomer.Result> GetMine(CancellationToken cancellationToken) =>
        mediator.Send(new GetMyCustomer.Query(), cancellationToken);

    [HttpPost("me")]
    [ProducesResponseType<CustomerRegister.Result>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Register(CustomerRegister.Command command, CancellationToken cancellationToken) =>
        CreatedAtAction(nameof(GetMine), await mediator.Send(command, cancellationToken));
}
