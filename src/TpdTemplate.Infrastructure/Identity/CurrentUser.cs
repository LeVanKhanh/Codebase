using System.Security.Claims;
using Microsoft.AspNetCore.Http;

namespace TpdTemplate.Infrastructure.Identity;

internal sealed class CurrentUser(IHttpContextAccessor httpContextAccessor) : ICurrentUser
{
    public const string SystemId = "system";

    private ClaimsPrincipal? Principal => httpContextAccessor.HttpContext?.User;

    public string Id => Principal?.FindFirstValue(ClaimTypes.NameIdentifier) ?? SystemId;
    public string? Email => Principal?.FindFirstValue(ClaimTypes.Email);
    public string? Name => Principal?.FindFirstValue(ClaimTypes.Name);
    public bool IsAuthenticated => Principal?.Identity?.IsAuthenticated ?? false;
    public bool IsAdmin => Principal?.IsInRole(Roles.Admin) ?? false;
}
