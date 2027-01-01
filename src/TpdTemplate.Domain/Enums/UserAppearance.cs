namespace TpdTemplate.Domain.Enums;

/// <summary>
/// How the site looks to one user. Unlike <see cref="Appearance"/> it can leave that to the default of the site.
/// Stored in the database and exposed by the API: extend, never renumber.
/// </summary>
public enum UserAppearance
{
    BySite = 1,
    ByDevice = 2,
    Light = 3,
    Dark = 4
}
