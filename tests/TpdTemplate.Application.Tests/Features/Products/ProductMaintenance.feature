# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Products/product-maintenance-specs.md
Feature: ProductMaintenance
  ProductUpdate, ProductDelete, GetProductById, GetProductsPaged and CategoryAdd.

  Background:
    Given the products
      | Sku  | Stock | Price | Currency |
      | BOOK | 10    | 20.00 | EUR      |
      | KEYB | 3     | 99.00 | EUR      |

  # Validates: BR2, BR5
  @PUP_ADM_PRD_HP_001
  Scenario: Rename a product
    Given Root is signed in as administrator
    When the product "BOOK" is renamed to "DDD"
    Then it succeeds
    And the product "BOOK" is named "DDD" in category "Books"

  # Validates: VR4
  @PUP_ADM_PRD_NF_001
  Scenario: An unknown product cannot be renamed
    When an unknown product is renamed
    Then the resource is not found

  # Validates: BR3
  @PDL_ADM_PRD_HP_001
  Scenario: A deleted product disappears from the catalogue
    When the product "BOOK" is deleted
    Then it succeeds
    And the catalogue sorted by "sku" shows "KEYB"

  # Validates: BR4, VR5
  @PDL_ADM_PRD_BR_001
  Scenario: A product in a pending order cannot be deleted
    Given Alice is a registered customer
    And the customer has ordered 1 "BOOK"
    When the product "BOOK" is deleted
    Then it is refused with "PRODUCT_HAS_PENDING_ORDERS"

  # Validates: BR7
  @PLS_ANY_PRD_HP_001
  Scenario: The catalogue is sorted on request
    Then the catalogue sorted by "stockQuantity" shows "KEYB, BOOK"

  # Validates: BR7, VR6
  @PLS_ANY_PRD_FV_001
  Scenario: Only listed columns are sortable
    When the catalogue is sorted by "CreatedBy"
    Then validation fails on "OrderBy" with "Cannot sort by 'CreatedBy'."

  # Validates: BR9, VR9
  @CAD_ADM_CAT_BR_001
  Scenario: Category names are unique
    When the category " Books " is added
    Then validation fails on "Name" with "A category named 'Books' already exists."

  # Validates: BR11, VR11
  @PRD_ANY_PRD_BR_001
  Scenario: Two people changing the same product do not overwrite each other
    When two people change the stock of "BOOK" at the same time
    Then it is refused with "CONCURRENCY_CONFLICT"
