using System.Threading.Channels;

namespace TpdTemplate.Infrastructure.Notifications;

/// <summary>
/// In-process and in-memory: what is still queued when the process stops abruptly is lost.
/// If a side effect must never be lost, replace this by an outbox table written in the same transaction.
/// </summary>
internal sealed class NotificationQueue
{
    private readonly Channel<HostedServiceNotification> _channel = Channel.CreateBounded<HostedServiceNotification>(
        new BoundedChannelOptions(1000) { SingleReader = true, FullMode = BoundedChannelFullMode.Wait });

    public bool TryEnqueue(HostedServiceNotification notification) => _channel.Writer.TryWrite(notification);

    public void Complete() => _channel.Writer.TryComplete();

    public IAsyncEnumerable<HostedServiceNotification> ReadAllAsync(CancellationToken cancellationToken) =>
        _channel.Reader.ReadAllAsync(cancellationToken);
}
