using System.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore.Storage;
using TpdTemplate.Domain.Categories;
using TpdTemplate.Domain.Customers;
using TpdTemplate.Domain.Orders;
using TpdTemplate.Domain.Products;
using TpdTemplate.Domain.Settings;

namespace TpdTemplate.Infrastructure.DataAccessor;

internal sealed class UnitOfWork(AppDbContext context, DomainEventDispatcher domainEventDispatcher) : IUnitOfWork
{
    private const int MaxDispatchRounds = 10;

    public IRepository<Category> Category => field ??= new Repository<Category>(context);
    public IRepository<Product> Product => field ??= new Repository<Product>(context);
    public IRepository<Customer> Customer => field ??= new Repository<Customer>(context);
    public IRepository<Order> Order => field ??= new Repository<Order>(context);
    public IRepository<SiteSettings> SiteSettings => field ??= new Repository<SiteSettings>(context);
    public IRepository<UserSettings> UserSettings => field ??= new Repository<UserSettings>(context);

    public async Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        await DispatchDomainEventsAsync(cancellationToken);
        try
        {
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            throw new AppConcurrencyException(exception);
        }
        // Two callers passed the same uniqueness validation; the unique index stopped the second one.
        catch (DbUpdateException exception) when (exception.InnerException is SqlException { Number: 2601 or 2627 })
        {
            throw new AppConcurrencyException(exception);
        }
    }

    public async Task<IUnitOfWorkTransaction> BeginTransactionAsync(IsolationLevel isolationLevel, CancellationToken cancellationToken) =>
        new UnitOfWorkTransaction(await context.Database.BeginTransactionAsync(isolationLevel, cancellationToken));

    /// <summary>A handler may change other aggregates, which may raise events in turn: loop until none is left.</summary>
    private async Task DispatchDomainEventsAsync(CancellationToken cancellationToken)
    {
        for (int round = 0; round < MaxDispatchRounds; round++)
        {
            List<AggregateRoot> sources = context.ChangeTracker.Entries<AggregateRoot>()
                .Select(e => e.Entity).Where(e => e.DomainEvents.Count > 0).ToList();
            if (sources.Count == 0) return;

            List<IDomainEvent> domainEvents = sources.SelectMany(s => s.DomainEvents).ToList();
            sources.ForEach(s => s.ClearDomainEvents());
            foreach (IDomainEvent domainEvent in domainEvents)
                await domainEventDispatcher.DispatchAsync(domainEvent, cancellationToken);
        }
        throw new InvalidOperationException("Domain event handlers keep raising events: there is a cycle.");
    }

    private sealed class UnitOfWorkTransaction(IDbContextTransaction transaction) : IUnitOfWorkTransaction
    {
        public Task CommitAsync(CancellationToken cancellationToken) => transaction.CommitAsync(cancellationToken);
        public ValueTask DisposeAsync() => transaction.DisposeAsync();
    }
}
