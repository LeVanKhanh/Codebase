# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Products/product-stock-adjust-specs.md
Feature: ProductStockAdjust

  Background:
    Given the products
      | Sku  | Stock | Price  | Currency |
      | BOOK | 10    | 20.00  | EUR      |
      | KEYB | 3     | 100.00 | EUR      |

  # Validates: BR2, BR5
  @PSA_ADM_STK_HP_001
  Scenario Outline: Units are added or taken away, and the change is recorded
    Given Root is signed in as administrator
    When the stock of "BOOK" is adjusted by <Quantity>
    Then it succeeds
    And the adjustment reports a stock of <Stock>
    And the stock of "BOOK" is <Stock>
    And the history of product "BOOK" shows "Stock" going from "10" to "<Stock>" by "Test|Root"

    Examples:
      | Quantity | Stock |
      | 5        | 15    |
      | -4       | 6     |

  # Validates: BR3, VR3
  @PSA_ADM_STK_BR_001
  Scenario Outline: The stock never goes below zero
    Given Root is signed in as administrator
    When the stock of "KEYB" is adjusted by <Quantity>
    Then the outcome is "<Outcome>"
    And the stock of "KEYB" is <Stock>

    Examples:
      | Quantity | Outcome                          | Stock |
      | -2       | success                          | 1     |
      | -3       | success                          | 0     |
      | -4       | PRODUCT_ADJUSTMENT_EXCEEDS_STOCK | 3     |

  # Validates: BR2
  @PSA_ADM_STK_BR_002
  Scenario: Units sold in the meantime stay sold
    Given Alice is a registered customer
    And the customer has ordered 3 "BOOK"
    And Root is signed in as administrator
    When the stock of "BOOK" is adjusted by 5
    Then it succeeds
    And the stock of "BOOK" is 12

  # Validates: VR3
  @PSA_ADM_STK_BR_003
  Scenario: The refusal carries the numbers
    Given Root is signed in as administrator
    When the stock of "KEYB" is adjusted by -4
    Then it is refused with "PRODUCT_ADJUSTMENT_EXCEEDS_STOCK"
    And the diagnostic shows an adjustment of -4 on "KEYB" with 3 in stock

  # Validates: VR5
  @PSA_ADM_STK_BR_004
  Scenario: An adjustment and another change at the same moment do not overwrite each other
    Given Root is signed in as administrator
    When the stock of "BOOK" is adjusted by 5 while someone else is changing the same product
    Then the one who saves last is refused with "CONCURRENCY_CONFLICT"
    And the stock of "BOOK" is 15

  # Validates: BR4, VR1
  @PSA_ADM_STK_EC_001
  Scenario: The largest adjustment is accepted, up and down
    Given Root is signed in as administrator
    And the stock of "BOOK" has been adjusted by 10000
    When the stock of "BOOK" is adjusted by -10000
    Then it succeeds
    And the stock of "BOOK" is 10

  # Validates: BR9, VR4
  @PSA_ADM_STK_EC_002
  Scenario Outline: The stock has a highest value
    Given Root is signed in as administrator
    And the products
      | Sku  | Stock     | Price | Currency |
      | MANY | 999999999 | 1.00  | EUR      |
    When the stock of "MANY" is adjusted by <Quantity>
    Then the outcome is "<Outcome>"
    And the stock of "MANY" is <Stock>

    Examples:
      | Quantity | Outcome                | Stock      |
      | 1        | success                | 1000000000 |
      | 2        | PRODUCT_STOCK_TOO_HIGH | 999999999  |

  # Validates: BR4, BR9, VR4
  @PSA_ADM_STK_EC_003
  Scenario: Units can be taken away from a stock above the highest value
    Given Root is signed in as administrator
    And the products
      | Sku  | Stock      | Price | Currency |
      | HUGE | 1000000005 | 1.00  | EUR      |
    When the stock of "HUGE" is adjusted by -1
    Then it succeeds
    And the stock of "HUGE" is 1000000004

  # Validates: BR4, VR1
  @PSA_ADM_STK_FV_001
  Scenario Outline: Nothing, or too much at once
    Given Root is signed in as administrator
    When the stock of "BOOK" is adjusted by <Quantity>
    Then validation fails on "Quantity" with "Quantity must be between -10000 and 10000, and not 0."
    And the stock of "BOOK" is 10

    Examples:
      | Quantity    |
      | 0           |
      | 10001       |
      | -10001      |
      | -2147483648 |

  # Validates: VR2
  @PSA_ADM_STK_NF_001
  Scenario: An unknown product cannot be adjusted
    Given Root is signed in as administrator
    When the stock of an unknown product is adjusted
    Then the resource is not found

  # Validates: BR6, VR2
  @PSA_ADM_STK_NF_002
  Scenario: A deleted product cannot be adjusted
    Given Root is signed in as administrator
    And the product "BOOK" is deleted
    When the stock of "BOOK" is adjusted by 5
    Then the resource is not found
