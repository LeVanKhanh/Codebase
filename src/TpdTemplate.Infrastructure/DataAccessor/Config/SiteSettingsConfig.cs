using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TpdTemplate.Domain.Enums;
using TpdTemplate.Domain.Settings;

namespace TpdTemplate.Infrastructure.DataAccessor.Config;

internal sealed class SiteSettingsConfig : AggregateRootConfig<SiteSettings>
{
    protected override void ConfigureEntity(EntityTypeBuilder<SiteSettings> builder)
    {
        builder.ToTable("SiteSettings");
        builder.Property(s => s.Language).HasMaxLength(SiteSettings.LanguageMaxLength);
        builder.Property(s => s.TimeZone).HasMaxLength(ShopTimeZone.NameMaxLength);
        // Every value is fixed: one that changes from run to run would ask for a migration each time.
        builder.HasData(new
        {
            Id = SiteSettings.SingleId,
            Language = SiteSettings.LanguageByDevice,
            Appearance = Appearance.ByDevice,
            TimeZone = SiteSettings.InitialTimeZone,
            Version = new Guid("6f0c7f0e-3a54-4a0e-9d53-1b7f0f6f2a01"),
            CreatedBy = "system",
            CreatedDate = new DateTime(2026, 12, 31, 0, 0, 0, DateTimeKind.Utc)
        });
    }
}
