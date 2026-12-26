# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Orders/order-place-specs.md
Feature: OrderPlace

  Background:
    Given the products
      | Sku  | Stock | Price  | Currency |
      | BOOK | 10    | 20.00  | EUR      |
      | KEYB | 3     | 100.00 | EUR      |

  # Validates: BR3, BR4, BR6, BR7
  @OPL_CUS_ORD_HP_001
  Scenario: Place an order in the currency of the products
    Given Alice is a registered customer
    When the customer orders in "EUR"
      | Sku  | Quantity |
      | BOOK | 2        |
      | KEYB | 1        |
    Then it succeeds
    And the order total is 140.00 "EUR"
    And the order number is "ORD-2026-000001"
    And the stock of "BOOK" is 8
    And the stock of "KEYB" is 2
    And the exchange rate provider is not called

  # Validates: BR5
  @OPL_CUS_ORD_HP_002
  Scenario: The price is converted with the live rate for another currency
    Given Alice is a registered customer
    And the rate from "EUR" to "USD" is 1.10
    When the customer orders in "usd"
      | Sku  | Quantity |
      | BOOK | 2        |
    Then it succeeds
    And the order total is 44.00 "USD"

  # Validates: BR8
  @OPL_CUS_ORD_NT_001
  Scenario: The customer receives a confirmation after the order is saved
    Given Alice is a registered customer
    When the customer orders in "EUR"
      | Sku  | Quantity |
      | BOOK | 1        |
    And the background notifications are processed
    Then an e-mail "Order ORD-2026-000001" is sent to "alice@example.com"

  # Validates: BR2, BR3, VR6
  @OPL_CUS_ORD_BR_001
  Scenario Outline: The stock is the limit
    Given Alice is a registered customer
    When the customer orders in "EUR"
      | Sku  | Quantity   |
      | KEYB | <Quantity> |
    Then the outcome is "<Outcome>"
    And the stock of "KEYB" is <Stock>

    Examples:
      | Quantity | Outcome                  | Stock |
      | 3        | success                  | 0     |
      | 4        | ORDER_STOCK_INSUFFICIENT | 3     |

  # Validates: VR6
  @OPL_CUS_ORD_BR_002
  Scenario: A stock refusal carries the numbers of every short product
    Given Alice is a registered customer
    When the customer orders in "EUR"
      | Sku  | Quantity |
      | BOOK | 11       |
      | KEYB | 4        |
    Then it is refused with "ORDER_STOCK_INSUFFICIENT"
    And the diagnostic lists
      | Sku  | Requested | Available |
      | BOOK | 11        | 10        |
      | KEYB | 4         | 3         |

  # Validates: BR2, VR6
  @OPL_CUS_ORD_BR_003
  Scenario: Two lines on the same product count together
    Given Alice is a registered customer
    When the customer orders in "EUR"
      | Sku  | Quantity |
      | KEYB | 2        |
      | KEYB | 2        |
    Then it is refused with "ORDER_STOCK_INSUFFICIENT"

  # Validates: BR1, VR4
  @OPL_ANY_ORD_PM_001
  Scenario: Someone who is not registered cannot order
    Given Bob is signed in
    When the customer orders in "EUR"
      | Sku  | Quantity |
      | BOOK | 1        |
    Then it is refused with "CUSTOMER_NOT_REGISTERED"

  # Validates: VR2
  @OPL_CUS_ORD_FV_001
  Scenario: An order without lines is invalid
    Given Alice is a registered customer
    When the customer orders nothing in "EUR"
    Then validation fails on "Lines" with "Lines must be provided."

  # Validates: VR1, VR3
  @OPL_CUS_ORD_FV_002
  Scenario Outline: Field validation
    Given Alice is a registered customer
    When the customer orders in "<Currency>"
      | Sku  | Quantity   |
      | BOOK | <Quantity> |
    Then validation fails on "<Property>" with "<Message>"

    Examples:
      | Currency | Quantity | Property          | Message                                            |
      | EURO     | 1        | Currency          | Currency must be a three-letter ISO 4217 code.     |
      | EUR      | 0        | Lines[0].Quantity | Quantity must be between 1 and 10000.              |
      | EUR      | 10001    | Lines[0].Quantity | Quantity must be between 1 and 10000.              |

  # Validates: VR7
  @OPL_CUS_ORD_IN_001
  Scenario: A currency the provider does not know is refused
    Given Alice is a registered customer
    When the customer orders in "XXX"
      | Sku  | Quantity |
      | BOOK | 1        |
    Then it is refused with "ORDER_CURRENCY_NOT_SUPPORTED"

  # Validates: BR3, VR8
  @OPL_CUS_ORD_IN_002
  Scenario: When the rate provider is down nothing is saved
    Given Alice is a registered customer
    And the exchange rate provider is down
    When the customer orders in "USD"
      | Sku  | Quantity |
      | BOOK | 1        |
    Then it is refused with "EXTERNAL_SERVICE_FAILED"
    And the stock of "BOOK" is 10
    And no notification is published
