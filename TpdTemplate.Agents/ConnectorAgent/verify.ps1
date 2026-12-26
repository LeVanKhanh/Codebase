<#
.SYNOPSIS
  Bootstrap + live-verify the TpdTemplate `connector` MCP server in one go.

.DESCRIPTION
  1. Checks prerequisites (Python 3.10+, Azure CLI, an `az login` session).
  2. Bootstraps the connector: creates .venv, installs requirements.txt, copies .env from .env.example.
  3. Runs verify_connector.py through the venv - the same tool handlers Claude Code drives -
     against the live systems (Azure DevOps, TpdTemplate API) and prints PASS/FAIL/SKIP.

.NOTES
  Run from anywhere. Double-click verify.cmd, or:
      powershell -ExecutionPolicy Bypass -File TpdTemplate.Agents\ConnectorAgent\verify.ps1
  Prerequisite you must do yourself first: install Python 3.10+ and run `az login`.
#>
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'

$ConnDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot = (Resolve-Path (Join-Path $ConnDir '..\..')).Path
$Venv     = Join-Path $ConnDir '.venv'
$VenvPy   = Join-Path $Venv 'Scripts\python.exe'
$Req      = Join-Path $ConnDir 'requirements.txt'
$EnvEx    = Join-Path $ConnDir '.env.example'
$EnvFile  = Join-Path $ConnDir '.env'
$Harness  = Join-Path $ConnDir 'verify_connector.py'

function Fail($msg) { Write-Host "ERROR: $msg" -ForegroundColor Red; exit 1 }

Write-Host "== TpdTemplate connector - bootstrap + verify ==" -ForegroundColor Cyan
Write-Host "repo: $RepoRoot"

# 1) Python 3.10+ (reject the Windows Store stub, which prints no real version)
$pyVer = ''
try { $pyVer = (& python --version 2>&1 | Out-String).Trim() } catch { }
if ($pyVer -notmatch 'Python\s+(\d+)\.(\d+)') {
  Fail "Python 3.10+ not found on PATH (the Microsoft Store stub does not count). Install it with 'winget install Python.Python.3.12', open a NEW terminal, and re-run."
}
$maj = [int]$Matches[1]; $min = [int]$Matches[2]
if ($maj -lt 3 -or ($maj -eq 3 -and $min -lt 10)) { Fail "Found $pyVer - need Python 3.10 or newer." }
Write-Host "[ok] $pyVer" -ForegroundColor Green

# 2) Azure CLI + login session (needed for the LIVE checks; bootstrap still proceeds without it)
$azUser = $null
try { $azUser = (& az account show --query 'user.name' -o tsv 2>$null) } catch { }
if ([string]::IsNullOrWhiteSpace($azUser)) {
  Write-Host "[warn] no active 'az login' session - run 'az login' before the live checks." -ForegroundColor Yellow
} else {
  Write-Host "[ok] az login: $azUser" -ForegroundColor Green
}

# 3) venv
if (-not (Test-Path $VenvPy)) {
  Write-Host "[..] creating venv at $Venv"
  & python -m venv $Venv
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $VenvPy)) { Fail "venv creation failed." }
}
Write-Host "[ok] venv ready" -ForegroundColor Green

# 4) dependencies
Write-Host "[..] installing requirements"
& $VenvPy -m pip install --disable-pip-version-check -q -r $Req
if ($LASTEXITCODE -ne 0) { Fail "pip install failed (see output above)." }
Write-Host "[ok] dependencies installed" -ForegroundColor Green

# 5) .env
if (-not (Test-Path $EnvFile)) {
  Copy-Item $EnvEx $EnvFile
  Write-Host "[ok] created .env from .env.example" -ForegroundColor Green
} else {
  Write-Host "[ok] .env already present" -ForegroundColor Green
}

# 6) live verification (run from repo root so relative paths resolve like Claude Code does)
Write-Host ""
$env:PYTHONIOENCODING = 'utf-8'
Push-Location $RepoRoot
try { & $VenvPy $Harness; $code = $LASTEXITCODE } finally { Pop-Location }
exit $code
