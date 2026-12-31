@echo off
setlocal
pushd "%~dp0"
if not exist out mkdir out
rustc --edition 2021 --target x86_64-pc-windows-msvc -C opt-level=3 -C panic=abort --crate-type cdylib native\core.rs -o out\growing_core.dll
if errorlevel 1 goto failed
rustc --edition 2021 --target x86_64-pc-windows-msvc -C opt-level=3 -C panic=abort native\application.rs -o out\host.exe
if errorlevel 1 goto failed
node tools\pack.js out
if errorlevel 1 goto failed
echo Ready. Use out\GrowingUp.exe
popd
exit /b 0
:failed
echo Build failed. See BUILD.md
popd
if not defined CI pause
exit /b 1
