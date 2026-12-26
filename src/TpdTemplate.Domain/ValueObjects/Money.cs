using TpdTemplate.Domain.Primitives;

namespace TpdTemplate.Domain.ValueObjects;

/// <summary>An amount in a currency. Immutable; two values with the same amount and currency are equal.</summary>
public sealed record Money
{
    private Money() { }     // EF Core

    public decimal Amount { get; private init; }

    /// <summary>ISO 4217 code, upper case.</summary>
    public string Currency { get; private init; } = string.Empty;

    public static Money Of(decimal amount, string currency)
    {
        if (amount < 0) throw new DomainException("MONEY_NEGATIVE", "An amount cannot be negative.");
        if (!IsCurrencyCode(currency)) throw new DomainException("MONEY_CURRENCY_INVALID", $"'{currency}' is not an ISO 4217 currency code.");

        return new Money
        {
            Amount = Round(amount),
            Currency = currency.ToUpperInvariant()
        };
    }

    /// <summary>Whether something is left of the amount once rounded to cents.</summary>
    public static bool IsPositive(decimal amount) => Round(amount) > 0;

    public static bool IsCurrencyCode(string? currency) => currency is { Length: 3 } && currency.All(char.IsAsciiLetter);

    public Money Multiply(int quantity) => Of(Amount * quantity, Currency);

    public Money ConvertTo(string currency, decimal rate)
    {
        if (rate <= 0) throw new DomainException("MONEY_RATE_INVALID", "An exchange rate must be positive.");
        return Of(Amount * rate, currency);
    }

    public Money Add(Money other)
    {
        if (other.Currency != Currency)
            throw new DomainException("MONEY_CURRENCY_MISMATCH", $"Cannot add {other.Currency} to {Currency}.");
        return Of(Amount + other.Amount, Currency);
    }

    private static decimal Round(decimal amount) => decimal.Round(amount, 2, MidpointRounding.AwayFromZero);
}
