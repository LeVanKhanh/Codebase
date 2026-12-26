using System.Reflection;
using Microsoft.AspNetCore.Mvc;
using NetArchTest.Rules;
using TpdTemplate.Application.Abstractions.Mediator;
using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Api.Tests;

/// <summary>The rules a reviewer would otherwise have to remember.</summary>
public sealed class ArchitectureTests
{
    private static readonly Assembly s_domain = typeof(AggregateRoot).Assembly;
    private static readonly Assembly s_application = typeof(IMediator).Assembly;

    [Fact]
    public void The_domain_references_only_the_base_class_library() =>
        s_domain.GetReferencedAssemblies().Select(a => a.Name).Should().OnlyContain(n => n!.StartsWith("System") || n == "netstandard");

    [Fact]
    public void The_application_does_not_know_infrastructure_or_http() =>
        ShouldPass(Types.InAssembly(s_application).ShouldNot()
            .HaveDependencyOnAny("TpdTemplate.Infrastructure", "TpdTemplate.Api", "Microsoft.AspNetCore", "Microsoft.Data.SqlClient", "Refit"));

    [Fact]
    public void Controllers_only_go_through_the_mediator() =>
        ShouldPass(Types.InAssembly(typeof(Program).Assembly).That().Inherit(typeof(ControllerBase)).ShouldNot()
            .HaveDependencyOnAny("TpdTemplate.Domain.Persistence", "TpdTemplate.Infrastructure.DataAccessor", "Microsoft.EntityFrameworkCore"));

    [Fact]
    public void Handlers_are_nested_in_their_use_case_and_named_Handler()
    {
        IEnumerable<Type> handlers = s_application.GetTypes().Where(t => !t.IsInterface && t.GetInterfaces().Any(i => i.IsGenericType &&
            (i.GetGenericTypeDefinition() == typeof(IRequestHandler<>) || i.GetGenericTypeDefinition() == typeof(IRequestHandler<,>))));
        handlers.Should().NotBeEmpty().And.OnlyContain(t => t.IsNested && t.Name == "Handler");
    }

    private static void ShouldPass(ConditionList rule)
    {
        TestResult result = rule.GetResult();
        result.IsSuccessful.Should().BeTrue("these types break the rule: {0}", string.Join(", ", result.FailingTypeNames ?? []));
    }
}
