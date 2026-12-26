namespace TpdTemplate.Application.Common.Errors;

public static partial class ErrorMessageTypes
{
    public static class CustomerErrors
    {
        public static readonly ErrorType AlreadyRegistered = new("CUSTOMER_ALREADY_REGISTERED", "You are already registered.");
        public static readonly ErrorType NotRegistered = new("CUSTOMER_NOT_REGISTERED", "Register as a customer first.");
        public static readonly ErrorType EmailMissing = new("CUSTOMER_EMAIL_MISSING", "Your account does not provide an e-mail address.");
    }
}
