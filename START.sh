#!/bin/bash

echo ""
echo "===================================="
echo "  FarmConnect Mercury - Startup"
echo "===================================="
echo ""

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 not found. Install from python.org"
    exit 1
fi

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Install from nodejs.org"
    exit 1
fi

echo "✅ All prerequisites installed"
echo ""
echo "Starting FarmConnect..."
echo ""

# Navigate to project
cd "\"

# Start backend in new terminal/tab
echo "Opening Backend Terminal..."
if [[ "\" == "darwin"* ]]; then
    # macOS
    open -a Terminal "cd \C:\Users\VARUNKUMAR\Videos\Captures\FarmerShop/backend && python3 -m uvicorn app.main:app --reload --port 8000"
else
    # Linux - using gnome-terminal or xterm
    if command -v gnome-terminal &> /dev/null; then
        gnome-terminal -- bash -c "cd backend && python3 -m uvicorn app.main:app --reload --port 8000; bash"
    else
        xterm -e "cd backend && python3 -m uvicorn app.main:app --reload --port 8000" &
    fi
fi

sleep 3

# Start frontend
echo "Opening Frontend Terminal..."
if [[ "\" == "darwin"* ]]; then
    # macOS
    open -a Terminal "cd \C:\Users\VARUNKUMAR\Videos\Captures\FarmerShop/frontend && npm run dev"
else
    # Linux
    if command -v gnome-terminal &> /dev/null; then
        gnome-terminal -- bash -c "cd frontend && npm run dev; bash"
    else
        xterm -e "cd frontend && npm run dev" &
    fi
fi

echo ""
echo "===================================="
echo "✅ Servers Starting..."
echo "===================================="
echo ""
echo "🌐 Frontend: http://localhost:5173"
echo "📡 Backend:  http://localhost:8000"
echo "📚 API Docs: http://localhost:8000/docs"
echo ""
echo "⏳ Wait 10-15 seconds for servers to fully start"
echo ""
