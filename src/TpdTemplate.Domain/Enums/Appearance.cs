namespace TpdTemplate.Domain.Enums;

/// <summary>How the site looks. Stored in the database and exposed by the API: extend, never renumber.</summary>
public enum Appearance
{
    ByDevice = 1,
    Light = 2,
    Dark = 3
}
