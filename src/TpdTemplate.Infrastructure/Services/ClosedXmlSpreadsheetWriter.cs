using ClosedXML.Excel;

namespace TpdTemplate.Infrastructure.Services;

internal sealed class ClosedXmlSpreadsheetWriter : ISpreadsheetWriter
{
    public byte[] Write(string sheetName, IReadOnlyList<string> headers, IEnumerable<IReadOnlyList<object?>> rows)
    {
        using var workbook = new XLWorkbook();
        IXLWorksheet sheet = workbook.AddWorksheet(sheetName);

        for (int column = 0; column < headers.Count; column++) sheet.Cell(1, column + 1).Value = headers[column];
        sheet.Row(1).Style.Font.Bold = true;

        int rowNumber = 2;
        foreach (IReadOnlyList<object?> row in rows)
        {
            // Value, never FormulaA1: a text starting with '=' stays text.
            for (int column = 0; column < row.Count; column++)
                sheet.Cell(rowNumber, column + 1).Value = XLCellValue.FromObject(row[column]);
            rowNumber++;
        }

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }
}
