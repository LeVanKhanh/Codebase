using TpdTemplate.Application.Features.Settings.Common;
using TpdTemplate.Domain.Categories;
using TpdTemplate.Domain.Products;
using TpdTemplate.Domain.Settings;
using TpdTemplate.Domain.ValueObjects;

namespace TpdTemplate.Infrastructure.DataAccessor;

/// <summary>Development only: applies the migrations and seeds the menu of the sample shop. Deployed databases are migrated by the pipeline.</summary>
public static class DatabaseInitializer
{
    public static async Task InitializeAsync(IServiceProvider rootProvider, CancellationToken cancellationToken = default)
    {
        await using AsyncServiceScope scope = rootProvider.CreateAsyncScope();
        AppDbContext context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await context.Database.MigrateAsync(cancellationToken);
        if (await context.Categories.AnyAsync(cancellationToken)) return;

        // Data of the shop, so in the language of its guests. The pictures are files of the web client.
        Category coffee = Category.Create("Cà phê", null);
        Category matcha = Category.Create("Matcha", null);
        Category tea = Category.Create("Trà trái cây", null);
        Category cakes = Category.Create("Bánh ngọt", null);
        context.AddRange(coffee, matcha, tea, cakes);
        await context.SaveChangesAsync(cancellationToken);

        ShopTimeZone shop = await scope.ServiceProvider.GetRequiredService<IUnitOfWork>().GetShopTimeZoneAsync(cancellationToken);
        DateOnly today = shop.DayOf(scope.ServiceProvider.GetRequiredService<IDateTimeProvider>().UtcNow);
        context.AddRange(
            Sample("CF-SALT", "Cà phê muối", coffee, 35_000, "Cà phê phin, kem muối", "ca-phe-muoi.webp"),
            Sample("CF-MILK", "Cà phê sữa đá", coffee, 30_000, "Cà phê phin, sữa đặc", "ca-phe-sua-da.webp"),
            Sample("CF-CAPPU", "Cappuccino", coffee, 40_000, "Espresso, bọt sữa nóng", "cappuccino.webp"),
            Sample("MT-LATTE", "Matcha Latte", matcha, 45_000, "Matcha Nhật, sữa tươi", "matcha-latte.webp"),
            Sample("TE-PEACH", "Trà đào", tea, 40_000, "Trà đen, đào, hương thảo", "tra-dao.webp"),
            Sample("TE-HIBIS", "Trà dâu hibiscus", tea, 45_000, "Atisô đỏ, dâu tươi, bạc hà", "tra-dau-hibiscus.webp"),
            Sample("CK-CROIS", "Croissant bơ", cakes, 32_000, "Bánh sừng bò bơ Pháp", "croissant-bo.webp"),
            Sample("CK-MATCH", "Cheesecake matcha", cakes, 55_000, "Phô mai, matcha Nhật", "cheesecake-matcha.webp"),
            Sample("CK-BROWN", "Brownie", cakes, 38_000, "Sô cô la đen, bơ", "brownie.webp"));
        await context.SaveChangesAsync(cancellationToken);

        Product Sample(string sku, string name, Category category, decimal price, string description, string picture) =>
            Product.Create(sku, name, category.Id, 50, Money.Of(price, "VND"), today, description, picture);
    }
}
