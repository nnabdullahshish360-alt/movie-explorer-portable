@echo off
setlocal
cd /d "%~dp0"
title Movie Explorer Server

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js 18 or newer is required.
  echo Install Node.js from https://nodejs.org/ and run this file again.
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

if not exist .env node scripts\setup-env.js

if not exist node_modules\express (
  echo Installing dependencies for this PC...
  call npm install --omit=dev
  if errorlevel 1 (
    echo.
    echo npm install failed. Check your Internet connection and Node.js installation.
    pause
    exit /b 1
  )
)

echo.
echo Starting Movie Explorer LOCAL mode...
echo Keep this window open while using the website.
echo.
call npm start

if errorlevel 1 (
  echo.
  echo The server stopped with an error.
  pause
)
endlocal
