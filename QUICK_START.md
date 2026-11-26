# FarmConnect - Quick Start Guide

## 🚀 Start Immediately

### Option 1: Docker (1 minute)
```bash
cd farmconnect
docker-compose up -d
```

Then visit:
- 🌐 **Frontend** (after building): http://localhost:5173
- 📚 **API Docs**: http://localhost:8000/api/docs
- 🔌 **Backend**: http://localhost:8000

### Option 2: Local Development (5 minutes)

#### Windows
```powershell
cd farmconnect
.\scripts\setup_dev.ps1
```

#### macOS/Linux
```bash
cd farmconnect
bash scripts/setup_dev.sh
```

Then run in separate terminals:
```bash
# Terminal 1 - Backend
cd backend && source venv/bin/activate && python -m uvicorn app.main:app --reload

# Terminal 2 - Frontend
cd frontend && npm run dev
```

---

## 📂 Project Structure

```
farmconnect/
├── backend/              # FastAPI (Python)
│   ├── app/
│   │   ├── models/      # 24 database tables
│   │   ├── schemas/     # Validation
│   │   ├── api/         # Routes
│   │   └── core/        # Security, Config
│   └── requirements.txt
│
├── frontend/             # React (TypeScript)
│   ├── src/
│   │   ├── pages/       # Home, Login, Register
│   │   ├── components/  # Navbar, Footer
│   │   └── App.tsx
│   └── package.json
│
├── docker-compose.yml   # Multi-container setup
├── README.md           # Full documentation
├── SETUP_GUIDE.md      # Detailed setup
└── PROJECT_STATUS.md   # Completion report
```

---

## 🎯 What's Already Built

| Feature | Status | Location |
|---------|--------|----------|
| Database Models | ✅ 24 tables | `backend/app/models/` |
| Authentication API | ✅ Ready | `backend/app/api/auth.py` |
| Home Page | ✅ Built | `frontend/src/pages/Home.tsx` |
| Login Form | ✅ Built | `frontend/src/pages/Login.tsx` |
| Register Form | ✅ Built | `frontend/src/pages/Register.tsx` |
| Navbar | ✅ Built | `frontend/src/components/Navbar.tsx` |
| Footer | ✅ Built | `frontend/src/components/Footer.tsx` |
| Styling | ✅ Tailwind CSS | `frontend/src/index.css` |
| Docker Setup | ✅ Ready | `docker-compose.yml` |
| Documentation | ✅ Comprehensive | `*.md` files |

---

## 📝 Demo Accounts (Ready in Phase 2)

```
Admin Dashboard:
- Email: admin@farmconnect.in
- Password: admin123456

Farmer Demo:
- Email: farmer1@demo.farmconnect.in
- Password: demo123456

Retailer Demo:
- Email: retailer1@demo.farmconnect.in
- Password: demo123456
```

---

## 🔗 Important Links

| Resource | URL |
|----------|-----|
| API Documentation | http://localhost:8000/api/docs |
| Backend | http://localhost:8000 |
| Frontend | http://localhost:5173 |
| Health Check | http://localhost:8000/health |

---

## 📚 Key Files to Review

1. **Start Here**
   - `README.md` - Full project overview
   - `SETUP_GUIDE.md` - Installation instructions

2. **Backend Code**
   - `backend/app/main.py` - Main FastAPI app
   - `backend/app/models/` - Database models
   - `backend/app/core/security.py` - JWT & auth

3. **Frontend Code**
   - `frontend/src/App.tsx` - Main component
   - `frontend/src/pages/Home.tsx` - Home page
   - `frontend/tailwind.config.js` - Styling config

4. **Configuration**
   - `.env.example` - Required variables
   - `docker-compose.yml` - Container setup
   - `backend/requirements.txt` - Python packages
   - `frontend/package.json` - Node packages

---

## 🧪 Test API Endpoints

### Register User
```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "full_name": "Test User",
    "phone_number": "9876543210",
    "role": "retailer",
    "password": "password123"
  }'
```

### Login
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Health Check
```bash
curl http://localhost:8000/health
```

---

## 🎨 Application Colors

- **Primary Green**: `#1a5a2a` - Used for buttons, links
- **Dark Green**: `#0d3418` - Used for headers
- **Warm Yellow**: `#f4a940` - Accent color
- **Light Background**: `#f5f9f7` - Page backgrounds

---

## 🔒 Security Notes

**Development Mode**
- JWT Secret: `dev-secret-key` (auto-generated)
- Password: Minimum 8 characters
- Database: Local PostgreSQL (or Docker)

**Production Mode** (Future)
- Change SECRET_KEY to 32+ character random string
- Use environment variables for all secrets
- Enable HTTPS
- Configure CORS properly
- Use managed database service

---

## ⚡ Common Commands

### Backend
```bash
# Start development server
python -m uvicorn app.main:app --reload

# Run tests
pytest tests/ -v

# Run migrations
alembic upgrade head

# Check database
psql -U farmconnect_user -d farmconnect_db
```

### Frontend
```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Run tests
npm run test

# Lint code
npm run lint
```

### Docker
```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f backend

# Access backend container
docker exec -it farmconnect_backend bash
```

---

## 🆘 Troubleshooting

**Backend won't start**
- Check if PostgreSQL is running
- Verify DATABASE_URL in .env
- Try: `psql -U farmconnect_user -d farmconnect_db`

**Frontend won't compile**
- Delete `node_modules` and reinstall
- Clear npm cache: `npm cache clean --force`

**Docker issues**
- Verify Docker Desktop is running
- Check port availability: `lsof -i :8000` or `lsof -i :5432`

---

## 📈 Architecture Highlights

✅ **Multi-role system**: Farmer, Retailer, Admin, Delivery Partner, Manufacturer
✅ **24 database tables**: Normalized, properly designed
✅ **FastAPI backend**: Type-safe, auto-documented
✅ **React frontend**: TypeScript, modern tooling
✅ **Docker ready**: One-command deployment
✅ **Secure by default**: JWT, password hashing
✅ **Scalable design**: Modular architecture
✅ **Well documented**: 500+ lines of documentation

---

## 🎓 Learning Paths

**New to backend?**
1. Read `backend/app/main.py`
2. Review `backend/app/core/security.py`
3. Check `backend/app/models/user.py`

**New to frontend?**
1. Review `frontend/src/App.tsx`
2. Check `frontend/src/components/Navbar.tsx`
3. Look at `frontend/src/pages/Home.tsx`

**New to databases?**
1. See `backend/app/models/product.py`
2. Check relationships in models
3. Review `backend/app/core/database.py`

---

## 📊 Project Statistics

- **Total Files**: 63
- **Python Files**: 25+
- **TypeScript Files**: 8+
- **Configuration Files**: 15+
- **Documentation**: 4 guides
- **Database Tables**: 24
- **API Endpoints**: 3+ (auth)
- **React Components**: 4

---

## ✨ Next Steps

1. **Setup** - Follow one of the quick start options above
2. **Explore** - Browse the codebase structure
3. **Test** - Create an account and test the API
4. **Develop** - Start Phase 2 implementation
5. **Deploy** - Use Docker for production

---

## 🤝 Project Status

**Phase 1**: ✅ Complete (100%)
- Project setup
- Architecture design
- Database models
- API structure
- Frontend scaffold

**Phase 2**: 🔄 Planned
- Authentication implementation
- Sample data seeding
- Dashboard creation

---

## 📞 Quick Reference

| Item | Location |
|------|----------|
| Backend Entry | `backend/app/main.py` |
| Frontend Entry | `frontend/src/main.tsx` |
| Database Config | `backend/app/core/database.py` |
| Auth Security | `backend/app/core/security.py` |
| API Docs | http://localhost:8000/api/docs |
| Environment Vars | `.env.example` |

---

**🎉 You're all set! Start developing now!**

Need help? Check `SETUP_GUIDE.md` or `README.md`
