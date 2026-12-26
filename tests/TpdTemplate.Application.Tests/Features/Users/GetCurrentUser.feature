# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Users/user-current-specs.md
Feature: GetCurrentUser

  # Validates: BR1, BR3
  @UGT_ADM_USR_HP_001
  Scenario: An administrator who is not a customer is recognised
    Given Root is signed in as administrator
    When the signed-in user asks who they are
    Then they are an administrator

  # Validates: BR1
  @UGT_ANY_USR_HP_001
  Scenario: Anyone else is not an administrator
    Given Bob is signed in
    When the signed-in user asks who they are
    Then they are not an administrator
