using System.Collections.Concurrent;

namespace TpdTemplate.Infrastructure.Mediator;

/// <summary>
/// In-house mediator: the runtime type of the request selects a processor, which folds the pipeline around the handler.
/// </summary>
internal sealed class Mediator(IServiceProvider serviceProvider) : IMediator
{
    private static readonly ConcurrentDictionary<Type, object> s_processors = new();

    public Task Send<TRequest>(TRequest request, CancellationToken cancellationToken = default) where TRequest : IRequest
    {
        var processor = (RequestProcessorBase)GetProcessor(request.GetType(), typeof(RequestProcessor<>), request.GetType());
        return processor.Handle(request, serviceProvider, cancellationToken);
    }

    public Task<TResponse> Send<TResponse>(IRequest<TResponse> request, CancellationToken cancellationToken = default)
    {
        var processor = (RequestProcessorBase<TResponse>)GetProcessor(
            request.GetType(), typeof(RequestProcessor<,>), request.GetType(), typeof(TResponse));
        return processor.Handle(request, serviceProvider, cancellationToken);
    }

    public Task Publish(INotification notification, CancellationToken cancellationToken = default)
    {
        var processor = (NotificationProcessorBase)GetProcessor(
            notification.GetType(), typeof(NotificationProcessor<>), notification.GetType());
        return processor.Handle(notification, serviceProvider, cancellationToken);
    }

    private static object GetProcessor(Type messageType, Type openProcessorType, params Type[] typeArguments) =>
        s_processors.GetOrAdd(messageType, _ => Activator.CreateInstance(openProcessorType.MakeGenericType(typeArguments))!);
}
