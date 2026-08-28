@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 18 or newer is required.
  pause
  exit /b 1
)

if not exist .env node scripts\setup-env.js
if not exist node_modules\express (
  echo Installing dependencies first...
  call npm install --omit=dev
  if errorlevel 1 pause & exit /b 1
)

echo Resetting admin credentials from your local .env file...
call npm run reset-admin
if errorlevel 1 (
  echo Admin reset failed.
  pause
  exit /b 1
)

echo.
node -e "require('dotenv').config(); console.log('Admin login: http://localhost:'+(process.env.PORT||3000)+'/admin/login'); console.log('Email: '+(process.env.ADMIN_EMAIL||'admin@gmail.com')); console.log('Password: '+process.env.ADMIN_PASSWORD);"
echo.
echo Do not share your admin password or .env file.
pause
endlocal
