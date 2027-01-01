using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TpdTemplate.Domain.Settings;

namespace TpdTemplate.Infrastructure.DataAccessor.Config;

internal sealed class UserSettingsConfig : AggregateRootConfig<UserSettings>
{
    protected override void ConfigureEntity(EntityTypeBuilder<UserSettings> builder)
    {
        builder.ToTable("UserSettings");
        builder.Property(s => s.ExternalId).HasMaxLength(AuditConfigExtensions.UserIdMaxLength);
        builder.Property(s => s.Language).HasMaxLength(SiteSettings.LanguageMaxLength);
        builder.Property(s => s.TimeZone).HasMaxLength(UserSettings.TimeZoneMaxLength);
        builder.HasIndex(s => s.ExternalId).IsUnique();
    }
}
