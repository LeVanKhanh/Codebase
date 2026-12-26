using TpdTemplate.Infrastructure.DataAccessor;
using TpdTemplate.Infrastructure.ExternalServices;
using TpdTemplate.Infrastructure.Identity;
using TpdTemplate.Infrastructure.Mediator;
using TpdTemplate.Infrastructure.Notifications;
using TpdTemplate.Infrastructure.Services;
using TpdTemplate.Infrastructure.Storage;

namespace TpdTemplate.Infrastructure;

public static class Setup
{
    /// <summary>For the telemetry setup of the host.</summary>
    public const string NotificationsActivitySource = PublishNotificationHostedService.ActivitySourceName;

    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddMediator(typeof(Application.Setup).Assembly);
        services.AddDataAccessor(configuration);
        services.AddExternalServices(configuration);
        services.AddStorage();
        services.AddNotifications();
        services.AddIdentity(configuration);

        services.AddSingleton(TimeProvider.System);
        services.AddSingleton<IDateTimeProvider, SystemDateTimeProvider>();
        services.AddSingleton<ISpreadsheetWriter, ClosedXmlSpreadsheetWriter>();
        services.AddScoped<IEmailSender, LoggingEmailSender>();
        return services;
    }
}
