namespace TpdTemplate.Infrastructure.Mediator;

internal abstract class RequestProcessorBase
{
    public abstract Task Handle(IRequest request, IServiceProvider serviceProvider, CancellationToken cancellationToken);
}

internal abstract class RequestProcessorBase<TResponse>
{
    public abstract Task<TResponse> Handle(IRequest<TResponse> request, IServiceProvider serviceProvider, CancellationToken cancellationToken);
}

internal sealed class RequestProcessor<TRequest> : RequestProcessorBase where TRequest : IRequest
{
    public override Task Handle(IRequest request, IServiceProvider serviceProvider, CancellationToken cancellationToken)
    {
        Func<Task> pipeline = () => serviceProvider.GetRequiredService<IRequestHandler<TRequest>>()
            .Handle((TRequest)request, cancellationToken);

        // The first behavior registered ends up outermost.
        foreach (IPipelineBehavior<TRequest> behavior in serviceProvider.GetServices<IPipelineBehavior<TRequest>>().Reverse())
        {
            Func<Task> next = pipeline;
            pipeline = () => behavior.Handle((TRequest)request, next, cancellationToken);
        }
        return pipeline();
    }
}

internal sealed class RequestProcessor<TRequest, TResponse> : RequestProcessorBase<TResponse> where TRequest : IRequest<TResponse>
{
    public override Task<TResponse> Handle(IRequest<TResponse> request, IServiceProvider serviceProvider, CancellationToken cancellationToken)
    {
        Func<Task<TResponse>> pipeline = () => serviceProvider.GetRequiredService<IRequestHandler<TRequest, TResponse>>()
            .Handle((TRequest)request, cancellationToken);

        foreach (IPipelineBehavior<TRequest, TResponse> behavior in serviceProvider.GetServices<IPipelineBehavior<TRequest, TResponse>>().Reverse())
        {
            Func<Task<TResponse>> next = pipeline;
            pipeline = () => behavior.Handle((TRequest)request, next, cancellationToken);
        }
        return pipeline();
    }
}
