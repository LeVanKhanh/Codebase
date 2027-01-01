using System.Data;
using TpdTemplate.Domain.Categories;
using TpdTemplate.Domain.Customers;
using TpdTemplate.Domain.Orders;
using TpdTemplate.Domain.Products;
using TpdTemplate.Domain.Settings;

namespace TpdTemplate.Domain.Persistence;

/// <summary>The only data dependency a handler injects.</summary>
public interface IUnitOfWork
{
    IRepository<Category> Category { get; }
    IRepository<Product> Product { get; }
    IRepository<Customer> Customer { get; }
    IRepository<Order> Order { get; }
    IRepository<SiteSettings> SiteSettings { get; }
    IRepository<UserSettings> UserSettings { get; }

    /// <summary>Dispatches pending domain events, then writes everything atomically.</summary>
    Task SaveChangesAsync(CancellationToken cancellationToken);

    /// <summary>Only when saves must be interleaved. A single save is already one transaction.</summary>
    Task<IUnitOfWorkTransaction> BeginTransactionAsync(IsolationLevel isolationLevel, CancellationToken cancellationToken);
}

/// <summary>Disposing without a commit rolls back.</summary>
public interface IUnitOfWorkTransaction : IAsyncDisposable
{
    Task CommitAsync(CancellationToken cancellationToken);
}
