using System.Net.Http.Headers;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using TpdTemplate.Infrastructure.DataAccessor;

namespace TpdTemplate.Api.Tests.Support;

/// <summary>The real API in memory, over SQLite, with one local token provider.</summary>
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    // Every request and the background service have a connection of their own, as on a server: SQLite fails when two of them use one at the same time.
    private readonly string _connectionString = $"DataSource={Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    // The database lives as long as this connection is open.
    private readonly SqliteConnection _connection;

    public ApiFactory() => _connection = new SqliteConnection(_connectionString);

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        _connection.Open();
        builder.UseEnvironment("Testing");     // not Development: no LocalDB, no seed, no /dev/token
        builder.UseSetting("Authentication:Providers:Local:Enabled", "true");
        builder.UseSetting("Authentication:Providers:Local:Issuers:0", TestTokens.LocalIssuer);
        builder.UseSetting("Authentication:Providers:Local:Audiences:0", TestTokens.LocalAudience);
        builder.UseSetting("Authentication:Providers:Local:SigningKey", TestTokens.LocalKey);
        builder.UseSetting("Authentication:Providers:Local:TrustRoleClaims", "true");

        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
            services.AddDbContext<AppDbContext>((serviceProvider, options) => options
                .UseSqlite(_connectionString)
                .AddInterceptors(serviceProvider.GetRequiredService<AuditSaveChangesInterceptor>()));
        });
    }

    protected override IHost CreateHost(IHostBuilder builder)
    {
        IHost host = base.CreateHost(builder);
        using IServiceScope scope = host.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.EnsureCreated();
        return host;
    }

    public HttpClient CreateClientWith(string? token)
    {
        HttpClient client = CreateClient();
        if (token is not null) client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing) _connection.Dispose();
    }
}
