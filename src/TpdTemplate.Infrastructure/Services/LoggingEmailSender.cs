namespace TpdTemplate.Infrastructure.Services;

/// <summary>Placeholder: logs that a mail would be sent. Replace it by a real provider (SMTP, SendGrid, ...) before going live.</summary>
internal sealed class LoggingEmailSender(ILogger<LoggingEmailSender> logger) : IEmailSender
{
    public Task SendAsync(EmailMessage message, CancellationToken cancellationToken)
    {
        // No address and no body: personal data does not belong in logs.
        logger.LogInformation("E-mail not sent (no provider configured): {Subject}", message.Subject);
        return Task.CompletedTask;
    }
}
