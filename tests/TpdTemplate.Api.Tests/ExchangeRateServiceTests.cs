using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using TpdTemplate.Application.Abstractions.ExternalServices;
using TpdTemplate.Application.Common.Exceptions;
using TpdTemplate.Infrastructure.ExternalServices;

namespace TpdTemplate.Api.Tests;

/// <summary>The external service as registered (client, resilience, adapter, cache), with only the network replaced.</summary>
public sealed class ExchangeRateServiceTests
{
    private const string Quote = """{"amount":1.0,"base":"EUR","date":"2026-01-02","rates":{"USD":1.25}}""";

    [Fact]
    public async Task The_provider_is_called_once_and_its_answer_translated()
    {
        var network = new NetworkStub((HttpStatusCode.OK, Quote));
        IExchangeRateService service = CreateService(network);

        ExchangeRate rate = await service.GetLatestAsync("EUR", "USD", default);
        ExchangeRate again = await service.GetLatestAsync("EUR", "USD", default);

        rate.Should().Be(new ExchangeRate("EUR", "USD", 1.25m, new DateOnly(2026, 1, 2)));
        again.Should().Be(rate);
        network.Urls.Should().Equal("https://rates.example.com/v1/latest?base=EUR&symbols=USD");
    }

    [Fact]
    public async Task A_passing_failure_is_retried()
    {
        var network = new NetworkStub((HttpStatusCode.ServiceUnavailable, ""), (HttpStatusCode.OK, Quote));
        (await CreateService(network).GetLatestAsync("EUR", "USD", default)).Rate.Should().Be(1.25m);
        network.Urls.Should().HaveCount(2);
    }

    [Theory]
    [InlineData(HttpStatusCode.NotFound, """{"message":"not found"}""")]
    [InlineData(HttpStatusCode.OK, "not json")]
    [InlineData(HttpStatusCode.OK, """{"base":"EUR","date":"2026-01-02","rates":{}}""")]
    public async Task An_unusable_answer_becomes_one_exception_type(HttpStatusCode status, string body)
    {
        Func<Task> act = () => CreateService(new NetworkStub((status, body))).GetLatestAsync("EUR", "USD", default);
        await act.Should().ThrowAsync<ExternalServiceException>();
    }

    private static IExchangeRateService CreateService(NetworkStub network)
    {
        IConfiguration configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["ExternalServices:ExchangeRateBaseAddress"] = "https://rates.example.com/v1"
        }).Build();
        var services = new ServiceCollection();
        services.AddLogging();
        services.ConfigureHttpClientDefaults(client => client.ConfigurePrimaryHttpMessageHandler(() => network));
        services.AddExternalServices(configuration);
        return services.BuildServiceProvider().CreateScope().ServiceProvider.GetRequiredService<IExchangeRateService>();
    }

    /// <summary>Gives the answers in order, then repeats the last one.</summary>
    private sealed class NetworkStub(params (HttpStatusCode Status, string Body)[] answers) : HttpMessageHandler
    {
        public List<string> Urls { get; } = [];

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            (HttpStatusCode status, string body) = answers[Math.Min(Urls.Count, answers.Length - 1)];
            Urls.Add(request.RequestUri!.ToString());
            return Task.FromResult(new HttpResponseMessage(status)
            {
                RequestMessage = request,
                Content = new StringContent(body, Encoding.UTF8, "application/json")
            });
        }
    }
}
