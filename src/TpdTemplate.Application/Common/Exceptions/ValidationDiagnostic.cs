namespace TpdTemplate.Application.Common.Exceptions;

/// <summary>
/// The numbers as computed at the moment of refusal. For support, not for the end user:
/// what can be read tomorrow is not what the rule saw today.
/// </summary>
/// <param name="SchemaVersion">Version of the payload contract.</param>
/// <param name="RequestType">What was refused.</param>
/// <param name="Kind">Why.</param>
/// <param name="Data">The typed payload.</param>
public sealed record ValidationDiagnostic(string SchemaVersion, string RequestType, string Kind, object Data);
