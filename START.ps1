# FarmConnect Startup Script
Write-Host "================================" -ForegroundColor Cyan
Write-Host "FarmConnect Mercury - Startup" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Check Python
Write-Host "1️⃣ Checking Python..." -ForegroundColor Yellow
python --version 2>
if (0 -ne 0) {
  Write-Host "❌ Python not found. Install from python.org" -ForegroundColor Red
  exit
}

# Check Node.js
Write-Host "2️⃣ Checking Node.js..." -ForegroundColor Yellow
node --version 2>
npm --version 2>
if (0 -ne 0) {
  Write-Host "❌ Node.js not found. Install from nodejs.org" -ForegroundColor Red
  exit
}

Write-Host ""
Write-Host "✅ All prerequisites installed!" -ForegroundColor Green
Write-Host ""
Write-Host "Starting FarmConnect..." -ForegroundColor Cyan
Write-Host ""

# Navigate to project
cd "c:\Users\VARUNKUMAR\Videos\Captures\FarmerShop"

Write-Host "📌 IMPORTANT: This script will START THE SERVERS" -ForegroundColor Yellow
Write-Host "   Two terminals will open - DO NOT CLOSE THEM" -ForegroundColor Yellow
Write-Host ""
Write-Host "Opening Backend Terminal..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'C:\Users\VARUNKUMAR\Videos\Captures\FarmerShop\backend'; python -m uvicorn app.main:app --reload --port 8000; Write-Host 'Backend running on http://localhost:8000'"

Write-Host "Waiting 3 seconds..." -ForegroundColor Gray
Start-Sleep -Seconds 3

Write-Host "Opening Frontend Terminal..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'C:\Users\VARUNKUMAR\Videos\Captures\FarmerShop\frontend'; npm run dev"

Write-Host ""
Write-Host "================================" -ForegroundColor Green
Write-Host "✅ Servers Starting..." -ForegroundColor Green
Write-Host "================================" -ForegroundColor Green
Write-Host ""
Write-Host "🌐 Frontend: http://localhost:5173" -ForegroundColor Cyan
Write-Host "📡 Backend:  http://localhost:8000" -ForegroundColor Cyan
Write-Host "📚 API Docs: http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host ""
Write-Host "⏳ Wait 10-15 seconds for both servers to start fully" -ForegroundColor Yellow
Write-Host ""
