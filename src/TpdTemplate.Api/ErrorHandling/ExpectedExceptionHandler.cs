using Microsoft.AspNetCore.Diagnostics;
using TpdTemplate.Application.Common.Exceptions;
using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Api.ErrorHandling;

/// <summary>
/// The only place where an expected failure becomes an HTTP response. Anything else is a bug: returning false lets
/// ASP.NET Core log it as an error and answer a 500 that reveals nothing.
/// </summary>
internal sealed class ExpectedExceptionHandler(ILogger<ExpectedExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (ToProblem(exception) is not { } problem) return false;

        if (problem.Status >= StatusCodes.Status500InternalServerError) logger.LogError(exception, "A system we depend on failed.");
        else logger.LogInformation("Request refused with {Status}: {Reason}", problem.Status, exception.Message);

        await TypedResults.Problem(problem).ExecuteAsync(httpContext);
        return true;
    }

    private static ProblemDetails? ToProblem(Exception exception) => exception switch
    {
        ForbiddenException e => Problem(StatusCodes.Status403Forbidden, "Not Authorized", e, e.Code),
        NotFoundException e => Problem(StatusCodes.Status404NotFound, "Not Found", e, e.Code),
        AppConcurrencyException e => Problem(StatusCodes.Status409Conflict, "Conflict", e, e.Code),
        ValidatorException e => Problem(StatusCodes.Status422UnprocessableEntity, "Validation Failure", e, e.Code, e.Errors, e.Diagnostic),
        DomainException e => Problem(StatusCodes.Status422UnprocessableEntity, "Validation Failure", e, e.Code,
            new Dictionary<string, string[]> { [e.Code] = [e.Message] }),
        ExternalServiceException e => Problem(StatusCodes.Status502BadGateway, "Bad Gateway", e, e.Code),
        _ => null
    };

    private static ProblemDetails Problem(
        int status,
        string title,
        Exception exception,
        string? code,
        IReadOnlyDictionary<string, string[]>? errors = null,
        ValidationDiagnostic? diagnostic = null) => new()
    {
        Status = status,
        Title = title,
        Detail = exception.Message,
        Extensions = { ["errorCode"] = code, ["errors"] = errors, ["diagnostic"] = diagnostic }
    };
}
