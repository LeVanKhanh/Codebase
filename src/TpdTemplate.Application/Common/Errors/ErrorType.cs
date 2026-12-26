using System.Globalization;

namespace TpdTemplate.Application.Common.Errors;

/// <summary>One refusal, one code. Declares the text once and builds the exception from it.</summary>
public sealed record ErrorType(string Code, string Message)
{
    /// <summary>422.</summary>
    public ValidatorException ValidatorException(params object[] args) => new(ToErrors(args), Code);

    /// <summary>422 carrying the numbers the rule compared. The code must be in <see cref="ValidationDiagnosticCatalog"/>.</summary>
    public ValidatorException ValidatorExceptionWithDiagnostic(object data, params object[] args) =>
        new(ToErrors(args), Code, ValidationDiagnosticCatalog.Create(Code, data));

    /// <summary>404.</summary>
    public NotFoundException NotFoundException(params object[] args) => new(Format(args), Code);

    /// <summary>403.</summary>
    public ForbiddenException ForbiddenException(params object[] args) => new(Format(args), Code);

    public string Format(params object[] args) =>
        args.Length == 0 ? Message : string.Format(CultureInfo.InvariantCulture, Message, args);

    private Dictionary<string, string[]> ToErrors(object[] args) => new() { [Code] = [Format(args)] };
}
