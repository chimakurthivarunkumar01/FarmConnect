@echo off
title FarmConnect - Mercury Edition

cls
echo.
echo ====================================
echo   FarmConnect Mercury - Startup
echo ====================================
echo.

REM Check if in correct directory
if not exist "backend\" (
  echo ERROR: Must run from FarmConnect root directory
  pause
  exit /b 1
)

echo Checking dependencies...
python --version >nul 2>&1
if errorlevel 1 (
  echo ERROR: Python not installed
  pause
  exit /b 1
)

node --version >nul 2>&1
if errorlevel 1 (
  echo ERROR: Node.js not installed
  pause
  exit /b 1
)

echo OK - All dependencies found
echo.
echo Starting FarmConnect...
echo.

start "FarmConnect Backend" cmd /k "cd backend && python -m uvicorn app.main:app --reload --port 8000"

timeout /t 3 /nobreak

start "FarmConnect Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo ====================================
echo   Servers Starting...
echo ====================================
echo.
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:8000
echo API Docs: http://localhost:8000/docs
echo.
echo Wait 10-15 seconds for servers to fully start...
echo.

pause
