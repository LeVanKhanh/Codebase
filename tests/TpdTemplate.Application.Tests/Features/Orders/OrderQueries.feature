# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Orders/order-queries-specs.md
Feature: OrderQueries
  GetOrderById, GetMyOrdersPaged and ExportOrders.

  Background:
    Given the products
      | Sku  | Stock | Price | Currency |
      | BOOK | 10    | 20.00 | EUR      |
    And Alice is a registered customer
    And the customer has ordered 1 "BOOK"
    And the customer has ordered 2 "BOOK"

  # Validates: BR1, BR2
  @OGT_CUS_ORD_HP_001
  Scenario: Read my order with its lines
    When order 2 is requested
    Then it succeeds
    And the order shows 2 x "Product BOOK" for 40.00 "EUR"

  # Validates: BR1, VR1
  @OGT_CUS_ORD_PM_001
  Scenario: Someone else's order is not found
    Given Bob is a registered customer
    When order 1 is requested
    Then the resource is not found

  # Validates: BR1
  @OGT_ADM_ORD_PM_002
  Scenario: An administrator reads any order
    Given Root is signed in as administrator
    When order 1 is requested
    Then it succeeds

  # Validates: BR3, BR4, BR5
  @OLS_CUS_ORD_HP_001
  Scenario: List my orders, newest first
    When page 1 of my orders is requested with 1 per page
    Then the page shows order 2 out of 2

  # Validates: BR3
  @OLS_CUS_ORD_PM_001
  Scenario: Other customers' orders are not listed
    Given Bob is a registered customer
    When page 1 of my orders is requested with 10 per page
    Then the page is empty

  # Validates: BR5
  @OLS_CUS_ORD_BR_001
  Scenario: A page far beyond the end is empty
    When page 2147483647 of my orders is requested with 50 per page
    Then it succeeds
    And the page is empty

  # Validates: BR7, BR8
  @OEX_ADM_ORD_HP_001
  Scenario: Export the orders of a period
    Given Root is signed in as administrator
    When the orders from "2026-03-10" to "2026-03-10" are exported
    Then the file "orders_20260310_20260310.xlsx" has 2 order rows
    When the orders from "2026-03-11" to "2026-03-12" are exported
    Then the file "orders_20260311_20260312.xlsx" has 0 order rows

  # Validates: BR7, SETTINGS:BR9
  # On 29 March 2026 the clocks in Beirut go from 23:59 to 1:00: that day has no 0:00, and 23 hours.
  @OEX_ADM_ORD_BR_001
  Scenario Outline: A day of the export is a day of the shop
    Given the time zone of the shop is "<Time zone>"
    And it is "<Moment>" in UTC
    And the customer has ordered 1 "BOOK"
    When the orders from "2026-03-29" to "2026-03-29" are exported
    Then the file "orders_20260329_20260329.xlsx" has <Rows> order rows

    Examples:
      | Time zone        | Moment           | Rows |
      | Asia/Ho_Chi_Minh | 2026-03-28 16:59 | 0    |
      | Asia/Ho_Chi_Minh | 2026-03-28 17:00 | 1    |
      | Asia/Ho_Chi_Minh | 2026-03-29 16:59 | 1    |
      | Asia/Ho_Chi_Minh | 2026-03-29 17:00 | 0    |
      | Asia/Beirut      | 2026-03-28 21:59 | 0    |
      | Asia/Beirut      | 2026-03-28 22:00 | 1    |
      | Asia/Beirut      | 2026-03-29 20:59 | 1    |
      | Asia/Beirut      | 2026-03-29 21:00 | 0    |

  # Validates: BR8
  @OEX_ADM_ORD_BR_002
  Scenario: The time in the file is the time at the shop
    Given the time zone of the shop is "Asia/Ho_Chi_Minh"
    And it is "2026-03-28 17:30" in UTC
    And the customer has ordered 1 "BOOK"
    When the orders from "2026-03-29" to "2026-03-29" are exported
    Then the file says that the order was placed on "2026-03-29 00:30"

  # Validates: VR2, VR3
  @OEX_ADM_ORD_FV_001
  Scenario Outline: The period of an export
    When the orders from "<From>" to "<To>" are requested as a file
    Then validation fails on "<Property>" with "<Message>"

    Examples:
      | From       | To         | Property | Message                                                                  |
      | 0001-01-01 | 0001-01-01 | From     | From must be provided.                                                   |
      | 2026-03-11 | 2026-03-10 | To       | 'To' must not be before 'From', and the period cannot exceed 366 days.   |
      | 2026-01-01 | 2027-01-02 | To       | 'To' must not be before 'From', and the period cannot exceed 366 days.   |

  # Validates: BR7
  @OEX_ADM_ORD_EC_001
  Scenario Outline: The last representable day can be exported
    Given the time zone of the shop is "<Time zone>"
    When the orders from "9999-12-31" to "9999-12-31" are requested as a file
    Then it succeeds

    Examples:
      | Time zone        |
      | Asia/Ho_Chi_Minh |
      | America/New_York |
