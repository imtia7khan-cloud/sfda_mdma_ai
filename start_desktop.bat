@echo off
cd /d "%~dp0"
echo Starting SFDA MDMA AI Desktop...
npx electron .
if errorlevel 1 (
    echo.
    echo If npx fails, run: npm install
    pause
)
