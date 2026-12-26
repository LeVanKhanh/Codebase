# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Customers/customer-register-specs.md
Feature: CustomerRegister
  CustomerRegister and GetMyCustomer.

  # Validates: BR1, BR2, BR4
  @CRG_ANY_CUS_HP_001
  Scenario: Register with the identity of the token
    Given Alice is signed in
    When they register as " Alice Martin "
    Then it succeeds
    And their customer record shows "Alice Martin" and "alice@example.com"

  # Validates: BR2, VR4
  @CRG_ANY_CUS_BR_001
  Scenario: An identity registers once
    Given Alice is a registered customer
    When they register as "Alice Again"
    Then it is refused with "CUSTOMER_ALREADY_REGISTERED"

  # Validates: VR3
  @CRG_ANY_CUS_BR_002
  Scenario: An account without a verified e-mail address cannot register
    Given Alice is signed in
    And their account has no verified e-mail address
    When they register as "Alice"
    Then it is refused with "CUSTOMER_EMAIL_MISSING"

  # Validates: VR1
  @CRG_ANY_CUS_FV_001
  Scenario: The name is mandatory
    Given Alice is signed in
    When they register as ""
    Then validation fails on "FullName" with "FullName must be provided."

  # Validates: VR2
  @CRG_ANY_CUS_FV_002
  Scenario: The name has a maximum length
    Given Alice is signed in
    When they register with a name of 129 characters
    Then validation fails on "FullName" with "FullName must be at most 128 characters long."

  # Validates: BR4, VR6
  @CGT_ANY_CUS_NF_001
  Scenario: Nobody sees the record of another person
    Given Alice is a registered customer
    And Bob is signed in
    When their customer record is requested
    Then the resource is not found
    And it is refused with "CUSTOMER_NOT_REGISTERED"
