using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;

namespace TpdTemplate.Infrastructure.Identity;

/// <summary>
/// The public keys of one OpenID Connect provider, from its discovery document.
/// IdentityModel's ConfigurationManager refreshes in the background, so the first request after a key rotation would be refused:
/// here the caller waits for the new keys.
/// </summary>
internal sealed class OidcSigningKeys(string authority, IHttpClientFactory httpClientFactory, TimeProvider clock, ILogger logger)
{
    private static readonly TimeSpan s_lifetime = TimeSpan.FromHours(12);

    /// <summary>Anybody can send a token with an unknown key id: this bounds the calls they can cause.</summary>
    private static readonly TimeSpan s_minimumRefreshInterval = TimeSpan.FromMinutes(1);

    private readonly SemaphoreSlim _lock = new(1, 1);
    private volatile Snapshot? _current;
    private DateTimeOffset? _lastForcedRefresh;

    public async Task<ICollection<SecurityKey>> GetAsync(CancellationToken cancellationToken)
    {
        if (_current is { } fresh && !IsExpired(fresh)) return fresh.Keys;

        await _lock.WaitAsync(cancellationToken);
        try
        {
            if (_current is { } loaded && !IsExpired(loaded)) return loaded.Keys;
            _current = await DownloadOrKeepAsync(cancellationToken);
            return _current.Keys;
        }
        finally
        {
            _lock.Release();
        }
    }

    /// <summary>Called when no key of <paramref name="staleKeys"/> matches a token. Returns the same keys when it is too early to ask again.</summary>
    public async Task<ICollection<SecurityKey>> RefreshAsync(ICollection<SecurityKey> staleKeys, CancellationToken cancellationToken)
    {
        await _lock.WaitAsync(cancellationToken);
        try
        {
            // Another request refreshed them while this one was waiting.
            if (_current is { } current && !ReferenceEquals(current.Keys, staleKeys)) return current.Keys;
            if (_lastForcedRefresh is { } last && clock.GetUtcNow() - last < s_minimumRefreshInterval) return staleKeys;

            _lastForcedRefresh = clock.GetUtcNow();
            _current = await DownloadOrKeepAsync(cancellationToken);
            return _current.Keys;
        }
        finally
        {
            _lock.Release();
        }
    }

    /// <summary>A provider outage must not refuse the users whose keys are already known: keep them, and ask again in a minute.</summary>
    private async Task<Snapshot> DownloadOrKeepAsync(CancellationToken cancellationToken)
    {
        try
        {
            return await DownloadAsync(cancellationToken);
        }
        catch (Exception exception) when (_current is not null && !cancellationToken.IsCancellationRequested)
        {
            logger.LogWarning(exception, "The signing keys of {Authority} could not be refreshed; the known ones stay in use.", authority);
            return _current with { ExpiresAt = clock.GetUtcNow() + s_minimumRefreshInterval };
        }
    }

    private async Task<Snapshot> DownloadAsync(CancellationToken cancellationToken)
    {
        OpenIdConnectConfiguration configuration = await OpenIdConnectConfigurationRetriever.GetAsync(
            $"{authority.TrimEnd('/')}/.well-known/openid-configuration",
            new HttpDocumentRetriever(httpClientFactory.CreateClient(nameof(OidcSigningKeys))) { RequireHttps = true },
            cancellationToken);
        return new Snapshot(configuration.SigningKeys, clock.GetUtcNow() + s_lifetime);
    }

    private bool IsExpired(Snapshot snapshot) => clock.GetUtcNow() >= snapshot.ExpiresAt;

    private sealed record Snapshot(ICollection<SecurityKey> Keys, DateTimeOffset ExpiresAt);
}
