namespace TpdTemplate.Application.Abstractions.Mediator;

public interface IPipelineBehavior<in TRequest> where TRequest : IRequest
{
    Task Handle(TRequest request, Func<Task> next, CancellationToken cancellationToken);
}

public interface IPipelineBehavior<in TRequest, TResponse> where TRequest : IRequest<TResponse>
{
    Task<TResponse> Handle(TRequest request, Func<Task<TResponse>> next, CancellationToken cancellationToken);
}
