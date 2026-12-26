<#
.SYNOPSIS
  Validate the SDD agent suite's files WITHOUT any login.

.DESCRIPTION
  Checks, using only local files (no az, no Python, no Claude login):
   [1] every agent folder has its responsibility.md; every registered agent also has a SKILL.md
   [2] the connector exposes tools (parsed from connector_server.py)
   [3] every registered agent's tool grants resolve to real connector tools
   [4] the grounding documents the agents route through exist
  Exits 1 on a finding. eng/verify-agents.py is the fuller check that CI runs; for the live data layer
  run verify.cmd (needs `az login`).

.NOTES
  powershell -ExecutionPolicy Bypass -File TpdTemplate.Agents\ConnectorAgent\test-agents.ps1
#>
$ErrorActionPreference = 'Stop'
$ConnDir   = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot  = (Resolve-Path (Join-Path $ConnDir '..\..')).Path
$AgentsDir = Join-Path $RepoRoot 'TpdTemplate.Agents'
$RegDir    = Join-Path $RepoRoot '.claude\agents'
$Server    = Join-Path $ConnDir 'connector_server.py'
$script:bad = 0

function Show-Check($label, $isOk, $detail) {
  if ($isOk) { Write-Host ("  [ok]   {0,-44} {1}" -f $label, $detail) -ForegroundColor Green }
  else       { Write-Host ("  [FAIL] {0,-44} {1}" -f $label, $detail) -ForegroundColor Red; $script:bad++ }
}

Write-Host "== SDD agents readiness (no login needed) ==" -ForegroundColor Cyan

# [1] definitions
Write-Host "`n[1] Agent definitions" -ForegroundColor Cyan
$folders = Get-ChildItem $AgentsDir -Directory -Filter '*Agent'
foreach ($f in $folders) {
  Show-Check $f.Name (Test-Path (Join-Path $f.FullName 'responsibility.md')) 'responsibility.md'
}
$registered = Get-ChildItem $RegDir -Filter '*-agent.md'
foreach ($r in $registered) {
  $skills = @([regex]::Matches((Get-Content $r.FullName -Raw), 'TpdTemplate\.Agents/\w+Agent/SKILL\.md') |
              ForEach-Object { $_.Value } | Sort-Object -Unique)
  $isOk = $skills.Count -gt 0 -and -not ($skills | Where-Object { -not (Test-Path (Join-Path $RepoRoot $_)) })
  Show-Check $r.BaseName $isOk ("manual: " + ($skills -join ', '))
}

# [2] connector tools (parse the server file; no Python required)
$serverText = Get-Content $Server -Raw
$tools = @([regex]::Matches($serverText, 'name="([a-z0-9_]+)",\s*description') |
           ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique)
Write-Host "`n[2] Connector tools" -ForegroundColor Cyan
Show-Check 'connector_server.py' ($tools.Count -gt 0) "$($tools.Count) tools exposed"
Write-Host ("         " + ($tools -join ', '))

# [3] tool grants resolve to real tools
Write-Host "`n[3] Tool grants resolve to real connector tools" -ForegroundColor Cyan
foreach ($r in $registered) {
  $grants = @([regex]::Matches((Get-Content $r.FullName -Raw), 'mcp__connector__([a-z0-9_]+)') |
              ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique)
  $missing = @($grants | Where-Object { $tools -notcontains $_ })
  $detail = if ($missing.Count) { "MISSING from connector: $($missing -join ', ')" } else { "$($grants.Count) grants" }
  Show-Check $r.BaseName ($missing.Count -eq 0) $detail
}

# [4] grounding documents
Write-Host "`n[4] Grounding documents" -ForegroundColor Cyan
foreach ($d in 'docs\TpdTemplate.Specs\Features\README.md',
               'docs\TpdTemplate.Specs\Support\ticket-analysis-playbook.md',
               'docs\TpdTemplate.Specs\Support\ticket-closing-actions.md',
               'docs\TpdTemplate.Architecture\ArchitectureDesign') {
  Show-Check (Split-Path $d -Leaf) (Test-Path (Join-Path $RepoRoot $d)) $d
}

Write-Host ""
if ($script:bad) { Write-Host "$($script:bad) finding(s)." -ForegroundColor Red; exit 1 }
Write-Host "All checks passed." -ForegroundColor Green
Write-Host "Next: eng\verify-agents.py (drift checks), verify.cmd (live checks, needs az login)."
