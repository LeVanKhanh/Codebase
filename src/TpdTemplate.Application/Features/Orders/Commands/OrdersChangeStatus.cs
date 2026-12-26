using TpdTemplate.Domain.Orders;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Orders.Commands;

/// <summary>Batch status change, all or nothing. Guards run in order: permitted, exists, eligible.</summary>
public static class OrdersChangeStatus
{
    public sealed record Command(IReadOnlyList<int> OrderIds, OrderStatus Status) : IRequest;

    public sealed class Validator : AbstractValidator<Command>
    {
        public Validator()
        {
            RuleFor(c => c.OrderIds).NotEmpty().WithMessage(CommonErrors.Required.Format(nameof(Command.OrderIds)));
            RuleFor(c => c.Status)
                .Must(s => s is OrderStatus.Confirmed or OrderStatus.Cancelled).WithMessage(OrderErrors.StatusNotAllowed.Message);
        }
    }

    public sealed class Handler(IUnitOfWork unitOfWork, ICurrentUser currentUser) : IRequestHandler<Command>
    {
        public async Task Handle(Command request, CancellationToken cancellationToken)
        {
            if (request.Status == OrderStatus.Confirmed && !currentUser.IsAdmin)
                throw OrderErrors.ConfirmForbidden.ForbiddenException();

            List<int> ids = request.OrderIds.Distinct().ToList();
            List<Order> orders = await VisibleOrders()
                .Include(o => o.Lines)
                .Where(o => ids.Contains(o.Id))
                .ToListAsync(cancellationToken);

            List<int> missing = ids.Except(orders.Select(o => o.Id)).ToList();
            if (missing.Count > 0) throw OrderErrors.NotFound.NotFoundException(string.Join(", ", missing));

            List<Order> ineligible = orders.Where(o => !o.CanChangeTo(request.Status)).ToList();
            if (ineligible.Count > 0)
                throw OrderErrors.NotEligible.ValidatorException(string.Join(", ", ineligible.Select(o => o.Number)), request.Status);

            // Cancelling raises OrderCancelledDomainEvent: the stock is given back in this same save.
            foreach (Order order in orders) order.ChangeStatus(request.Status);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }

        /// <summary>Someone else's order is "not found", so that its existence does not leak.</summary>
        private IQueryable<Order> VisibleOrders()
        {
            if (currentUser.IsAdmin) return unitOfWork.Order.Entities;

            string externalId = currentUser.Id;
            return unitOfWork.Order.Entities.Where(o =>
                unitOfWork.Customer.Entities.Any(c => c.Id == o.CustomerId && c.ExternalId == externalId));
        }
    }
}
