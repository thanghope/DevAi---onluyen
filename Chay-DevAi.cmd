@echo off
cd /d "%~dp0"
if not exist "node_modules" (
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 (
    echo Khong cai dat duoc thu vien.
    pause
    exit /b 1
  )
)
start "" "http://localhost:3000"
node server.js
pause
