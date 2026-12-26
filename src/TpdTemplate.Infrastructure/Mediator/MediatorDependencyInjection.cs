using System.Reflection;
using TpdTemplate.Application.Common.Behaviors;

namespace TpdTemplate.Infrastructure.Mediator;

internal static class MediatorDependencyInjection
{
    public static IServiceCollection AddMediator(this IServiceCollection services, params Assembly[] assemblies)
    {
        Type[] handlerTypes = [typeof(IRequestHandler<>), typeof(IRequestHandler<,>), typeof(INotificationHandler<>), typeof(IDomainEventHandler<>)];
        foreach (Type handlerType in handlerTypes)
        {
            services.Scan(scan => scan
                .FromAssemblies(assemblies)
                .AddClasses(classes => classes.AssignableTo(handlerType))
                .AsImplementedInterfaces(i => i.IsGenericType && i.GetGenericTypeDefinition() == handlerType)
                .WithTransientLifetime());
        }

        services.AddTransient(typeof(IPipelineBehavior<>), typeof(ValidationBehavior<>));
        services.AddTransient(typeof(IPipelineBehavior<,>), typeof(ValidationBehavior<,>));
        services.AddScoped<IMediator, Mediator>();
        return services;
    }
}
