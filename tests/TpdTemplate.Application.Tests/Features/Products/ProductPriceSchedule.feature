# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Products/product-price-schedule-specs.md
Feature: ProductPriceSchedule

  Background:
    Given today is "2026-03-10"
    And the products
      | Sku  | Stock | Price | Currency |
      | BOOK | 10    | 20.00 | EUR      |

  # Validates: BR5
  @PPS_ADM_PRC_HP_001
  Scenario Outline: The new price applies from its effective date
    Given the price of "BOOK" is scheduled to 25.00 "EUR" from "2026-04-01"
    When today becomes "<Today>"
    Then the catalogue shows "BOOK" at <Price>

    Examples:
      | Today      | Price |
      | 2026-03-31 | 20.00 |
      | 2026-04-01 | 25.00 |

  # Validates: BR5, SETTINGS:BR9, MAINT:BR6
  # On 29 March 2026 the clocks in Beirut go from 23:59 to 1:00: that day has no 0:00.
  @PPS_ADM_PRC_HP_002
  Scenario Outline: A new price starts at midnight at the shop
    Given the time zone of the shop is "<Time zone>"
    And the price of "BOOK" is scheduled to 25.00 "EUR" from "<Day>"
    When it is "<Moment>" in UTC
    Then the catalogue shows "BOOK" at <Price>

    Examples:
      | Time zone        | Day        | Moment           | Price |
      | Asia/Ho_Chi_Minh | 2026-04-01 | 2026-03-31 16:59 | 20.00 |
      | Asia/Ho_Chi_Minh | 2026-04-01 | 2026-03-31 17:00 | 25.00 |
      | America/New_York | 2026-04-01 | 2026-04-01 03:59 | 20.00 |
      | America/New_York | 2026-04-01 | 2026-04-01 04:00 | 25.00 |
      | Asia/Beirut      | 2026-03-29 | 2026-03-28 21:59 | 20.00 |
      | Asia/Beirut      | 2026-03-29 | 2026-03-28 22:00 | 25.00 |

  # Validates: VR1
  @PPS_ADM_PRC_FV_001
  Scenario: A price that rounds to nothing is refused
    When the price of "BOOK" is scheduled to 0.001 "EUR" from "2026-04-01"
    Then validation fails on "Price" with "Price must be greater than 0."

  # Validates: BR2, VR4
  @PPS_ADM_PRC_BR_001
  Scenario Outline: The past is read-only
    When the price of "BOOK" is scheduled to 25.00 "EUR" from "<EffectiveFrom>"
    Then the outcome is "<Outcome>"

    Examples:
      | EffectiveFrom | Outcome                  |
      | 2026-03-09    | PRODUCT_PRICE_NOT_FUTURE |
      | 2026-03-10    | PRODUCT_PRICE_NOT_FUTURE |
      | 2026-03-11    | success                  |

  # Validates: BR3, VR5
  @PPS_ADM_PRC_BR_002
  Scenario: Only one price can start on a given day
    Given the price of "BOOK" is scheduled to 25.00 "EUR" from "2026-04-01"
    When the price of "BOOK" is scheduled to 30.00 "EUR" from "2026-04-01"
    Then it is refused with "PRODUCT_PRICE_DUPLICATE"

  # Validates: BR4, VR6
  @PPS_ADM_PRC_BR_003
  Scenario: The currency of a product cannot change
    When the price of "BOOK" is scheduled to 25.00 "USD" from "2026-04-01"
    Then it is refused with "PRODUCT_PRICE_CURRENCY_CHANGED"

  # Validates: BR2, VR4, SETTINGS:BR9
  @PPS_ADM_PRC_BR_004
  Scenario Outline: Tomorrow is the tomorrow of the shop
    Given the time zone of the shop is "<Time zone>"
    And it is "2026-03-10 18:00" in UTC
    When the price of "BOOK" is scheduled to 25.00 "EUR" from "<EffectiveFrom>"
    Then the outcome is "<Outcome>"

    Examples:
      | Time zone        | EffectiveFrom | Outcome                  |
      | Asia/Ho_Chi_Minh | 2026-03-11    | PRODUCT_PRICE_NOT_FUTURE |
      | Asia/Ho_Chi_Minh | 2026-03-12    | success                  |
      | America/New_York | 2026-03-10    | PRODUCT_PRICE_NOT_FUTURE |
      | America/New_York | 2026-03-11    | success                  |
