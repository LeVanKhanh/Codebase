using System.Text.Json;
using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using TpdTemplate.Application.Common.Exceptions;
using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Api.Tests;

/// <summary>The status and the body of each exception type, thrown by a controller that exists only in this test.</summary>
public sealed class ExceptionResponseTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Theory]
    [InlineData("forbidden", 403, "Not Authorized", "CODE")]
    [InlineData("not-found", 404, "Not Found", "CODE")]
    [InlineData("concurrency", 409, "Conflict", "CONCURRENCY_CONFLICT")]
    [InlineData("validator", 422, "Validation Failure", null)]
    [InlineData("domain", 422, "Validation Failure", "CODE")]
    [InlineData("external", 502, "Bad Gateway", "EXTERNAL_SERVICE_FAILED")]
    public async Task An_expected_failure_has_its_status_and_code(string kind, int status, string title, string? code)
    {
        HttpResponseMessage response = await Throw(kind);

        ((int)response.StatusCode).Should().Be(status);
        response.Content.Headers.ContentType!.MediaType.Should().Be("application/problem+json");
        JsonElement body = await Body(response);
        body.GetProperty("traceId").GetString().Should().NotBeNullOrEmpty();
        body.GetProperty("status").GetInt32().Should().Be(status);
        body.GetProperty("title").GetString().Should().Be(title);
        body.GetProperty("errorCode").GetString().Should().Be(code);
    }

    [Theory]
    [InlineData("validator", "Name")]
    [InlineData("domain", "CODE")]
    public async Task A_422_lists_its_messages(string kind, string key) =>
        (await Body(await Throw(kind))).GetProperty("errors").GetProperty(key)[0].GetString().Should().Be("Reason.");

    [Theory]
    [InlineData("validator", "Reason. Another reason.")]
    [InlineData("domain", "Reason.")]
    public async Task A_422_says_why_in_its_detail(string kind, string detail) =>
        (await Body(await Throw(kind))).GetProperty("detail").GetString().Should().Be(detail);

    [Fact]
    public async Task An_unexpected_exception_is_500_and_reveals_nothing()
    {
        HttpResponseMessage response = await Throw("bug");

        response.StatusCode.Should().Be(HttpStatusCode.InternalServerError);
        (await response.Content.ReadAsStringAsync()).Should().NotContain("secret-host").And.Contain("\"status\":500");
    }

    [Fact]
    public async Task A_client_that_does_not_accept_json_still_gets_the_right_status() =>
        (await Throw("not-found", accept: "text/csv")).StatusCode.Should().Be(HttpStatusCode.NotFound);

    private async Task<HttpResponseMessage> Throw(string kind, string accept = "application/json")
    {
        HttpClient client = factory
            .WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
                services.AddControllers().AddApplicationPart(typeof(ThrowingController).Assembly)))
            .CreateClient();
        client.DefaultRequestHeaders.Add("Accept", accept);
        return await client.GetAsync($"/throw/{kind}");
    }

    private static Task<JsonElement> Body(HttpResponseMessage response) => response.Content.ReadFromJsonAsync<JsonElement>();
}

[ApiController]
[AllowAnonymous]
[ApiVersionNeutral]
[Route("throw")]
public sealed class ThrowingController : ControllerBase
{
    [HttpGet("{kind}")]
    public IActionResult Get(string kind) => throw kind switch
    {
        "forbidden" => new ForbiddenException("Reason.", "CODE"),
        "not-found" => new NotFoundException("Reason.", "CODE"),
        "concurrency" => new AppConcurrencyException(),
        "validator" => new ValidatorException(new Dictionary<string, string[]> { ["Name"] = ["Reason."], ["Price"] = ["Another reason."] }),
        "domain" => new DomainException("CODE", "Reason."),
        "external" => new ExternalServiceException("Rates", "Reason."),
        _ => new InvalidOperationException("secret-host is down")
    };
}
