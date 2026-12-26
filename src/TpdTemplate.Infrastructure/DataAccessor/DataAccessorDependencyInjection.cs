namespace TpdTemplate.Infrastructure.DataAccessor;

internal static class DataAccessorDependencyInjection
{
    public const string ConnectionStringName = "Default";

    public static IServiceCollection AddDataAccessor(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddScoped<AuditSaveChangesInterceptor>();
        services.AddScoped<DomainEventDispatcher>();
        services.AddScoped<IUnitOfWork, UnitOfWork>();

        // EnableRetryOnFailure is off on purpose: it forbids explicit transactions unless each is wrapped in an execution strategy.
        services.AddDbContext<AppDbContext>((serviceProvider, options) => options
            .UseSqlServer(configuration.GetConnectionString(ConnectionStringName))
            .AddInterceptors(serviceProvider.GetRequiredService<AuditSaveChangesInterceptor>()));
        return services;
    }
}
