@echo off
title Typing Town Local Server (with AI API)
cd /d "%~dp0"
set "PORT=8080"
set "URL=http://127.0.0.1:%PORT%/"
echo ========================================
echo   Typing Town - Local Server + AI API
echo   URL: %URL%
echo   Close this window to stop the server.
echo ========================================
echo.
start "" "%URL%"
where node >nul 2>nul
if %errorlevel% equ 0 (
  node server.mjs
  goto :end
)
echo [INFO] Node not found, using Python static server (no AI proxy)...
python -m http.server %PORT% --bind 127.0.0.1
:end
echo.
echo Server stopped.
pause
