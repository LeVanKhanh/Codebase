namespace TpdTemplate.Domain.Primitives;

/// <summary>
/// Something that happened inside an aggregate and that another aggregate must react to
/// <b>in the same transaction</b>. For side effects after the commit (e-mail, ...) use a notification.
/// </summary>
public interface IDomainEvent;
