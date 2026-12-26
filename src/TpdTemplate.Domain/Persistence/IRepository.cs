using System.Linq.Expressions;
using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Domain.Persistence;

/// <summary>None of these methods save: <see cref="IUnitOfWork.SaveChangesAsync"/> does, once per use case.</summary>
public interface IRepository<TEntity> where TEntity : AggregateRoot
{
    /// <summary>The query entry point. Compose the whole query, then execute it once.</summary>
    IQueryable<TEntity> Entities { get; }

    Task<bool> ExistAsync(Expression<Func<TEntity, bool>> predicate, CancellationToken cancellationToken);
    Task AddAsync(TEntity entity, CancellationToken cancellationToken);
    void Remove(TEntity entity);
}
