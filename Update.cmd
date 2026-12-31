@echo off
setlocal
powershell.exe -NoProfile -File "%~dp0tools\update-installed.ps1"
set "RC=%ERRORLEVEL%"
pause
exit /b %RC%
