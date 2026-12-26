namespace TpdTemplate.Application.Abstractions.Mediator;

public interface IMediator
{
    Task Send<TRequest>(TRequest request, CancellationToken cancellationToken = default) where TRequest : IRequest;

    Task<TResponse> Send<TResponse>(IRequest<TResponse> request, CancellationToken cancellationToken = default);

    Task Publish(INotification notification, CancellationToken cancellationToken = default);
}
