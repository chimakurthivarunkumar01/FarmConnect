# FarmConnect Development Setup Script for Windows PowerShell

Write-Host "🚀 FarmConnect Development Setup" -ForegroundColor Green
Write-Host "==================================" -ForegroundColor Green

# Backend Setup
Write-Host ""
Write-Host "📦 Setting up Backend..." -ForegroundColor Cyan

Set-Location backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
& ".\venv\Scripts\Activate.ps1"

# Install dependencies
pip install -r requirements.txt

# Create .env if it doesn't exist
if (-not (Test-Path .env)) {
    Copy-Item .env.example -Destination .env
    Write-Host "✓ Created .env file - please update with your configuration" -ForegroundColor Yellow
}

Set-Location ..

# Frontend Setup
Write-Host ""
Write-Host "🎨 Setting up Frontend..." -ForegroundColor Cyan

Set-Location frontend

# Install dependencies
npm install

# Create .env if it doesn't exist
if (-not (Test-Path .env)) {
    Copy-Item .env.example -Destination .env
    Write-Host "✓ Created .env file" -ForegroundColor Green
}

Set-Location ..

Write-Host ""
Write-Host "✅ Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "🚀 To start development:" -ForegroundColor Cyan
Write-Host ""
Write-Host "Backend (Terminal 1):" -ForegroundColor Yellow
Write-Host "  cd backend"
Write-Host "  .\venv\Scripts\Activate.ps1"
Write-Host "  python -m uvicorn app.main:app --reload"
Write-Host ""
Write-Host "Frontend (Terminal 2):" -ForegroundColor Yellow
Write-Host "  cd frontend"
Write-Host "  npm run dev"
Write-Host ""
Write-Host "📚 API Documentation: http://localhost:8000/api/docs" -ForegroundColor Cyan
Write-Host "🌐 Frontend: http://localhost:5173" -ForegroundColor Cyan
