namespace TpdTemplate.Application.Common.Errors;

public static partial class ErrorMessageTypes
{
    public static class ProductErrors
    {
        public static readonly ErrorType NotFound = new("PRODUCT_NOT_FOUND", "Product {0} does not exist.");
        public static readonly ErrorType SkuExists = new("PRODUCT_SKU_EXISTS", "A product with SKU '{0}' already exists.");
        public static readonly ErrorType PictureInvalid = new("PRODUCT_PICTURE_INVALID", "{0} must be a file name such as 'latte.webp', at most {1} characters long.");
        public static readonly ErrorType AdjustmentExceedsStock = new(ValidationDiagnosticErrorCodes.ProductAdjustmentExceedsStock, "Only {0} unit(s) of {1} are in stock.");
        public static readonly ErrorType HasPendingOrders = new("PRODUCT_HAS_PENDING_ORDERS", "Product {0} is part of a pending order and cannot be deleted.");
    }
}
