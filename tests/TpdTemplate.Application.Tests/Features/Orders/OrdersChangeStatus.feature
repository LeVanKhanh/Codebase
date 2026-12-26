# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Orders/order-change-status-specs.md
Feature: OrdersChangeStatus

  Background:
    Given the products
      | Sku  | Stock | Price | Currency |
      | BOOK | 10    | 20.00 | EUR      |
    And Alice is a registered customer
    And the customer has ordered 4 "BOOK"

  # Validates: BR1, BR3, BR6
  @OCS_ADM_ORD_HP_001
  Scenario: An administrator confirms an order
    Given Root is signed in as administrator
    When order 1 is changed to "Confirmed"
    Then it succeeds
    And order 1 is "Confirmed"
    And the stock of "BOOK" is 6
    And the history of order 1 shows "Status" going from "Pending" to "Confirmed" by "Test|Root"

  # Validates: BR1, BR4, BR5
  @OCS_CUS_ORD_HP_002
  Scenario: Cancelling gives the stock back in the same save
    When order 1 is changed to "Cancelled"
    Then it succeeds
    And order 1 is "Cancelled"
    And the stock of "BOOK" is 10

  # Validates: BR1, BR5
  @OCS_CUS_ORD_BR_001
  Scenario: The stock is given back even when the product was deleted since
    Given Root is signed in as administrator
    And order 1 is changed to "Confirmed"
    And the product "BOOK" is deleted
    When order 1 is changed to "Cancelled"
    Then it succeeds
    And the stock of "BOOK" is 10

  # Validates: BR1, BR2, VR5
  @OCS_CUS_ORD_BR_002
  Scenario: The batch is all or nothing
    Given the customer has ordered 1 "BOOK"
    And order 1 is changed to "Cancelled"
    When orders 1 and 2 are changed to "Cancelled"
    Then it is refused with "ORDER_NOT_ELIGIBLE"
    And order 2 is "Pending"
    And the stock of "BOOK" is 9

  # Validates: BR3, VR3
  @OCS_CUS_ORD_PM_001
  Scenario: A customer cannot confirm
    When order 1 is changed to "Confirmed"
    Then it is refused with "ORDER_CONFIRM_FORBIDDEN"
    And order 1 is "Pending"

  # Validates: BR4, VR4
  @OCS_CUS_ORD_PM_002
  Scenario: Someone else's order is not found
    Given Bob is a registered customer
    When order 1 is changed to "Cancelled"
    Then it is refused with "ORDER_NOT_FOUND"
    And order 1 is "Pending"

  # Validates: BR1, VR2
  @OCS_CUS_ORD_FV_001
  Scenario: An order cannot go back to pending
    When order 1 is changed to "Pending"
    Then validation fails on "Status" with "An order can only be changed to Confirmed or Cancelled."
