# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Settings/site-settings-change-specs.md
Feature: SiteSettingsChange

  # Validates: BR2, BR4
  @SSC_ADM_SET_HP_001
  Scenario Outline: The first change of a setting
    Given Root is signed in as administrator
    When the site setting "<Setting>" is changed to "<Value>"
    Then it succeeds
    And the site setting "<Setting>" is "<Value>"
    And the history of the site settings shows "<Setting>" going from "<Before>" to "<Value>" by "Test|Root"

    Examples:
      | Setting    | Before   | Value |
      | Language   | device   | vi    |
      | Appearance | ByDevice | Dark  |

  # Validates: BR2, BR4
  @SSC_ADM_SET_HP_002
  Scenario: Back to "By device"
    Given Root is signed in as administrator
    And the site setting "Language" has been changed to "vi"
    When the site setting "Language" is changed to "device"
    Then it succeeds
    And the site setting "Language" is "device"
    And the history of the site settings shows "Language" going from "vi" to "device" by "Test|Root"

  # Validates: BR3
  @SSC_ADM_SET_BR_001
  Scenario: The other setting stays
    Given Root is signed in as administrator
    And the site setting "Language" has been changed to "vi"
    When the site setting "Appearance" is changed to "Dark"
    Then the site setting "Language" is "vi"
    And the site setting "Appearance" is "Dark"

  # Validates: BR4
  @SSC_ADM_SET_BR_002
  Scenario: A value that a setting already has
    Given Root is signed in as administrator
    When the site setting "Language" is changed to "device"
    Then it succeeds
    And the history of the site settings is empty

  # Validates: VR3
  @SSC_ADM_SET_BR_009
  Scenario: Two changes at the same moment
    Given Root is signed in as administrator
    When the site setting "Language" is changed to "vi" while someone else is changing the site settings
    Then the one who saves last is refused with "CONCURRENCY_CONFLICT"

  # Validates: VR1
  @SSC_ADM_SET_FV_001
  Scenario Outline: A language that cannot be one
    Given Root is signed in as administrator
    When the site setting "Language" is changed to "<Value>"
    Then the outcome for the language "<Value>" is "<Outcome>"

    Examples:
      | Value | Outcome |
      | v     | refused |
      | vi    | success |
      | fil   | success |
      | viet  | refused |
      | VI    | refused |
      | v1    | refused |
      |       | refused |

  # Validates: VR2
  @SSC_ADM_SET_FV_002
  Scenario: Neither light nor dark
    Given Root is signed in as administrator
    When the site setting "Appearance" is changed to the unknown value 4
    Then validation fails on "Appearance" with "Appearance must be ByDevice, Light or Dark."
    And the site setting "Appearance" is "ByDevice"

  # Validates: VR4
  @SSC_ADM_SET_FV_003
  Scenario: A change that names no setting
    Given Root is signed in as administrator
    When the site settings are changed without naming one
    Then validation fails on "Settings" with "Name at least one setting to change."
    And the site setting "Language" is "device"
    And the site setting "Appearance" is "ByDevice"
    And the history of the site settings is empty
