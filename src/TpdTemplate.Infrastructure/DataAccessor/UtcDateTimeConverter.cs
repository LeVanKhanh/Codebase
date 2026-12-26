using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace TpdTemplate.Infrastructure.DataAccessor;

internal sealed class UtcDateTimeConverter()
    : ValueConverter<DateTime, DateTime>(value => value, value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
