namespace TpdTemplate.Application.Common.Errors;

public static partial class ErrorMessageTypes
{
    public static class OrderErrors
    {
        public static readonly ErrorType NotFound = new("ORDER_NOT_FOUND", "Order(s) {0} not found, or you may not access them.");
        public static readonly ErrorType StockInsufficient = new(ValidationDiagnosticErrorCodes.OrderStockInsufficient, "Not enough stock for: {0}.");
        public static readonly ErrorType CurrencyNotSupported = new("ORDER_CURRENCY_NOT_SUPPORTED", "Currency {0} is not supported.");
        public static readonly ErrorType StatusNotAllowed = new("ORDER_STATUS_NOT_ALLOWED", "An order can only be changed to Confirmed or Cancelled.");
        public static readonly ErrorType NotEligible = new("ORDER_NOT_ELIGIBLE", "Order(s) {0} cannot be changed to {1}.");
        public static readonly ErrorType ConfirmForbidden = new("ORDER_CONFIRM_FORBIDDEN", "Only an administrator can confirm an order.");
    }
}
