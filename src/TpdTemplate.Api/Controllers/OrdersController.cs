using TpdTemplate.Application.Features.Orders.Commands;
using TpdTemplate.Application.Features.Orders.Queries;

namespace TpdTemplate.Api.Controllers;

[ApiController, ApiVersion(1)]
[Route("api/v{version:apiVersion}/orders")]
public sealed class OrdersController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public Task<PagedResponse<GetMyOrdersPaged.Result>> GetMine([FromQuery] GetMyOrdersPaged.Query query, CancellationToken cancellationToken) =>
        mediator.Send(query, cancellationToken);

    [HttpGet("{id:int}")]
    public Task<GetOrderById.Result> GetById(int id, CancellationToken cancellationToken) =>
        mediator.Send(new GetOrderById.Query(id), cancellationToken);

    [HttpPost]
    [ProducesResponseType<OrderPlace.Result>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Place(OrderPlace.Command command, CancellationToken cancellationToken)
    {
        OrderPlace.Result result = await mediator.Send(command, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = result.OrderId }, result);
    }

    /// <summary>Confirming is for administrators; cancelling is for the owner too. The handler decides, per target status.</summary>
    [HttpPatch("status")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ChangeStatus(OrdersChangeStatus.Command command, CancellationToken cancellationToken)
    {
        await mediator.Send(command, cancellationToken);
        return NoContent();
    }

    [HttpGet("export"), Authorize(Policy = Policies.Admin)]
    public async Task<IActionResult> Export([FromQuery] DateOnly from, [FromQuery] DateOnly to, CancellationToken cancellationToken)
    {
        ExportOrders.Result file = await mediator.Send(new ExportOrders.Query(from, to), cancellationToken);
        return File(file.Content, file.ContentType, file.FileName);
    }
}
