# FarmConnect - Mercury Edition

## 🎨 Redesigned with Mercury's Cinematic Calm Aesthetic

FarmConnect is an agricultural B2B marketplace connecting farmers directly with retailers. This version features a beautiful Mercury-inspired design with:

- **Full-screen atmospheric hero** sections with parallax scrolling
- **Dark, serene aesthetic** (#171721 night blue base)
- **Periwinkle accent buttons** (#5266EB) with soft, modern typography
- **Smooth animations** and transitions throughout
- **Responsive mobile design**
- **Full shopping cart system**
- **Product detail pages** with reviews and specifications

---

## ⚡ Quick Start

### **Option A: One-Click Startup (Recommended)**

**Windows:**
`ash
START.bat
`

**macOS/Linux:**
`ash
./START.sh
`

This will automatically:
1. Start backend server (port 8000)
2. Start frontend development server (port 5173)
3. Open both in new terminals

---

### **Option B: Manual Startup**

**Terminal 1 - Backend:**
`ash
cd backend
python -m uvicorn app.main:app --reload --port 8000
`

**Terminal 2 - Frontend:**
`ash
cd frontend
npm run dev
`

---

## 🌐 Access the Application

Once both servers are running:

- **Frontend**: http://localhost:5173 ← **Start here**
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs
- **Backend Swagger UI**: http://localhost:8000/redoc

---

## 📋 Prerequisites

Before starting, ensure you have:

✅ **Python 3.9+**
`ash
python --version
`

✅ **Node.js 16+**
`ash
node --version
npm --version
`

✅ **pip (Python package manager)**
`ash
pip --version
`

### **Installation**

If anything is missing:

1. **Python**: Download from [python.org](https://www.python.org/downloads/)
2. **Node.js**: Download from [nodejs.org](https://nodejs.org/)

---

## 📦 Dependencies Setup

### Backend Dependencies
`ash
cd backend
pip install -r requirements.txt
`

### Frontend Dependencies
`ash
cd frontend
npm install
`

---

## 🎯 Available Commands

### **Backend** (from ackend/ folder)
`ash
# Start development server
python -m uvicorn app.main:app --reload --port 8000

# Run tests
pytest tests/ -v

# Run with coverage
pytest tests/ --cov=app --cov-report=html
`

### **Frontend** (from rontend/ folder)
`ash
# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run tests
npm run test

# Run linter
npm run lint

# Generate coverage
npm run test:coverage
`

---

## 📂 Project Structure

`
FarmConnect/
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── api/            # API endpoints
│   │   ├── models/         # Database models
│   │   ├── services/       # Business logic
│   │   ├── schemas/        # Request/response schemas
│   │   └── core/           # Configuration, database
│   ├── tests/              # Test files
│   └── requirements.txt
│
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── services/       # API services
│   │   ├── store/          # Redux state
│   │   ├── utils/          # Utilities
│   │   └── App.tsx         # Main app component
│   ├── package.json
│   └── tailwind.config.js
│
├── START.bat               # Windows startup script
├── START.ps1               # PowerShell startup script
└── docker-compose.yml      # Docker configuration

`

---

## 🎨 Mercury Design System

### Colors
- **Base**: #171721 (Night blue)
- **Panels**: #1E1E2A, #272735 (Dark panels)
- **Text**: #EDEDF3 (Off-white)
- **Accent**: #5266EB (Periwinkle)
- **Paper**: #FCFCFA (Light background)

### Components
- **Buttons**: Fully rounded (32px), 40px tall
- **Cards**: 16px radius, 1px white 6% border
- **Inputs**: Translucent with backdrop blur
- **Typography**: Figtree font family

---

## 🧪 Test Login Credentials

`
Email:    admin@farmconnect.in
Password: admin123456
`

---

## 🚀 Troubleshooting

### **Port Already in Use**
`ash
# Change port for backend
python -m uvicorn app.main:app --reload --port 8001

# Change port for frontend
cd frontend && npm run dev -- --port 5174
`

### **Module Not Found**
`ash
# Reinstall dependencies
cd backend && pip install -r requirements.txt --force-reinstall
cd ../frontend && npm install --force
`

### **Database Issues**
`ash
# Reset database (backend)
cd backend
rm farmconnect.db  # Remove SQLite database
python -m uvicorn app.main:app --reload  # Will recreate
`

### **npm ERR! EACCES**
`ash
npm install -g npm@latest
`

---

## 📸 Features

### For Farmers
- ✅ Profile management with photos
- ✅ Product catalog creation
- ✅ Inventory management
- ✅ Order tracking
- ✅ Sales analytics dashboard

### For Retailers
- ✅ Browse products by category
- ✅ Filter by farmer location
- ✅ View farmer profiles and reviews
- ✅ Shopping cart
- ✅ Order history
- ✅ Responsive design

### Technical
- ✅ FastAPI backend with async support
- ✅ SQLite database (SQLAlchemy ORM)
- ✅ React 18 frontend with TypeScript
- ✅ Redux state management
- ✅ Tailwind CSS styling
- ✅ Responsive design
- ✅ Image optimization
- ✅ Authentication with JWT tokens

---

## 🔐 Security Notes

⚠️ **For Development Only**

This is a development setup. For production:
1. Change all default secrets
2. Use PostgreSQL instead of SQLite
3. Enable HTTPS/SSL
4. Set up proper authentication
5. Configure CORS properly
6. Use environment variables for secrets
7. Set up rate limiting
8. Enable database backups

---

## 📞 Support

For issues or questions:
1. Check the troubleshooting section above
2. Check API documentation at http://localhost:8000/docs
3. Review backend logs in terminal
4. Check frontend console in browser DevTools

---

## 📄 License

Demo project for learning purposes.

---

## 🎯 Next Steps

1. **Start the servers** using START.bat or manually
2. **Open** http://localhost:5173
3. **Login** with admin@farmconnect.in / admin123456
4. **Explore** the Mercury-designed interface
5. **Browse products** and click for details
6. **Add to cart** and test checkout

---

**Happy farming! 🌾✨**
