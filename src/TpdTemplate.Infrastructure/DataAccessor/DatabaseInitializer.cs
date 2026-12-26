using TpdTemplate.Domain.Categories;
using TpdTemplate.Domain.Products;
using TpdTemplate.Domain.ValueObjects;

namespace TpdTemplate.Infrastructure.DataAccessor;

/// <summary>Development only: applies the migrations and seeds a small catalogue. Deployed databases are migrated by the pipeline.</summary>
public static class DatabaseInitializer
{
    public static async Task InitializeAsync(IServiceProvider rootProvider, CancellationToken cancellationToken = default)
    {
        await using AsyncServiceScope scope = rootProvider.CreateAsyncScope();
        AppDbContext context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await context.Database.MigrateAsync(cancellationToken);
        if (await context.Categories.AnyAsync(cancellationToken)) return;

        Category books = Category.Create("Books", "Printed and digital books");
        Category hardware = Category.Create("Hardware", "Devices and accessories");
        context.AddRange(books, hardware);
        await context.SaveChangesAsync(cancellationToken);

        DateOnly today = scope.ServiceProvider.GetRequiredService<IDateTimeProvider>().Today;
        context.AddRange(
            Product.Create("BOOK-DDD", "Domain-Driven Design", books.Id, 25, Money.Of(49.90m, "EUR"), today),
            Product.Create("HW-KEYB", "Mechanical keyboard", hardware.Id, 10, Money.Of(120m, "EUR"), today));
        await context.SaveChangesAsync(cancellationToken);
    }
}
