using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TpdTemplate.Domain.Customers;
using TpdTemplate.Domain.Orders;
using TpdTemplate.Domain.Products;

namespace TpdTemplate.Infrastructure.DataAccessor.Config;

internal sealed class OrderConfig : AggregateRootConfig<Order>
{
    protected override void ConfigureEntity(EntityTypeBuilder<Order> builder)
    {
        builder.ToTable("Order");
        builder.Property(o => o.Number).HasMaxLength(32);
        builder.HasIndex(o => o.Number).IsUnique();
        builder.HasIndex(o => o.PlacedDate);
        builder.ComplexProperty(o => o.Total, total =>
        {
            total.Property(m => m.Amount).HasColumnName("TotalAmount");
            total.Property(m => m.Currency).HasColumnName("Currency").HasMaxLength(3);
        });

        builder.HasOne<Customer>().WithMany().HasForeignKey(o => o.CustomerId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany(o => o.Lines).WithOne().HasForeignKey(l => l.OrderId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class OrderLineConfig : IEntityTypeConfiguration<OrderLine>
{
    public void Configure(EntityTypeBuilder<OrderLine> builder)
    {
        builder.ToTable("OrderLine");
        builder.ConfigureAudit();
        builder.Property(l => l.ProductName).HasMaxLength(Product.NameMaxLength);
        builder.HasOne<Product>().WithMany().HasForeignKey(l => l.ProductId).OnDelete(DeleteBehavior.Restrict).IsRequired();
        builder.ComplexProperty(l => l.UnitPrice, price =>
        {
            price.Property(m => m.Amount).HasColumnName("UnitPrice");
            price.Property(m => m.Currency).HasColumnName("Currency").HasMaxLength(3);
        });
    }
}
