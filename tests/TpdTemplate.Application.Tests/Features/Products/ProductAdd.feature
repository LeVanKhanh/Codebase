# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Products/product-add-specs.md
Feature: ProductAdd

  Background:
    Given the products
      | Sku  | Stock | Price | Currency |
      | BOOK | 10    | 20.00 | EUR      |

  # Validates: BR2, BR3
  @PAD_ADM_PRD_HP_001
  Scenario: Add a product with its first price
    When a product " pen " is added with stock 5 at 2.50 "eur"
    Then it succeeds
    And the product "PEN" costs 2.50 "EUR" today

  # Validates: BR2, BR5, VR1, VR3, VR7, VR8, VR9
  @PAD_ADM_PRD_FV_001
  Scenario Outline: Field validation
    When a product "<Sku>" is added with stock <Stock> at <Price> "<Currency>"
    Then validation fails on "<Property>" with "<Message>"

    Examples:
      | Sku  | Stock | Price | Currency | Property      | Message                                        |
      |      | 1     | 1     | EUR      | Sku           | Sku must be provided.                          |
      | book | 1     | 1     | EUR      | Sku           | A product with SKU 'BOOK' already exists.      |
      | PEN  | -1    | 1     | EUR      | StockQuantity | StockQuantity cannot be negative.              |
      | PEN  | 1     | 0     | EUR      | Price         | Price must be greater than 0.                  |
      | PEN  | 1     | 0.001 | EUR      | Price         | Price must be greater than 0.                  |
      | PEN  | 1     | 1     | EU       | Currency      | Currency must be a three-letter ISO 4217 code. |

  # Validates: BR2, VR3
  @PAD_ADM_PRD_BR_001
  Scenario: The SKU of a deleted product stays reserved
    Given the product "BOOK" is deleted
    When a product "BOOK" is added with stock 1 at 1 "EUR"
    Then validation fails on "Sku" with "A product with SKU 'BOOK' already exists."

  # Validates: BR3, SETTINGS:BR9
  @PAD_ADM_PRD_BR_002
  Scenario Outline: The first price starts on the day it is at the shop
    Given the time zone of the shop is "<Time zone>"
    And it is "2026-03-10 18:00" in UTC
    When a product "PEN" is added with stock 5 at 2.50 "EUR"
    Then the first price of "PEN" starts on "<Day>"
    And the product "PEN" costs 2.50 "EUR" today

    Examples:
      | Time zone        | Day        |
      | Asia/Ho_Chi_Minh | 2026-03-11 |
      | America/New_York | 2026-03-10 |

  # Validates: BR4, VR6
  @PAD_ADM_PRD_FV_002
  Scenario: The category must exist
    When a product is added to an unknown category
    Then validation fails on "CategoryId" with "Category 999 does not exist."

  # Validates: BR6, BR7
  @PAD_ADM_PRD_HP_002
  Scenario: Add a product with a description and a picture
    When a product "PEN" is added with the description " Blue ink " and the picture "pen.webp"
    Then it succeeds
    And the product "PEN" has the description "Blue ink" and the picture "pen.webp"

  # Validates: BR7, VR11, VR12
  @PAD_ADM_PRD_FV_003
  Scenario Outline: A description or a picture that is not valid
    When a product "PEN" is added with a <Property> of "<Value>"
    Then validation fails on "<Property>" with "<Message>"

    Examples:
      | Property    | Value                        | Message                                                                       |
      | Description | 201 letters                  | Description must be at most 200 characters long.                              |
      | Picture     | https://example.com/pen.webp | Picture must be a file name such as 'latte.webp', at most 64 characters long. |
