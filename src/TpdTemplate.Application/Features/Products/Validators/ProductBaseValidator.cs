using TpdTemplate.Domain.Products;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Products.Validators;

/// <summary>What <c>ProductAdd</c> and <c>ProductUpdate</c> must validate identically.</summary>
public interface IProductDetails
{
    string Name { get; }
    int CategoryId { get; }
    string? Description { get; }
    string? Picture { get; }
}

public abstract class ProductBaseValidator<TCommand> : AbstractValidator<TCommand> where TCommand : IProductDetails
{
    protected ProductBaseValidator(IUnitOfWork unitOfWork)
    {
        RuleFor(c => c.Name)
            .NotEmpty().WithMessage(CommonErrors.Required.Format(nameof(IProductDetails.Name)))
            .MaximumLength(Product.NameMaxLength)
                .WithMessage(CommonErrors.MaxLength.Format(nameof(IProductDetails.Name), Product.NameMaxLength));

        RuleFor(c => c.CategoryId)
            .MustAsync((id, cancellationToken) => unitOfWork.Category.ExistAsync(c => c.Id == id, cancellationToken))
            .WithMessage(c => CategoryErrors.NotFound.Format(c.CategoryId));

        RuleFor(c => c.Description)
            .MaximumLength(Product.DescriptionMaxLength)
                .WithMessage(CommonErrors.MaxLength.Format(nameof(IProductDetails.Description), Product.DescriptionMaxLength));

        RuleFor(c => c.Picture)
            .Must(picture => string.IsNullOrEmpty(picture) || Product.IsPictureName(picture))
            .WithMessage(ProductErrors.PictureInvalid.Format(nameof(IProductDetails.Picture), Product.PictureMaxLength));
    }
}
