using Microsoft.Extensions.DependencyInjection;

namespace TpdTemplate.Application;

public static class Setup
{
    /// <summary>
    /// Handlers are discovered by <c>AddInfrastructure</c>'s mediator scan and validators here:
    /// a new use case needs no registration line.
    /// </summary>
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddValidatorsFromAssembly(typeof(Setup).Assembly, ServiceLifetime.Transient);
        return services;
    }
}
