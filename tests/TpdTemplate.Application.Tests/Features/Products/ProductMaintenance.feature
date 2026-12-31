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

  # Validates: BR2, BR15, BR16
  @PUP_ADM_PRD_HP_002
  Scenario: Describe a product, then take the description away
    Given Root is signed in as administrator
    When the product "BOOK" gets the description " Printed on paper " and the picture "book.webp"
    Then it succeeds
    And the product "BOOK" has the description "Printed on paper" and the picture "book.webp"
    When the product "BOOK" is updated without a description and a picture
    Then the product "BOOK" has no description and no picture

  # Validates: BR12
  @PUP_ADM_PRD_BR_001
  Scenario: A new description is recorded
    Given Root is signed in as administrator
    When the product "BOOK" gets the description "Printed on paper" and the picture "book.webp"
    Then the history of product "BOOK" shows "Description" and "Picture", changed by "Test|Root"

  # Validates: BR16, VR12, VR13
  @PUP_ADM_PRD_FV_001
  Scenario Outline: A description or a picture that is not valid
    Given Root is signed in as administrator
    When the product "BOOK" is updated with a <Property> of "<Value>"
    Then the outcome on "<Property>" is "<Outcome>"

    Examples:
      | Property    | Value                         | Outcome                                                                       |
      | Description | 200 letters                   | success                                                                       |
      | Description | 201 letters                   | Description must be at most 200 characters long.                              |
      | Picture     | 59 letters and .webp          | success                                                                       |
      | Picture     | 60 letters and .webp          | Picture must be a file name such as 'latte.webp', at most 64 characters long. |
      | Picture     | https://example.com/book.webp | Picture must be a file name such as 'latte.webp', at most 64 characters long. |
      | Picture     | ../book.webp                  | Picture must be a file name such as 'latte.webp', at most 64 characters long. |
      | Picture     | book.svg                      | Picture must be a file name such as 'latte.webp', at most 64 characters long. |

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

  # Validates: BR6, BR13
  @PLS_ANY_PRD_HP_002
  Scenario Outline: The search forgives missing accents
    Given the described products
      | Sku     | Name          | Description          |
      | CF-MILK | Cà phê sữa đá | Cà phê phin, sữa đặc |
      | TE-PEAC | Trà đào       | Trà đen, hương thảo  |
    When somebody searches the catalogue for "<Search>"
    Then the catalogue shows "<Found>"

    Examples:
      | Search     | Found   |
      | ca phe     | CF-MILK |
      | CÀ PHÊ SỮA | CF-MILK |
      | sua da     | CF-MILK |
      | dao        | TE-PEAC |
      | huong thao | TE-PEAC |
      | te-p       | TE-PEAC |

  # Validates: BR13
  @PLS_ANY_PRD_EC_001
  Scenario: A search with something that is no character
    Given the described products
      | Sku     | Name    | Description         |
      | TE-PEAC | Trà đào | Trà đen, hương thảo |
    When somebody searches the catalogue for "dao" with the code U+FFFE in it
    Then the catalogue shows "TE-PEAC"

  # Validates: VR14
  @PLS_ANY_PRD_FV_002
  Scenario Outline: The length of a search
    When somebody searches the catalogue for "<Search>"
    Then the outcome on "Search" is "<Outcome>"

    Examples:
      | Search      | Outcome                                     |
      | 100 letters | success                                     |
      | 101 letters | Search must be at most 100 characters long. |

  # Validates: BR14
  @PLS_ANY_PRD_BR_001
  Scenario Outline: Whether a product can be ordered
    Given a product "PEN" with <Stock> units and a price from <From>
    When somebody reads the catalogue
    Then "PEN" <Result>

    Examples:
      | Stock | From     | Result            |
      | 1     | today    | can be ordered    |
      | 0     | today    | cannot be ordered |
      | 1     | tomorrow | cannot be ordered |

  # Validates: BR1, BR14
  @PLS_ANY_PRD_PM_001
  Scenario Outline: Who reads the catalogue, and who sees the stock
    Given <Person>
    When somebody reads the catalogue
    Then it succeeds
    And the stock of "BOOK" there is <Stock>

    Examples:
      | Person                             | Stock     |
      | somebody is not signed in          | not given |
      | Alice is a registered customer     | not given |
      | Root is signed in as administrator | 10        |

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
