using System.Globalization;
using System.Text;

namespace TpdTemplate.Domain.Primitives;

/// <summary>
/// The form in which texts are stored to be searched and in which a search is written: lower case and without accents, so "ca phe" finds "Cà phê".
/// It does not depend on the collation of the database.
/// </summary>
public static class SearchableText
{
    /// <summary>One line per part, so that a search never matches the end of one and the start of the next.</summary>
    public static string Of(params ReadOnlySpan<string?> parts) => Normalize(string.Join('\n', parts));

    public static string Normalize(string text)
    {
        var result = new StringBuilder(text.Length);
        // Decomposed, a letter and its accents are characters of their own.
        foreach (char character in WithoutInvalid(text).Normalize(NormalizationForm.FormD))
        {
            if (CharUnicodeInfo.GetUnicodeCategory(character) == UnicodeCategory.NonSpacingMark) continue;
            char lower = char.ToLowerInvariant(character);
            // In Unicode "đ" is a letter without an accent, so it does not decompose.
            result.Append(lower == 'đ' ? 'd' : lower);
        }
        return result.ToString().Normalize(NormalizationForm.FormC);
    }

    /// <summary>Half of a surrogate pair and U+FFFE are no characters: String.Normalize throws on them. Anybody can send one in a search.</summary>
    private static string WithoutInvalid(string text) =>
        // The enumeration already gives the replacement character for half of a pair.
        string.Concat(text.EnumerateRunes().Where(rune => rune.Value != 0xFFFE && rune != Rune.ReplacementChar));
}
