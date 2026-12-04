@echo off
cd /d "%~dp0frontend"
set "JUSTICELAW_PREVIEW=1"
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js is required. Install Node.js before running this preview.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing frontend dependencies...
  call npm.cmd install
  if errorlevel 1 (echo Installation failed. & pause & exit /b 1)
)
echo.
echo JusticeLaw LOCAL PREVIEW: http://localhost:5173/
echo Leave this window open. Press Ctrl+C to stop.
echo.
start "" "http://localhost:5173/"
call npm.cmd run dev
pause
