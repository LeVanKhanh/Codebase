# Specs Docs:
#   docs/TpdTemplate.Specs/Features/Settings/site-settings-defaults-specs.md
Feature: GetSiteSettings

  # Validates: BR5, SETTINGS:BR2
  @SDF_ANY_SIT_HP_001
  Scenario: Reading the settings
    Given nobody has changed the site settings
    And nobody is signed in
    When the site settings are read
    Then the language is "device" and the appearance is "ByDevice"
    And the time zone of the shop is "Asia/Ho_Chi_Minh"
