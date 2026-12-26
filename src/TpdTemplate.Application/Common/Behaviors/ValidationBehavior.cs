using FluentValidation.Results;

namespace TpdTemplate.Application.Common.Behaviors;

/// <summary>Runs every validator of the request immediately before its handler.</summary>
public sealed class ValidationBehavior<TRequest>(IEnumerable<IValidator<TRequest>> validators)
    : IPipelineBehavior<TRequest> where TRequest : IRequest
{
    public async Task Handle(TRequest request, Func<Task> next, CancellationToken cancellationToken)
    {
        await RequestValidation.ValidateAsync(validators, request, cancellationToken);
        await next();
    }
}

public sealed class ValidationBehavior<TRequest, TResponse>(IEnumerable<IValidator<TRequest>> validators)
    : IPipelineBehavior<TRequest, TResponse> where TRequest : IRequest<TResponse>
{
    public async Task<TResponse> Handle(TRequest request, Func<Task<TResponse>> next, CancellationToken cancellationToken)
    {
        await RequestValidation.ValidateAsync(validators, request, cancellationToken);
        return await next();
    }
}

internal static class RequestValidation
{
    public static async Task ValidateAsync<TRequest>(
        IEnumerable<IValidator<TRequest>> validators, TRequest request, CancellationToken cancellationToken)
    {
        var failures = new List<ValidationFailure>();

        // One after the other on purpose: validators share the scoped DbContext, which is not thread-safe.
        foreach (IValidator<TRequest> validator in validators)
            failures.AddRange((await validator.ValidateAsync(request, cancellationToken)).Errors);

        if (failures.Count == 0) return;

        throw new ValidatorException(failures
            .GroupBy(f => f.PropertyName, f => f.ErrorMessage)
            .ToDictionary(g => g.Key, g => g.Distinct().ToArray()));
    }
}
