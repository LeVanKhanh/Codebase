# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Settings/my-settings-change-specs.md
Feature: MySettingsChange

  # Validates: BR1, BR2
  @MSC_ANY_SET_HP_001
  Scenario Outline: The first change of a setting
    Given Bob is signed in
    And he is not registered as a customer
    When the own setting "<Setting>" is changed to "<Value>"
    Then it succeeds
    And the own setting "<Setting>" is "<Value>"
    And the other own settings are not set

    Examples:
      | Setting    | Value            |
      | Language   | vi               |
      | Language   | site             |
      | Appearance | Dark             |
      | Appearance | BySite           |
      | TimeZone   | Asia/Ho_Chi_Minh |
      | TimeZone   | device           |

  # Validates: BR4
  @MSC_ANY_SET_BR_001
  Scenario: The other settings stay
    Given Bob is signed in
    And his own setting "Language" has been changed to "vi"
    And his own setting "TimeZone" has been changed to "Asia/Tokyo"
    When the own setting "Appearance" is changed to "Dark"
    Then the own setting "Language" is "vi"
    And the own setting "Appearance" is "Dark"
    And the own setting "TimeZone" is "Asia/Tokyo"

  # Validates: BR1
  @MSC_ANY_SET_BR_002
  Scenario: Everybody has settings of their own
    Given Bob is signed in
    And his own setting "Language" has been changed to "vi"
    When Root, an administrator, changes the own setting "Language" to "en"
    Then the own setting "Language" of Bob is "vi"
    And the own setting "Language" of Root is "en"

  # Validates: BR10
  @MSC_ANY_SET_BR_003
  Scenario: Not in the change history
    Given Bob is signed in
    And his own setting "Language" has been changed to "vi"
    When the own setting "Language" is changed to "en"
    Then the change history is empty

  # Validates: VR4
  # The first row of its examples, settings that are not set yet, needs the unique index of SQL Server: see the testing plan.
  @MSC_ANY_SET_BR_016
  Scenario: Two changes at the same moment
    Given Bob is signed in
    And his own setting "Language" has been changed to "en"
    When the own setting "Language" is changed to "vi" while he is changing his settings on another device
    Then the one that is saved last is refused with "CONCURRENCY_CONFLICT"
    And the own setting "Language" is "vi"

  # Validates: VR1
  @MSC_ANY_SET_FV_001
  Scenario Outline: A language that cannot be one
    Given Bob is signed in
    When the own setting "Language" is changed to "<Value>"
    Then the outcome for the language "<Value>" is "<Outcome>"

    Examples:
      | Value  | Outcome |
      | site   | success |
      | device | success |
      | vi     | success |
      | fil    | success |
      | v      | refused |
      | viet   | refused |
      | VI     | refused |
      | v1     | refused |
      |        | refused |

  # Validates: VR2
  @MSC_ANY_SET_FV_002
  Scenario: A brightness that does not exist
    Given Bob is signed in
    When the own setting "Appearance" is changed to the unknown value 5
    Then validation fails on "Appearance" with "Appearance must be BySite, ByDevice, Light or Dark."
    And the own setting "Appearance" is not set

  # Validates: VR3
  @MSC_ANY_SET_FV_003
  Scenario Outline: A time zone that cannot be one
    Given Bob is signed in
    When the own setting "TimeZone" is changed to <Value>
    Then the outcome for the time zone <Value> is "<Outcome>"

    Examples:
      | Value                              | Outcome |
      | "device"                           | success |
      | "America/Argentina/ComodRivadavia" | success |
      | "Etc/GMT+7"                        | success |
      | a name of 64 letters               | success |
      | a name of 65 letters               | refused |
      | "Asia/Ho Chi Minh"                 | refused |
      | "Asia/Hồ_Chí_Minh"                 | refused |
      | ""                                 | refused |

  # Validates: VR5
  @MSC_ANY_SET_FV_004
  Scenario: A change that names no setting
    Given Bob is signed in
    And his own setting "Language" has been changed to "vi"
    When the own settings are changed without naming one
    Then validation fails on "Settings" with "Name at least one setting to change."
    And the own setting "Language" is "vi"
    And the own setting "Appearance" is not set
    And the own setting "TimeZone" is not set
