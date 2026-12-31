using System.Text.RegularExpressions;

namespace TpdTemplate.Application.Tests.Support;

/// <summary>Writes out a long value of an example: "201 letters", or "60 letters and ".webp"".</summary>
internal static partial class Letters
{
    public static string Of(string value) =>
        LongValue().Match(value) is { Success: true } match
            ? new string('a', int.Parse(match.Groups["count"].Value)) + match.Groups["end"].Value
            : value;

    [GeneratedRegex("""^(?<count>\d+) letters( and (?<end>\S+))?$""")]
    private static partial Regex LongValue();
}
