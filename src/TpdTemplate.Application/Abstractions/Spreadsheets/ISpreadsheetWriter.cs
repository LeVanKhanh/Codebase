namespace TpdTemplate.Application.Abstractions.Spreadsheets;

public interface ISpreadsheetWriter
{
    /// <summary>One sheet, a header row, then the rows. Returns the .xlsx bytes.</summary>
    byte[] Write(string sheetName, IReadOnlyList<string> headers, IEnumerable<IReadOnlyList<object?>> rows);
}
