using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TpdTemplate.Domain.Customers;

namespace TpdTemplate.Infrastructure.DataAccessor.Config;

internal sealed class CustomerConfig : AggregateRootConfig<Customer>
{
    protected override void ConfigureEntity(EntityTypeBuilder<Customer> builder)
    {
        builder.ToTable("Customer");
        builder.Property(c => c.ExternalId).HasMaxLength(AuditConfigExtensions.UserIdMaxLength);
        builder.Property(c => c.Email).HasMaxLength(256);
        builder.Property(c => c.FullName).HasMaxLength(Customer.FullNameMaxLength);
        builder.HasIndex(c => c.ExternalId).IsUnique();
    }
}
