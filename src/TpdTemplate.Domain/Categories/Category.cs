using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Domain.Categories;

public sealed class Category : AggregateRoot
{
    public const int NameMaxLength = 64;

    private Category() { }     // EF Core

    public string Name { get; private set; } = string.Empty;
    public string? Description { get; private set; }

    public static Category Create(string name, string? description) => new()
    {
        Name = name.Trim(),
        Description = description?.Trim()
    };
}
