@echo off
REM Double-click launcher for verify.ps1 (bootstrap + live-verify the connector).
REM Prerequisites you do yourself first: install Python 3.10+ and run `az login`.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0verify.ps1"
echo.
pause
