using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TpdTemplate.Domain.Categories;

namespace TpdTemplate.Infrastructure.DataAccessor.Config;

internal sealed class CategoryConfig : AggregateRootConfig<Category>
{
    protected override void ConfigureEntity(EntityTypeBuilder<Category> builder)
    {
        builder.ToTable("Category");
        builder.Property(c => c.Name).HasMaxLength(Category.NameMaxLength);
        builder.Property(c => c.Description).HasMaxLength(200);
        builder.HasIndex(c => c.Name).IsUnique();
    }
}
