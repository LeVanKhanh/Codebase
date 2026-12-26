# Data Accessor Design

**Scope:** TpdTemplate's own database: `IUnitOfWork`, `IRepository<T>`, `AppDbContext`, EF configuration,
migrations, transactions, optimistic concurrency, audit and change history.

**Open this document when the change reads or writes our database.** The use case around it is
[general-handler-design](../CodeFlow/general-handler-design.md). Data we do not own is
[external-services-design](external-services-design.md) and [storage-design](storage-design.md).

---

## 1. Responsibility

Domain declares *what* persistence it needs
([`IUnitOfWork`, `IRepository<T>`](../../../src/TpdTemplate.Domain/Persistence)). Infrastructure supplies
*how* ([`DataAccessor`](../../../src/TpdTemplate.Infrastructure/DataAccessor)). All repositories of one
`IUnitOfWork` share one scoped `AppDbContext`, which is what makes "several aggregates, one save" atomic.

> **The rule: a handler, a validator or a domain event handler injects `IUnitOfWork`, and nothing else, to
> reach our data.** `AppDbContext` is not visible from Application, and `Repository<T>` is internal.

---

## 2. Canonical code

### 2.1 Reading — project off `Entities`

From [`GetCategories.cs`](../../../src/TpdTemplate.Application/Features/Categories/Queries/GetCategories.cs):

```csharp
await unitOfWork.Category.Entities
    .OrderBy(c => c.Name)
    .Select(c => new Result(c.Id, c.Name, c.Description))
    .ToListAsync(cancellationToken);
```

A projection is not tracked and reads only the columns it names. Compose the whole query, execute it once.
Aggregates have no navigation to each other, so a join is a correlated sub-query:

```csharp
CategoryName = unitOfWork.Category.Entities.Where(c => c.Id == p.CategoryId).Select(c => c.Name).FirstOrDefault(),
```

### 2.2 Writing — load the aggregate, call a method, save once

From [`ProductPriceSchedule.cs`](../../../src/TpdTemplate.Application/Features/Products/Commands/ProductPriceSchedule.cs):

```csharp
Product product = await unitOfWork.Product.Entities
    .Include(p => p.Prices)
    .FirstOrDefaultAsync(p => p.Id == request.ProductId, cancellationToken)
    ?? throw ProductErrors.NotFound.NotFoundException(request.ProductId);

// The timeline rules are invariants of the aggregate, not of this use case.
product.SchedulePrice(Money.Of(request.Price, request.Currency), request.EffectiveFrom, clock.Today);
await unitOfWork.SaveChangesAsync(cancellationToken);
```

There is no `Update` method: a loaded entity is tracked, and saving writes what changed. `Include` the
children that an invariant reads.

### 2.3 Seeing soft-deleted rows

`Product` has a global filter (`HasQueryFilter(p => !p.Disabled)`). Opt out explicitly, and say why:

```csharp
// IgnoreQueryFilters: a deleted product still owns its SKU (unique index).
return !await unitOfWork.Product.Entities.IgnoreQueryFilters()
    .AnyAsync(p => p.Sku == normalized, cancellationToken);
```

### 2.4 Entity configuration

From [`ProductConfig.cs`](../../../src/TpdTemplate.Infrastructure/DataAccessor/Config/ProductConfig.cs):

```csharp
internal sealed class ProductConfig : AggregateRootConfig<Product>
{
    protected override void ConfigureEntity(EntityTypeBuilder<Product> builder)
    {
        builder.ToTable("Product");
        …
        builder.HasIndex(p => p.Sku).IsUnique();
        builder.HasQueryFilter(p => !p.Disabled);     // global soft-delete filter

        // A foreign key without a navigation: aggregates reference each other by id.
        builder.HasOne<Category>().WithMany().HasForeignKey(p => p.CategoryId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(p => p.Prices).WithOne().HasForeignKey(p => p.ProductId).OnDelete(DeleteBehavior.Cascade);
    }
}
```

`AggregateRootConfig<T>` maps what every root shares: key, audit columns, the `Version` concurrency token.
A child entity implements `IEntityTypeConfiguration<T>` and calls `builder.ConfigureAudit()`. A value object
is a `ComplexProperty`. Decimals are `(18, 2)` and dates are read back as UTC by convention in `AppDbContext`.

---

## 3. Naming and file mapping

| Element | File |
|---|---|
| aggregate root, child | `Domain/<Aggregate>/<Entity>.cs` |
| mapping | `Infrastructure/DataAccessor/Config/<Entity>Config.cs`; children in the file of their root |
| schema change | `Infrastructure/DataAccessor/Migrations/<timestamp>_<Name>.cs`, generated |
| development seed | [`DatabaseInitializer.cs`](../../../src/TpdTemplate.Infrastructure/DataAccessor/DatabaseInitializer.cs) |

### 3.1 Adding an entity end-to-end

1. The class in `Domain/<Aggregate>`: `AggregateRoot` for a root, `BaseEntity` for a child.
2. Its configuration in `DataAccessor/Config`. It is picked up by `ApplyConfigurationsFromAssembly`.
3. For a root only: a `DbSet` on `AppDbContext`, and an `IRepository<T>` property on `IUnitOfWork` and `UnitOfWork`.
4. A migration, in the same pull request as the code that needs it:
   ```bash
   dotnet ef migrations add <Name> --project src/TpdTemplate.Infrastructure --startup-project src/TpdTemplate.Api --output-dir DataAccessor/Migrations
   ```
5. Read the generated file. A rename is often generated as a drop and an add, which loses data.

**The schema is managed in this repository.** In development the API migrates its database at startup.
Deployed databases are migrated by the pipeline (a step to fill in, in
[`deploy-stage.yaml`](../../../.azuredevops/templates/deploy-stage.yaml)), never by the API: write migrations
that the version still running can live with. `dotnet tool restore` installs the pinned `dotnet-ef`.

---

## 4. `IRepository<T>` — the surface

```csharp
public interface IRepository<TEntity> where TEntity : AggregateRoot
{
    /// <summary>The query entry point. Compose the whole query, then execute it once.</summary>
    IQueryable<TEntity> Entities { get; }

    Task<bool> ExistAsync(Expression<Func<TEntity, bool>> predicate, CancellationToken cancellationToken);
    Task AddAsync(TEntity entity, CancellationToken cancellationToken);
    void Remove(TEntity entity);
}
```

- **Repositories exist for aggregate roots only**; the generic constraint enforces it. A child is reached
  through its root, so nobody can bypass the root's invariants or its `Version`.
- None of these methods save. `IUnitOfWork.SaveChangesAsync` does, once per use case.
- Exposing `IQueryable` is deliberate: each slice shapes its own query, and there is no pile of
  `GetByXAndY` methods.

---

## 5. Transactions

One `SaveChangesAsync` is already one transaction, across all aggregates. Open an explicit one **only when
saves must be interleaved**. `OrderPlace` needs it because the order number derives from the generated id:

```csharp
await using IUnitOfWorkTransaction transaction =
    await unitOfWork.BeginTransactionAsync(IsolationLevel.ReadCommitted, cancellationToken);
…
await unitOfWork.Order.AddAsync(order, cancellationToken);
await unitOfWork.SaveChangesAsync(cancellationToken);

order.AssignNumber();
await unitOfWork.SaveChangesAsync(cancellationToken);
await transaction.CommitAsync(cancellationToken);
```

- Disposing without a commit rolls back.
- Call external services **before** the transaction: never hold a lock during an HTTP call.
- `EnableRetryOnFailure` is **off on purpose**: it forbids explicit transactions unless each one is wrapped
  in an execution strategy. If you turn it on, wrap every `BeginTransactionAsync`.

### 5.1 Optimistic concurrency → 409

`Version` is the concurrency token of each root. When two requests load the same product and both save, the
second gets `AppConcurrencyException` (409) instead of overselling. The same exception is raised when a
unique index (SQL Server errors 2601 and 2627) stops two callers who both passed the uniqueness validation.
See [`UnitOfWork.cs`](../../../src/TpdTemplate.Infrastructure/DataAccessor/UnitOfWork.cs).

The token covers one request, from load to save. It is not exposed by the API, so it does not detect that a
user edited a form based on data read minutes earlier. For that, return `Version` and check it in the command.

---

## 6. What happens on save

`UnitOfWork.SaveChangesAsync` does two things before the write:

1. **Domain events** are dispatched, in rounds, until none is left. What handlers change is saved with what
   caused it. More than ten rounds is treated as a cycle and throws.
2. [`AuditSaveChangesInterceptor`](../../../src/TpdTemplate.Infrastructure/DataAccessor/AuditSaveChangesInterceptor.cs)
   stamps the audit fields, and adds an `EntityChangeHistory` row for each modified
   `ITrackingHistoryEntity`. The row is part of the same save, so a change and its trace cannot diverge.

What the history does **not** record: creations and hard deletions, changes of a value object such as
`Money`, and rows added to a child collection. `ExecuteUpdate`/`ExecuteDelete` and raw SQL bypass the
interceptor, the events and the concurrency token altogether.

---

## 7. Query practice

| Don't | Do |
|---|---|
| execute a query in a loop | load all the ids at once (`ids.Contains(p.Id)`), then a dictionary |
| load entities to return a DTO | project with `.Select(...)` |
| page without a unique last sort key | end with `.ThenBy(p => p.Id)`, or pages overlap |
| sort by a property name taken from the request | a closed list, as in `GetProductsPaged` |
| run two queries in parallel on one unit of work | one after the other: `DbContext` is not thread-safe |
| `Include` for a projection | nothing: EF Core writes the join |
| `SaveChangesAsync` in a domain event handler or a loop | one save, at the end of the use case |

---

## 8. Registration

[`DataAccessorDependencyInjection`](../../../src/TpdTemplate.Infrastructure/DataAccessor/DataAccessorDependencyInjection.cs),
called by `AddInfrastructure`:

```csharp
services.AddScoped<AuditSaveChangesInterceptor>();
services.AddScoped<DomainEventDispatcher>();
services.AddScoped<IUnitOfWork, UnitOfWork>();
```

The connection string is `ConnectionStrings:Default`. Nothing to register per entity.

## 9. Testing

Scenarios run the real `UnitOfWork`, interceptor and mapping over in-memory SQLite. SQLite does not prove
what is specific to SQL Server: the migrations, locking and isolation, collation, and the translation of a
unique index violation to 409. See [testing-design](testing-design.md).
