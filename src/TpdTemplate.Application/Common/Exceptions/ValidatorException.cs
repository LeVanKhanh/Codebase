namespace TpdTemplate.Application.Common.Exceptions;

/// <summary>Understood, and the answer is no. Its message is the reasons themselves, so the response and the log both say why.</summary>
public sealed class ValidatorException(
    IReadOnlyDictionary<string, string[]> errors,
    string? code = null,
    ValidationDiagnostic? diagnostic = null)
    : AppException(code, string.Join(" ", errors.Values.SelectMany(messages => messages)))
{
    public IReadOnlyDictionary<string, string[]> Errors { get; } = errors;
    public ValidationDiagnostic? Diagnostic { get; } = diagnostic;
}
