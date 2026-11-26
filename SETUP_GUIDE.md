# FarmConnect Setup Guide

## System Requirements

- **Python**: 3.11 or higher
- **Node.js**: 20 or higher
- **PostgreSQL**: 14 or higher (or Docker)
- **RAM**: Minimum 4GB
- **Disk Space**: Minimum 2GB

## 🐳 Option 1: Docker Setup (Recommended)

### Prerequisites
- Docker Desktop (Windows/macOS) or Docker + Docker Compose (Linux)
- 4GB RAM available
- Port 5432 and 8000 available

### Steps

1. **Install Docker**
   - Windows/macOS: Download Docker Desktop from https://www.docker.com/products/docker-desktop
   - Linux: Follow https://docs.docker.com/engine/install/

2. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd farmconnect
   ```

3. **Create environment file**
   ```bash
   cp .env.example .env
   ```

4. **Start the application**
   ```bash
   docker-compose up -d
   ```

5. **Wait for services to be ready**
   ```bash
   docker-compose logs -f backend
   ```

6. **Access the application**
   - **Backend**: http://localhost:8000
   - **API Documentation**: http://localhost:8000/api/docs
   - **Frontend**: Build and run separately (see below)

7. **Stop the application**
   ```bash
   docker-compose down
   ```

---

## 🖥️ Option 2: Local Development Setup

### A. Backend Setup (Python)

#### 1. Prerequisites
```bash
# Verify Python version
python --version  # Should be 3.11+

# Verify pip
pip --version
```

#### 2. Create virtual environment

**Windows (PowerShell)**:
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**macOS/Linux**:
```bash
cd backend
python -m venv venv
source venv/bin/activate
```

#### 3. Install dependencies
```bash
pip install -r requirements.txt
```

#### 4. Configure database

**Option A: Local PostgreSQL**

1. Install PostgreSQL from https://www.postgresql.org/download/

2. Create database:
   ```sql
   CREATE DATABASE farmconnect_db OWNER farmconnect_user;
   CREATE USER farmconnect_user WITH PASSWORD 'farmconnect_password';
   ALTER ROLE farmconnect_user SET client_encoding TO 'utf8';
   ALTER ROLE farmconnect_user SET default_transaction_isolation TO 'read committed';
   ALTER ROLE farmconnect_user SET timezone TO 'UTC';
   GRANT ALL PRIVILEGES ON DATABASE farmconnect_db TO farmconnect_user;
   ```

3. Update `.env`:
   ```
   DATABASE_URL=postgresql://farmconnect_user:farmconnect_password@localhost:5432/farmconnect_db
   ```

**Option B: Docker PostgreSQL**

```bash
# From root directory
docker run --name farmconnect_postgres \
  -e POSTGRES_USER=farmconnect_user \
  -e POSTGRES_PASSWORD=farmconnect_password \
  -e POSTGRES_DB=farmconnect_db \
  -p 5432:5432 \
  -d postgres:16-alpine
```

#### 5. Create environment file
```bash
cp .env.example .env

# Edit .env with your settings (or use defaults for local development)
```

#### 6. Run migrations
```bash
# From backend directory
alembic upgrade head
```

#### 7. (Optional) Seed sample data
```bash
# This will be created in Phase 2
# For now, database is empty
```

#### 8. Start development server
```bash
python -m uvicorn app.main:app --reload
```

Backend is ready at: http://localhost:8000
API Docs: http://localhost:8000/api/docs

---

### B. Frontend Setup (Node.js)

#### 1. Prerequisites
```bash
# Verify Node.js version
node --version  # Should be 20+

# Verify npm
npm --version
```

#### 2. Install dependencies
```bash
cd frontend
npm install
```

#### 3. Create environment file
```bash
cp .env.example .env
```

Default values are suitable for local development:
```
VITE_API_URL=http://localhost:8000
VITE_APP_NAME=FarmConnect
VITE_ENVIRONMENT=development
```

#### 4. Start development server
```bash
npm run dev
```

Frontend is ready at: http://localhost:5173

---

## 🚀 Automated Setup Scripts

### Windows (PowerShell)

```powershell
# From repository root
.\scripts\setup_dev.ps1
```

This script will:
- Create Python virtual environment
- Install Python dependencies
- Create backend .env file
- Install Node dependencies
- Create frontend .env file

### macOS/Linux

```bash
# From repository root
bash scripts/setup_dev.sh
```

Same functionality as PowerShell script.

---

## ✅ Verification Checklist

After setup, verify everything works:

### Backend
- [ ] Backend server running on http://localhost:8000
- [ ] API docs accessible at http://localhost:8000/api/docs
- [ ] No errors in backend terminal

### Frontend
- [ ] Frontend running on http://localhost:5173
- [ ] Home page loads
- [ ] No errors in browser console
- [ ] Can see Navbar and Footer

### Database
```bash
# Test PostgreSQL connection
psql -U farmconnect_user -d farmconnect_db -h localhost
# Type: \dt (to list tables)
# Type: \q (to quit)
```

### Try Example Requests

#### Registration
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

#### Login
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

---

## 🔧 Troubleshooting

### Backend Issues

**Error: "Database connection refused"**
- Verify PostgreSQL is running
- Check DATABASE_URL in .env
- Try: `psql -U farmconnect_user -d farmconnect_db`

**Error: "ModuleNotFoundError"**
- Verify virtual environment is activated
- Try: `pip install -r requirements.txt`

**Error: "Port 8000 already in use"**
- Change port: `python -m uvicorn app.main:app --reload --port 8001`
- Or kill process: `lsof -i :8000` (macOS/Linux)

**Error: "CORS blocked requests"**
- Check FRONTEND_URL in backend .env
- Restart backend server

### Frontend Issues

**Error: "Cannot find module"**
- Delete node_modules: `rm -rf node_modules`
- Reinstall: `npm install`

**Error: "Port 5173 already in use"**
- Vite will use 5174 automatically
- Or kill process: `lsof -i :5173` (macOS/Linux)

**API requests returning 404**
- Verify VITE_API_URL in .env
- Check backend is running on 8000
- Restart frontend dev server

### Docker Issues

**Error: "Cannot connect to Docker daemon"**
- Start Docker Desktop (Windows/macOS)
- Or restart Docker service (Linux)

**Error: "Port already in use"**
```bash
# Stop conflicting container
docker ps
docker stop <container-id>
```

**Database migration issues**
```bash
# Access backend container
docker exec -it farmconnect_backend bash

# Run migrations
alembic upgrade head
```

---

## 📚 Development Workflow

### Starting Development Session

```bash
# Terminal 1: Backend
cd backend
source venv/bin/activate  # Or .\venv\Scripts\Activate.ps1 on Windows
python -m uvicorn app.main:app --reload

# Terminal 2: Frontend
cd frontend
npm run dev

# Terminal 3: Database monitoring (optional)
psql -U farmconnect_user -d farmconnect_db -h localhost
```

### Making Changes

1. **Backend changes**: Auto-reload enabled with `--reload` flag
2. **Frontend changes**: Vite auto-refresh on file save
3. **Database changes**: Create migration (see Alembic docs)

### Building for Production

**Frontend**:
```bash
cd frontend
npm run build
# Output in: frontend/dist/
```

**Backend**:
```bash
# No build needed - runs directly from source
# For Docker: docker build -t farmconnect-backend ./backend
```

---

## 🌐 Environment Variables

### Backend (.env)

| Variable | Default | Description |
|----------|---------|-------------|
| DATABASE_URL | postgresql://farmconnect_user:farmconnect_password@localhost:5432/farmconnect_db | Database connection |
| SECRET_KEY | dev-key | JWT secret (change in production!) |
| ENVIRONMENT | development | App environment |
| FRONTEND_URL | http://localhost:5173 | Frontend URL for CORS |
| API_URL | http://localhost:8000 | Backend API URL |

### Frontend (.env)

| Variable | Default | Description |
|----------|---------|-------------|
| VITE_API_URL | http://localhost:8000 | Backend API URL |
| VITE_APP_NAME | FarmConnect | App name |
| VITE_ENVIRONMENT | development | Environment |

---

## 📞 Support

If you encounter issues:

1. Check troubleshooting section above
2. Review logs in terminal where services are running
3. Check browser console for frontend errors
4. Verify all prerequisites are installed
5. Try restarting all services

---

## ✨ Next Steps After Setup

1. **Explore the API**: Visit http://localhost:8000/api/docs
2. **Create test accounts**: Use registration form
3. **Review the code**: Start with `backend/app/main.py` and `frontend/src/App.tsx`
4. **Follow Phase 2**: Implement full authentication flow
5. **Build features**: Add product management, orders, etc.

---

**Version**: 1.0.0  
**Last Updated**: 2024  
**Status**: Ready for development
