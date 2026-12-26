namespace TpdTemplate.Application.Features.Orders.Notifications;

/// <summary>Post-commit side effect: runs in the background, in its own scope. A failure is logged and never undoes the order.</summary>
public static class OrderPlaced
{
    public sealed class Notification : HostedServiceNotification
    {
        public required int OrderId { get; init; }
    }

    public sealed class NotificationHandler(IUnitOfWork unitOfWork, IEmailSender emailSender, ILogger<NotificationHandler> logger)
        : INotificationHandler<Notification>
    {
        public async Task Handle(Notification notification, CancellationToken cancellationToken)
        {
            var order = await unitOfWork.Order.Entities
                .Where(o => o.Id == notification.OrderId)
                .Select(o => new
                {
                    o.Number,
                    Amount = o.Total.Amount,
                    Currency = o.Total.Currency,
                    Email = unitOfWork.Customer.Entities.Where(c => c.Id == o.CustomerId).Select(c => c.Email).First()
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (order is null)
            {
                logger.LogWarning("Order {OrderId} no longer exists: no confirmation sent.", notification.OrderId);
                return;
            }

            await emailSender.SendAsync(
                new EmailMessage(order.Email, $"Order {order.Number}", $"We received your order. Total: {order.Amount:0.00} {order.Currency}."),
                cancellationToken);
        }
    }
}
