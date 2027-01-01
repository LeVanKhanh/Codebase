# Import Export Design

**Scope:** producing `.xlsx` files, and the recommended shape for reading files.

**Open this document when a use case returns or receives a file.**

> **Only export exists today.** Importing a workbook and uploading a document are **not implemented**. §3 and §4 describe the
> shape to give them, not code you can call.

---

## 1. Responsibility

An export is a query whose result happens to be a file. The handler decides **what** is in it: period, rows, columns, order. How an
`.xlsx` is written is an Infrastructure detail behind
[`ISpreadsheetWriter`](../../../../src/TpdTemplate.Application/Abstractions/Spreadsheets/ISpreadsheetWriter.cs):

```csharp
/// <summary>One sheet, a header row, then the rows. Returns the .xlsx bytes.</summary>
byte[] Write(string sheetName, IReadOnlyList<string> headers, IEnumerable<IReadOnlyList<object?>> rows);
```

---

## 2. Export

[`ExportOrders.cs`](../../../../src/TpdTemplate.Application/Features/Orders/Queries/ExportOrders.cs):

```csharp
/// <summary>Two days of the shop, both included.</summary>
public sealed record Query(DateOnly From, DateOnly To) : IRequest<Result>;

public sealed record Result(string FileName, string ContentType, byte[] Content);
```

```csharp
byte[] content = spreadsheetWriter.Write("Orders", s_headers, orders.Select(o =>
    (IReadOnlyList<object?>)[o.Number, shop.TimeAt(o.PlacedDate), o.StatusId.ToString(), o.Customer, o.Amount, o.Currency]));
```

The controller turns the result into a download:

```csharp
ExportOrders.Result file = await mediator.Send(new ExportOrders.Query(from, to), cancellationToken);
return File(file.Content, file.ContentType, file.FileName);
```

Rules:

1. **Bound it.** The whole file is built in memory, so the validator limits the period (366 days). An export without a bound works in
   development and fails in production.
2. **Project** the columns needed, in one query. No loading of aggregates, no lookup per row.
3. **State its policy.** An export concentrates data: `orders/export` is for administrators.
4. **Never write a formula.** [`ClosedXmlSpreadsheetWriter`](../../../../src/TpdTemplate.Infrastructure/Services/ClosedXmlSpreadsheetWriter.cs) sets cell
   values, so a customer named `=HYPERLINK(...)` stays text.
5. **Days and times are those of the shop** (`SETTINGS:BR9`), never UTC. Filter from `shop.StartOf(from)` until just before `shop.EndOf(to)`, and write a moment
   with `shop.TimeAt(…)`. `shop` comes from `GetShopTimeZoneAsync`: see [historical-data-design §4](../CodeFlow/historical-data-design.md).

When an export outgrows memory or the request timeout, make it a background job that writes to file storage and sends a link.

---

## 3. Import (not implemented)

Recommended shape, as an ordinary command:

| Step | Where |
|---|---|
| receive | `IFormFile` in the controller, with a size limit (`[RequestSizeLimit]`); pass a `Stream` in the command. `IFormFile` is HTTP and stays out of Application |
| read | a new port `ISpreadsheetReader` beside the writer, returning rows of text. ClosedXML can implement it |
| check | the handler: every row, collecting **all** errors with their row number, in one 422 |
| apply | through the aggregates' methods, in **one** save: all or nothing |

- Load existing rows in one query, keyed by the business key (the SKU), not one query per line.
- Limit the number of rows.
- Uploading the same file twice must not create duplicates.
- If users must review before applying, split it in two commands, *preview* and *apply*, and check again in the second.

---

## 4. Document upload (not implemented)

- A port `IFileStorage` in `Application/Abstractions`, an adapter in Infrastructure (blob storage). Keep files out of the database; keep there the name, the
  size, the owner and the storage key.
- Accept a closed list of types, and check the content, not only the extension. Limit the size.
- Generate the storage key. Never build a path from the name the user sent.
- Download through an endpoint that checks visibility ([authorization-design §6](authorization-design.md)), with `Content-Disposition: attachment`.
- Have files scanned for malware before anyone else can open them.

---

## 5. Anti-patterns

| Don't | Do |
|---|---|
| `using ClosedXML` in Application | the port |
| `IActionResult` or `FileContentResult` as a handler's result | name, type and bytes |
| format amounts and dates as text | typed values, so the reader can sum and sort |
| an import that saves row by row | one save, or a failure halfway leaves half a file applied |

---

## 6. Registration

`services.AddSingleton<ISpreadsheetWriter, ClosedXmlSpreadsheetWriter>();` in
[`Infrastructure/Setup.cs`](../../../../src/TpdTemplate.Infrastructure/Setup.cs).

## 7. Testing

The writer is real in scenarios. `OrderQueries.feature` exports a period, opens the file and counts its rows, including for an empty period.
