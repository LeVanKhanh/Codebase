# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Settings/my-settings-follow-specs.md
Feature: GetMySettings

  # Validates: BR2, MYSET:BR1
  @MSF_ANY_SET_HP_001
  Scenario Outline: Reading one's own settings
    Given Bob is signed in
    And his own setting "Language" has been changed to "vi"
    When <Who> reads their own settings
    Then the own setting "Language" is "<Language>"
    And the own settings "Appearance" and "TimeZone" are not set

    Examples:
      | Who                    | Language |
      | Bob                    | vi       |
      | Root, an administrator | not set  |
