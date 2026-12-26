using Microsoft.OpenApi;

namespace TpdTemplate.Api.OpenApi;

internal static class OpenApiDependencyInjection
{
    private const string Scheme = "Bearer";

    public static IServiceCollection AddOpenApiDocumentation(this IServiceCollection services) =>
        services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo { Title = "TpdTemplate API", Version = "v1" });
            options.AddSecurityDefinition(Scheme, new OpenApiSecurityScheme
            {
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
                Description = "In development, get a token from POST /dev/token."
            });
            options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
            {
                [new OpenApiSecuritySchemeReference(Scheme, document)] = []
            });
            // Every use case nests a "Command" and a "Result": the full name keeps their schemas apart.
            options.CustomSchemaIds(type => (type.FullName ?? type.Name)
                .Replace("TpdTemplate.Application.Features.", string.Empty)
                .Replace('+', '.'));
        });

    public static void UseOpenApiDocumentation(this WebApplication app)
    {
        app.UseSwagger();
        app.UseSwaggerUI();
    }
}
