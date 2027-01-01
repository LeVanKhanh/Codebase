using TpdTemplate.Domain.Categories;
using TpdTemplate.Domain.Customers;
using TpdTemplate.Domain.History;
using TpdTemplate.Domain.Orders;
using TpdTemplate.Domain.Products;
using TpdTemplate.Domain.Settings;

namespace TpdTemplate.Infrastructure.DataAccessor;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public const string Schema = "app";

    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<SiteSettings> SiteSettings => Set<SiteSettings>();
    public DbSet<UserSettings> UserSettings => Set<UserSettings>();
    public DbSet<EntityChangeHistory> EntityChangeHistories => Set<EntityChangeHistory>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema(Schema);
        modelBuilder.ApplyConfigurationsFromAssembly(GetType().Assembly);

        // Compared character by character: under a language collation "c" is not always found in "ch". Only SQL Server knows this name.
        if (Database.IsSqlServer())
            modelBuilder.Entity<Product>().Property(p => p.SearchText).UseCollation("Latin1_General_100_BIN2");
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<decimal>().HavePrecision(18, 2);
        // The database does not store the kind: without this a date read back is "Unspecified" and serialized without "Z".
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
    }
}
