using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection.Extensions;
using TpdTemplate.Application.Abstractions.Email;
using TpdTemplate.Application.Abstractions.ExternalServices;
using TpdTemplate.Application.Abstractions.Identity;
using TpdTemplate.Application.Abstractions.Mediator;
using TpdTemplate.Application.Abstractions.Notifications;
using TpdTemplate.Application.Abstractions.Storage;
using TpdTemplate.Application.Abstractions.Time;
using TpdTemplate.Domain.Categories;
using TpdTemplate.Domain.Enums;
using TpdTemplate.Domain.Persistence;
using TpdTemplate.Domain.Products;
using TpdTemplate.Infrastructure;
using TpdTemplate.Infrastructure.DataAccessor;

namespace TpdTemplate.Application.Tests.Support;

/// <summary>
/// The application as it really is wired, for one scenario: real mediator, validators, unit of work and EF mapping over a
/// private in-memory SQLite database. Only the edges are faked. Reqnroll creates and disposes one instance per scenario.
/// </summary>
public class ScenarioContextBase : IDisposable
{
    // The database lives as long as this connection is open.
    private readonly SqliteConnection _connection = new("DataSource=:memory:");
    private readonly ServiceProvider _serviceProvider;

    public ScenarioContextBase()
    {
        _connection.Open();

        var services = new ServiceCollection();
        services.AddLogging();
        services.AddApplication();
        services.AddInfrastructure(new ConfigurationBuilder().Build());

        services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
        services.AddDbContext<AppDbContext>((serviceProvider, options) => options
            .UseSqlite(_connection)
            .AddInterceptors(serviceProvider.GetRequiredService<AuditSaveChangesInterceptor>()));

        services.Replace(ServiceDescriptor.Singleton<ICurrentUser>(CurrentUser));
        services.Replace(ServiceDescriptor.Singleton<IDateTimeProvider>(Clock));
        services.Replace(ServiceDescriptor.Singleton<INotificationService>(Notifications));
        services.Replace(ServiceDescriptor.Singleton<IEmailSender>(Emails));
        services.Replace(ServiceDescriptor.Singleton<IExternalServiceProvider>(External));
        services.Replace(ServiceDescriptor.Singleton<IStorageServiceProvider>(External));

        _serviceProvider = services.BuildServiceProvider(validateScopes: true);
        Query(context => context.Database.EnsureCreated());
    }

    public FakeCurrentUser CurrentUser { get; } = new();
    public FakeClock Clock { get; } = new();
    public FakeNotificationService Notifications { get; } = new();
    public FakeEmailSender Emails { get; } = new();
    public FakeExternalServices External { get; } = new();

    /// <summary>What the last <see cref="TrySend"/> threw, or null.</summary>
    public Exception? Error { get; private set; }

    /// <summary>Sends in a new scope, like one HTTP request: nothing tracked leaks from one call to the next.</summary>
    public async Task<TResponse> Send<TResponse>(IRequest<TResponse> request)
    {
        await using AsyncServiceScope scope = _serviceProvider.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<IMediator>().Send(request);
    }

    public async Task Send(IRequest request)
    {
        await using AsyncServiceScope scope = _serviceProvider.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<IMediator>().Send(request);
    }

    public Task TrySend<TResponse>(IRequest<TResponse> request, Action<TResponse>? onSuccess = null) =>
        Catch(async () =>
        {
            TResponse response = await Send(request);
            onSuccess?.Invoke(response);
        });

    public Task TrySend(IRequest request) => Catch(() => Send(request));

    /// <summary>What the background service does with the queue.</summary>
    public async Task RunPublishedNotifications()
    {
        foreach (HostedServiceNotification notification in Notifications.Published)
        {
            await using AsyncServiceScope scope = _serviceProvider.CreateAsyncScope();
            await scope.ServiceProvider.GetRequiredService<IMediator>().Publish(notification);
        }
    }

    /// <summary>Reads or seeds the database directly, on a context of its own.</summary>
    public TResult Query<TResult>(Func<AppDbContext, TResult> query)
    {
        using IServiceScope scope = _serviceProvider.CreateScope();
        return query(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    public void SeedProduct(
        string sku, int stock, decimal price, string currency, string? name = null, string? description = null, DateOnly? priceFrom = null) =>
        Query(context =>
        {
            Category category = context.Categories.FirstOrDefault() ?? context.Add(Category.Create("Books", null)).Entity;
            context.SaveChanges();
            context.Add(Domain.Products.Product.Create(
                sku, name ?? $"Product {sku}", category.Id, stock, Money.Of(price, currency), priceFrom ?? Clock.UtcNow.ToDateOnly(), description));
            return context.SaveChanges();
        });

    public Product Product(string sku) =>
        Query(context => context.Products.IgnoreQueryFilters().Include(p => p.Prices).Single(p => p.Sku == sku));

    /// <summary>Two scopes load the same product, then both save: the second must be refused.</summary>
    public Task ChangeStockConcurrently(string sku) => Catch(async () =>
    {
        await using AsyncServiceScope first = _serviceProvider.CreateAsyncScope();
        await using AsyncServiceScope second = _serviceProvider.CreateAsyncScope();
        foreach (AsyncServiceScope scope in new[] { first, second })
            (await UnitOfWorkOf(scope).Product.Entities.SingleAsync(p => p.Sku == sku)).Restock(1);
        await UnitOfWorkOf(first).SaveChangesAsync(CancellationToken.None);
        await UnitOfWorkOf(second).SaveChangesAsync(CancellationToken.None);

        static IUnitOfWork UnitOfWorkOf(AsyncServiceScope scope) => scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
    });

    /// <summary>Someone loads the product, <paramref name="meanwhile"/> saves its own change of it, then the first one saves.</summary>
    public Task ChangeStockWhile(string sku, Func<Task> meanwhile) =>
        ChangeWhile(unitOfWork => unitOfWork.Product.Entities.Where(p => p.Sku == sku), product => product.Restock(1), meanwhile);

    /// <summary>The same for the site settings: the first one saves dark.</summary>
    public Task ChangeSiteSettingsWhile(Func<Task> meanwhile) =>
        ChangeWhile(unitOfWork => unitOfWork.SiteSettings.Entities, settings => settings.Change(null, Appearance.Dark, null), meanwhile);

    /// <summary>The same for the settings of the only user who has some: the first one saves dark.</summary>
    public Task ChangeUserSettingsWhile(Func<Task> meanwhile) =>
        ChangeWhile(unitOfWork => unitOfWork.UserSettings.Entities, settings => settings.Change(null, UserAppearance.Dark, null), meanwhile);

    public void Dispose()
    {
        _serviceProvider.Dispose();
        _connection.Dispose();
        GC.SuppressFinalize(this);
    }

    private Task ChangeWhile<TEntity>(Func<IUnitOfWork, IQueryable<TEntity>> load, Action<TEntity> change, Func<Task> meanwhile) => Catch(async () =>
    {
        await using AsyncServiceScope scope = _serviceProvider.CreateAsyncScope();
        IUnitOfWork unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
        TEntity entity = await load(unitOfWork).SingleAsync();
        await meanwhile();
        change(entity);
        await unitOfWork.SaveChangesAsync(CancellationToken.None);
    });

    private async Task Catch(Func<Task> action)
    {
        Error = null;
        try
        {
            await action();
        }
        catch (Exception exception)
        {
            Error = exception;
        }
    }
}

internal static class DateExtensions
{
    public static DateOnly ToDateOnly(this DateTime value) => DateOnly.FromDateTime(value);
}
