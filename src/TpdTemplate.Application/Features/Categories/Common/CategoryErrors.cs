namespace TpdTemplate.Application.Common.Errors;

public static partial class ErrorMessageTypes
{
    public static class CategoryErrors
    {
        public static readonly ErrorType NameExists = new("CATEGORY_NAME_EXISTS", "A category named '{0}' already exists.");
        public static readonly ErrorType NotFound = new("CATEGORY_NOT_FOUND", "Category {0} does not exist.");
    }
}
