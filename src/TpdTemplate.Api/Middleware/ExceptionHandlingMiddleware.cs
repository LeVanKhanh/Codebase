using TpdTemplate.Application.Common.Exceptions;
using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Api.Middleware;

/// <summary>The only place where a failure becomes an HTTP response.</summary>
internal sealed class ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            logger.LogInformation("The client cancelled the request.");
            if (!context.Response.HasStarted) context.Response.StatusCode = StatusCodes.Status499ClientClosedRequest;
        }
        catch (Exception exception) when (!context.Response.HasStarted)
        {
            int status = GetStatusCode(exception);
            if (status >= StatusCodes.Status500InternalServerError) logger.LogError(exception, "Unhandled exception.");
            else logger.LogInformation("Request refused with {Status}: {Reason}", status, exception.Message);

            context.Response.StatusCode = status;
            await context.Response.WriteAsJsonAsync(ToBody(exception, status), CancellationToken.None);
        }
    }

    private static int GetStatusCode(Exception exception) => exception switch
    {
        BadRequestException => StatusCodes.Status400BadRequest,
        ForbiddenException => StatusCodes.Status403Forbidden,
        NotFoundException => StatusCodes.Status404NotFound,
        AppConcurrencyException => StatusCodes.Status409Conflict,
        ValidatorException or DomainException => StatusCodes.Status422UnprocessableEntity,
        ExternalServiceException => StatusCodes.Status502BadGateway,
        _ => StatusCodes.Status500InternalServerError
    };

    private static ErrorResponse ToBody(Exception exception, int status) => exception switch
    {
        ValidatorException e => new(e.Title, status, e.Message, e.Code, e.Errors, e.Diagnostic),
        CustomException e => new(e.Title, status, e.Message, e.Code),
        DomainException e => new("Validation Failure", status, e.Message, e.Code, new Dictionary<string, string[]> { [e.Code] = [e.Message] }),
        // The details are in the logs. They may name tables, hosts or users: never send them to the caller.
        _ => new("Server Error", status, "An unexpected error occurred.")
    };

    private sealed record ErrorResponse(
        string Title,
        int Status,
        string Detail,
        string? ErrorCode = null,
        IReadOnlyDictionary<string, string[]>? Errors = null,
        ValidationDiagnostic? Diagnostic = null);
}
