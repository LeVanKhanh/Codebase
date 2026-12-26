using System.ComponentModel.DataAnnotations;

namespace TpdTemplate.Infrastructure.ExternalServices;

/// <summary>One base address per external system.</summary>
internal sealed class ExternalServicesSettings
{
    public const string SectionName = "ExternalServices";

    [Required, Url]
    public string ExchangeRateBaseAddress { get; set; } = string.Empty;
}
