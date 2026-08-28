@echo off
setlocal
net session >nul 2>&1
if not %errorlevel%==0 (
  echo Requesting Administrator permission to allow Movie Explorer through Windows Firewall...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

netsh advfirewall firewall delete rule name="Movie Explorer TCP 3000" >nul 2>&1
netsh advfirewall firewall add rule name="Movie Explorer TCP 3000" dir=in action=allow protocol=TCP localport=3000 profile=private

echo.
echo Windows Firewall now allows Movie Explorer on TCP port 3000 for Private networks.
echo Use START_WINDOWS.bat to run the website.
echo.
pause
endlocal
