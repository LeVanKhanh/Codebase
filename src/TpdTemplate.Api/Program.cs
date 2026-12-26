using System.Text.Json.Serialization;
using TpdTemplate.Api.Middleware;
using TpdTemplate.Api.Observability;
using TpdTemplate.Api.OpenApi;
using TpdTemplate.Application;
using TpdTemplate.Infrastructure;
using TpdTemplate.Infrastructure.DataAccessor;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddObservability(builder.Configuration);

builder.Services.AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services
    .AddApiVersioning(options => options.DefaultApiVersion = new ApiVersion(1))
    .AddMvc()
    .AddApiExplorer(options =>
    {
        options.GroupNameFormat = "'v'VVV";
        options.SubstituteApiVersionInUrl = true;
    });
builder.Services.AddOpenApiDocumentation();
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [])
    .AllowAnyHeader()
    .AllowAnyMethod()));

WebApplication app = builder.Build();

app.UseMiddleware<ExceptionHandlingMiddleware>();
app.UseHttpsRedirection();

if (app.Environment.IsDevelopment())
{
    app.UseOpenApiDocumentation();
    await DatabaseInitializer.InitializeAsync(app.Services);
}

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

app.MapHealthChecks("/health").AllowAnonymous();
app.MapControllers();
if (app.Environment.IsDevelopment())
{
    app.MapPost("/dev/token", (DevelopmentTokenRequest request, DevelopmentTokenIssuer issuer) =>
            Results.Ok(new { accessToken = issuer.Issue(request.Email, request.Email, request.Name, request.IsAdmin) }))
        .AllowAnonymous();
}

app.Run();

internal sealed record DevelopmentTokenRequest(string Email, string Name, bool IsAdmin);

public partial class Program;
