@echo off
setlocal
cd /d "%~dp0"
title Movie Explorer - PUBLIC Internet Mode

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js 18 or newer is required.
  echo Install it from https://nodejs.org/ and run this file again.
  echo.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Reinstall Node.js with npm enabled.
  pause
  exit /b 1
)

if not exist .env (
  node scripts\setup-env.js
  if errorlevel 1 (
    echo Could not create .env configuration.
    pause
    exit /b 1
  )
)

if not exist node_modules\express (
  echo Installing Movie Explorer dependencies...
  call npm install --omit=dev
  if errorlevel 1 (
    echo.
    echo npm install failed. Check your Internet connection and Node.js installation.
    pause
    exit /b 1
  )
)

if not exist tools mkdir tools
if not exist tools\cloudflared.exe (
  echo.
  echo Downloading the official Cloudflare Tunnel client...
  set "CFARCH=amd64"
  if /I "%PROCESSOR_ARCHITECTURE%"=="x86" set "CFARCH=386"
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; Invoke-WebRequest -UseBasicParsing -Uri ('https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-' + $env:CFARCH + '.exe') -OutFile 'tools\cloudflared.exe'"
  if errorlevel 1 (
    echo.
    echo Could not download cloudflared. Check your Internet connection.
    pause
    exit /b 1
  )
)

echo.
echo ============================================================
echo MOVIE EXPLORER - PUBLIC MODE
echo ============================================================
echo Your website will still run locally on http://localhost:3000
echo and Cloudflare will create a temporary HTTPS Internet URL.
echo Keep this window open. Press Ctrl+C to stop public access.
echo ============================================================
echo.
node scripts\start-public.js

echo.
echo Movie Explorer public mode has stopped.
pause
endlocal
