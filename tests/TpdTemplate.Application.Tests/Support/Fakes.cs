using TpdTemplate.Application.Abstractions.Email;
using TpdTemplate.Application.Abstractions.ExternalServices;
using TpdTemplate.Application.Abstractions.Identity;
using TpdTemplate.Application.Abstractions.Notifications;
using TpdTemplate.Application.Abstractions.Storage;
using TpdTemplate.Application.Abstractions.Time;

namespace TpdTemplate.Application.Tests.Support;

public sealed class FakeCurrentUser : ICurrentUser
{
    public string Id { get; private set; } = "system";
    public string? Email { get; private set; }
    public string? Name { get; private set; }
    public bool IsAuthenticated => Email is not null;
    public bool IsAdmin { get; private set; }

    /// <summary>What an account with an unverified address looks like.</summary>
    public void LoseEmail() => Email = null;

    public void SignOut() => (Id, Name, Email, IsAdmin) = ("system", null, null, false);

    public void SignIn(string name, bool isAdmin = false)
    {
        Id = $"Test|{name}";
        Name = name;
        Email = $"{name.ToLowerInvariant()}@example.com";
        IsAdmin = isAdmin;
    }
}

public sealed class FakeClock : IDateTimeProvider
{
    public DateTime UtcNow { get; set; } = new(2026, 3, 10, 9, 0, 0, DateTimeKind.Utc);
}

/// <summary>Records what was published. The scenario decides whether to run the handlers.</summary>
public sealed class FakeNotificationService : INotificationService
{
    public List<HostedServiceNotification> Published { get; } = [];

    public Task PublishAsync<TNotification>(TNotification notification, CancellationToken cancellationToken)
        where TNotification : HostedServiceNotification
    {
        Published.Add(notification);
        return Task.CompletedTask;
    }
}

public sealed class FakeEmailSender : IEmailSender
{
    public List<EmailMessage> Sent { get; } = [];

    public Task SendAsync(EmailMessage message, CancellationToken cancellationToken)
    {
        Sent.Add(message);
        return Task.CompletedTask;
    }
}

/// <summary>Both seams to the outside world: live rates and cached currencies.</summary>
public sealed class FakeExternalServices : IExternalServiceProvider, IStorageServiceProvider, IExchangeRateService, IStorageService<CurrencyInfo, string>
{
    public Dictionary<(string Source, string Target), decimal> Rates { get; } = [];
    public HashSet<string> Currencies { get; } = ["EUR", "USD"];
    public bool IsDown { get; set; }
    public int Calls { get; private set; }

    public IExchangeRateService ExchangeRate => this;
    public IStorageService<CurrencyInfo, string> Currency => this;

    public Task<ExchangeRate> GetLatestAsync(string source, string target, CancellationToken cancellationToken)
    {
        Calls++;
        if (IsDown) throw new ExternalServiceException("ExchangeRate", "down");
        return Task.FromResult(new ExchangeRate(source, target, Rates[(source, target)], new DateOnly(2026, 3, 10)));
    }

    public async Task<CurrencyInfo?> GetItem(string key, CancellationToken cancellationToken) =>
        (await GetItems([key], cancellationToken)).GetValueOrDefault(key);

    public Task<IReadOnlyDictionary<string, CurrencyInfo>> GetItems(IReadOnlyCollection<string> keys, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyDictionary<string, CurrencyInfo>>(
            keys.Where(Currencies.Contains).ToDictionary(k => k, k => new CurrencyInfo(k, k)));
}
