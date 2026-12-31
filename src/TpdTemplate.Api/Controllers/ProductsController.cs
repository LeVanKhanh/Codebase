using TpdTemplate.Application.Features.Products.Commands;
using TpdTemplate.Application.Features.Products.Queries;

namespace TpdTemplate.Api.Controllers;

[ApiController, ApiVersion(1)]
[Route("api/v{version:apiVersion}/products")]
public sealed class ProductsController(IMediator mediator) : ControllerBase
{
    // Open to everybody: a visitor reads the menu before signing in (MAINT:BR1).
    [HttpGet, AllowAnonymous]
    public Task<PagedResponse<GetProductsPaged.Result>> GetPaged([FromQuery] GetProductsPaged.Query query, CancellationToken cancellationToken) =>
        mediator.Send(query, cancellationToken);

    [HttpGet("{id:int}")]
    public Task<GetProductById.Result> GetById(int id, CancellationToken cancellationToken) =>
        mediator.Send(new GetProductById.Query(id), cancellationToken);

    [HttpPost, Authorize(Policy = Policies.Admin)]
    [ProducesResponseType<ProductAdd.Result>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Add(ProductAdd.Command command, CancellationToken cancellationToken)
    {
        ProductAdd.Result result = await mediator.Send(command, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = result.ProductId }, result);
    }

    [HttpPut("{id:int}"), Authorize(Policy = Policies.Admin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Update(int id, UpdateBody body, CancellationToken cancellationToken)
    {
        await mediator.Send(new ProductUpdate.Command(id, body.Name, body.CategoryId, body.Description, body.Picture), cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:int}"), Authorize(Policy = Policies.Admin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await mediator.Send(new ProductDelete.Command(id), cancellationToken);
        return NoContent();
    }

    [HttpPost("{id:int}/prices"), Authorize(Policy = Policies.Admin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> SchedulePrice(int id, PriceBody body, CancellationToken cancellationToken)
    {
        await mediator.Send(new ProductPriceSchedule.Command(id, body.Price, body.Currency, body.EffectiveFrom), cancellationToken);
        return NoContent();
    }

    [HttpPost("{id:int}/stock-adjustments"), Authorize(Policy = Policies.Admin)]
    public Task<ProductStockAdjust.Result> AdjustStock(int id, StockAdjustmentBody body, CancellationToken cancellationToken) =>
        mediator.Send(new ProductStockAdjust.Command(id, body.Quantity), cancellationToken);

    /// <summary>The id comes from the route only: a body type without it leaves no second value to disagree.</summary>
    public sealed record UpdateBody(string Name, int CategoryId, string? Description = null, string? Picture = null);

    public sealed record PriceBody(decimal Price, string Currency, DateOnly EffectiveFrom);

    public sealed record StockAdjustmentBody(int Quantity);
}
