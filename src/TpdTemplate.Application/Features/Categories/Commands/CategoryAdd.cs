using TpdTemplate.Domain.Categories;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Categories.Commands;

/// <summary>The smallest complete write slice: copy this one to start a new command.</summary>
public static class CategoryAdd
{
    public sealed record Command(string Name, string? Description) : IRequest<Result>;

    public sealed record Result(int CategoryId);

    public sealed class Validator : AbstractValidator<Command>
    {
        public Validator(IUnitOfWork unitOfWork)
        {
            RuleFor(c => c.Name)
                .Cascade(CascadeMode.Stop)
                .NotEmpty().WithMessage(CommonErrors.Required.Format(nameof(Command.Name)))
                .MaximumLength(Category.NameMaxLength)
                    .WithMessage(CommonErrors.MaxLength.Format(nameof(Command.Name), Category.NameMaxLength))
                .MustAsync(async (name, cancellationToken) =>
                {
                    string trimmed = name.Trim();
                    return !await unitOfWork.Category.ExistAsync(c => c.Name == trimmed, cancellationToken);
                })
                .WithMessage(c => CategoryErrors.NameExists.Format(c.Name.Trim()));

            RuleFor(c => c.Description)
                .MaximumLength(200).WithMessage(CommonErrors.MaxLength.Format(nameof(Command.Description), 200));
        }
    }

    public sealed class Handler(IUnitOfWork unitOfWork) : IRequestHandler<Command, Result>
    {
        public async Task<Result> Handle(Command request, CancellationToken cancellationToken)
        {
            Category category = Category.Create(request.Name, request.Description);
            await unitOfWork.Category.AddAsync(category, cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return new Result(category.Id);
        }
    }
}
