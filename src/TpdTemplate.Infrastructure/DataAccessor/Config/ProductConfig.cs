using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TpdTemplate.Domain.Categories;
using TpdTemplate.Domain.Products;

namespace TpdTemplate.Infrastructure.DataAccessor.Config;

internal sealed class ProductConfig : AggregateRootConfig<Product>
{
    protected override void ConfigureEntity(EntityTypeBuilder<Product> builder)
    {
        builder.ToTable("Product");
        builder.Property(p => p.Sku).HasMaxLength(Product.SkuMaxLength);
        builder.Property(p => p.Name).HasMaxLength(Product.NameMaxLength);
        builder.Property(p => p.Description).HasMaxLength(Product.DescriptionMaxLength);
        builder.Property(p => p.Picture).HasMaxLength(Product.PictureMaxLength);
        // The three texts in it, and what separates them.
        builder.Property(p => p.SearchText)
            .HasMaxLength(Product.NameMaxLength + Product.DescriptionMaxLength + Product.SkuMaxLength + 2);
        builder.HasIndex(p => p.Sku).IsUnique();
        builder.HasQueryFilter(p => !p.Disabled);     // global soft-delete filter

        // A foreign key without a navigation: aggregates reference each other by id.
        builder.HasOne<Category>().WithMany().HasForeignKey(p => p.CategoryId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(p => p.Prices).WithOne().HasForeignKey(p => p.ProductId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class ProductPriceConfig : IEntityTypeConfiguration<ProductPrice>
{
    public void Configure(EntityTypeBuilder<ProductPrice> builder)
    {
        builder.ToTable("ProductPrice");
        builder.ConfigureAudit();
        builder.HasIndex(p => new { p.ProductId, p.EffectiveFrom }).IsUnique();
        builder.ComplexProperty(p => p.Price, price =>
        {
            price.Property(m => m.Amount).HasColumnName("Amount");
            price.Property(m => m.Currency).HasColumnName("Currency").HasMaxLength(3);
        });
    }
}
