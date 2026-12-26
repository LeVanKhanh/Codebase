using System.Linq.Expressions;

namespace TpdTemplate.Infrastructure.DataAccessor;

internal sealed class Repository<TEntity>(AppDbContext context) : IRepository<TEntity> where TEntity : AggregateRoot
{
    public IQueryable<TEntity> Entities => context.Set<TEntity>();

    public Task<bool> ExistAsync(Expression<Func<TEntity, bool>> predicate, CancellationToken cancellationToken) =>
        Entities.AnyAsync(predicate, cancellationToken);

    public async Task AddAsync(TEntity entity, CancellationToken cancellationToken) =>
        await context.Set<TEntity>().AddAsync(entity, cancellationToken);

    public void Remove(TEntity entity) => context.Set<TEntity>().Remove(entity);
}
