using Refit;

namespace TpdTemplate.Infrastructure.ExternalServices;

internal static class ExternalServiceHelper
{
    /// <summary>Unwraps a Refit response. Any failure, network included, becomes one exception type (HTTP 502).</summary>
    public static async Task<T> HandleResponse<T>(this Task<ApiResponse<T>> call, string service) where T : class
    {
        ApiResponse<T> response;
        try
        {
            response = await call;
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            throw new ExternalServiceException(service, "the call failed.", exception);
        }

        using (response)
        {
            if (response.IsSuccessStatusCode && response.Content is { } content) return content;
            throw new ExternalServiceException(service, $"answered {(int?)response.StatusCode}.", response.Error);
        }
    }
}
