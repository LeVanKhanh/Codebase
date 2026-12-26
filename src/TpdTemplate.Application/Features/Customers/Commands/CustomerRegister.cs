using TpdTemplate.Domain.Customers;
using static TpdTemplate.Application.Common.Errors.ErrorMessageTypes;

namespace TpdTemplate.Application.Features.Customers.Commands;

/// <summary>Links the signed-in identity (local or social) to a customer. Identity comes from the token, never from the body.</summary>
public static class CustomerRegister
{
    public sealed record Command(string FullName) : IRequest<Result>;

    public sealed record Result(int CustomerId);

    public sealed class Validator : AbstractValidator<Command>
    {
        public Validator() =>
            RuleFor(c => c.FullName)
                .NotEmpty().WithMessage(CommonErrors.Required.Format(nameof(Command.FullName)))
                .MaximumLength(Customer.FullNameMaxLength)
                    .WithMessage(CommonErrors.MaxLength.Format(nameof(Command.FullName), Customer.FullNameMaxLength));
    }

    public sealed class Handler(IUnitOfWork unitOfWork, ICurrentUser currentUser) : IRequestHandler<Command, Result>
    {
        public async Task<Result> Handle(Command request, CancellationToken cancellationToken)
        {
            string email = currentUser.Email ?? throw CustomerErrors.EmailMissing.ValidatorException();
            string externalId = currentUser.Id;
            if (await unitOfWork.Customer.ExistAsync(c => c.ExternalId == externalId, cancellationToken))
                throw CustomerErrors.AlreadyRegistered.ValidatorException();

            Customer customer = Customer.Register(externalId, email, request.FullName);
            await unitOfWork.Customer.AddAsync(customer, cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return new Result(customer.Id);
        }
    }
}
