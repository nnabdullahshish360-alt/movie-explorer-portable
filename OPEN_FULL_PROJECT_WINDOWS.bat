@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo     MOVIE EXPLORER - ONE CLICK START
echo ============================================

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed or not available in PATH.
  echo Install Node.js 18+ and try again.
  pause
  exit /b 1
)

powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:3000/health' -TimeoutSec 2; if($r.StatusCode -eq 200){exit 0}else{exit 1} } catch { exit 1 }"
if %errorlevel%==0 (
  echo Movie Explorer is already running.
  start "" "http://localhost:3000"
  exit /b 0
)

if not exist "node_modules" (
  echo Installing required packages...
  call npm install
  if errorlevel 1 (
    echo npm install failed.
    pause
    exit /b 1
  )
)

echo Starting Movie Explorer...
start "Movie Explorer Server" cmd /k "cd /d ""%~dp0"" && npm start"

echo Waiting for the server...
for /l %%i in (1,1,20) do (
  timeout /t 1 /nobreak >nul
  powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:3000/health' -TimeoutSec 1; if($r.StatusCode -eq 200){exit 0}else{exit 1} } catch { exit 1 }"
  if not errorlevel 1 goto :ready
)

echo The server did not become ready. Check the Movie Explorer Server window.
pause
exit /b 1

:ready
start "" "http://localhost:3000"
exit /b 0
