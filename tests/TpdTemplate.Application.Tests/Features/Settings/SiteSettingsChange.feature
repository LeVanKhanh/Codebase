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
      | Setting    | Before           | Value        |
      | Language   | device           | vi           |
      | Appearance | ByDevice         | Dark         |
      | TimeZone   | Asia/Ho_Chi_Minh | Europe/Paris |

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
  Scenario: The other settings stay
    Given Root is signed in as administrator
    And the site setting "Language" has been changed to "vi"
    And the site setting "TimeZone" has been changed to "Europe/Paris"
    When the site setting "Appearance" is changed to "Dark"
    Then the site setting "Language" is "vi"
    And the site setting "Appearance" is "Dark"
    And the site setting "TimeZone" is "Europe/Paris"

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

  # Validates: BR9, BR10, MAINT:BR14
  @SSC_ADM_SET_BR_014
  Scenario: Today moves back by a day
    Given Root is signed in as administrator
    And it is "2026-03-10 02:00" in UTC
    And a product "PEN" is added with stock 5 at 2.50 "EUR"
    When the site setting "TimeZone" is changed to "America/New_York"
    Then the catalogue says that "PEN" cannot be ordered
    When it is "2026-03-10 04:00" in UTC
    Then the catalogue says that "PEN" can be ordered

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
    And the site setting "TimeZone" is "Asia/Ho_Chi_Minh"
    And the history of the site settings is empty

  # Validates: BR2, VR5
  @SSC_ADM_SET_FV_004
  Scenario Outline: A time zone that is none
    Given Root is signed in as administrator
    When the site setting "TimeZone" is changed to "<Value>"
    Then the outcome for the time zone "<Value>" is "<Outcome>"

    Examples:
      | Value                          | Outcome |
      | Europe/Paris                   | success |
      | Asia/Saigon                    | success |
      | America/Argentina/Rio_Gallegos | success |
      | Mars/Base                      | refused |
      | device                         | refused |
      | SE Asia Standard Time          | refused |
      | UTC+12                         | refused |
      |                                | refused |
