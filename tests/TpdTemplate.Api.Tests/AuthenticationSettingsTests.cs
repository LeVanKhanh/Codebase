using TpdTemplate.Infrastructure.Identity;

namespace TpdTemplate.Api.Tests;

/// <summary>A wrong setup stops the application at startup.</summary>
public sealed class AuthenticationSettingsTests
{
    [Fact]
    public void No_provider_is_refused() => Validate(null).Should().Contain("enable at least one provider");

    [Theory]
    [InlineData(null, "0123456789012345678901234567890", "SigningKey must be at least 32 bytes")]
    [InlineData(null, null, "set either Authority or SigningKey")]
    [InlineData("https://a", "01234567890123456789012345678901", "set either Authority or SigningKey")]
    [InlineData("http://a", null, "Authority must use https")]
    public void A_wrong_provider_is_refused(string? authority, string? key, string error) =>
        Validate(new() { Enabled = true, Issuers = ["i"], Audiences = ["a"], Authority = authority, SigningKey = key }).Should().Contain(error);

    [Fact]
    public void Google_without_a_client_id_is_refused() =>
        Validate(new() { Enabled = true, Issuers = ["i"], Authority = "https://accounts.google.com" }).Should().Contain("Audiences is required");

    [Fact]
    public void A_32_byte_key_is_accepted() =>
        Validate(new() { Enabled = true, Issuers = ["i"], Audiences = ["a"], SigningKey = "01234567890123456789012345678901" }).Should().BeNull();

    private static string? Validate(JwtProviderSettings? provider)
    {
        var settings = new AuthenticationSettings();
        if (provider is not null) settings.Providers["P"] = provider;
        return new AuthenticationSettingsValidator().Validate(null, settings).FailureMessage;
    }
}
