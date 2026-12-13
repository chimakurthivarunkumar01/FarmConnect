# 🌾 FarmConnect - FRONTEND SETUP GUIDE

## ⚠️ Why Frontend Shows "Site Can't Be Reached"

The frontend is not running because:
1. npm dependencies haven't been installed
2. The dev server hasn't been started
3. Node.js might not be installed

---

## ✅ STEP-BY-STEP SETUP

### STEP 1: Check Node.js Installation

**Windows PowerShell:**
```powershell
node --version
npm --version
```

**Expected Output:**
```
v20.10.0  (or any v18+ version)
10.2.3
```

**If not installed:** Download from https://nodejs.org/ (LTS version)

---

### STEP 2: Install Frontend Dependencies

**Navigate to frontend directory:**
```powershell
cd frontend
```

**Install npm packages:**
```powershell
npm install
```

This will install all packages from `package.json`. Takes 2-3 minutes.

**Expected Output (at end):**
```
added 150+ packages in 2m
up to date in 2m
```

---

### STEP 3: Start Development Server

**Start the Vite dev server:**
```powershell
npm run dev
```

**Expected Output:**
```
  VITE v5.0.8  ready in 123 ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

---

### STEP 4: Access Frontend

**Open in browser:**
- http://localhost:5173

**You should see:**
- FarmConnect Home Page
- Navigation bar with logo
- Hero section
- Product categories
- Login/Register links

---

## 🔐 HOW TO TEST

### 1. Click "Login" in top-right

### 2. Enter demo credentials:
```
Email: admin@farmconnect.in
Password: admin123456
```

### 3. You should see:
- Dashboard for Admin role
- User profile
- Navigation menu

---

## 🚀 QUICK COMMANDS

| Command | Action |
|---------|--------|
| `npm install` | Install dependencies |
| `npm run dev` | Start dev server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Check code style |

---

## 🐛 TROUBLESHOOTING

### Issue: "npm: command not found"
**Solution:** Node.js not installed. Download from https://nodejs.org/

### Issue: "Port 5173 already in use"
**Solution:** Another app is using port 5173
```powershell
# Kill the process
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

### Issue: "Cannot find module"
**Solution:** Dependencies not installed
```powershell
cd frontend
npm install
```

### Issue: "VITE error on start"
**Solution:** Delete node_modules and reinstall
```powershell
cd frontend
rm -r node_modules
npm cache clean --force
npm install
npm run dev
```

---

## 📌 TERMINAL SETUP EXAMPLE

```powershell
# Terminal 1: Start Backend (if needed)
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload

# Terminal 2: Start Frontend
cd frontend
npm install
npm run dev
```

---

## 🌐 AFTER STARTUP

**You should see:**

✓ Frontend loading at http://localhost:5173
✓ Home page with navigation
✓ Categories visible
✓ Login button working
✓ No console errors (check browser DevTools F12)

**Backend should also be running:**
✓ API at http://localhost:8000
✓ Swagger docs at http://localhost:8000/api/docs

---

## 📝 IF STILL NOT WORKING

1. Check browser console (F12 → Console tab)
2. Check for error messages
3. Verify ports 5173 and 8000 are available
4. Try clearing browser cache (Ctrl+Shift+Delete)
5. Restart both frontend and backend

---

## ✨ QUICK START SUMMARY

```powershell
# 1. Navigate to frontend
cd frontend

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev

# 4. Open browser
# http://localhost:5173

# 5. Login
# Email: admin@farmconnect.in
# Password: admin123456
```

---

## 🎯 WHAT TO EXPECT

**After npm run dev:**
- Vite compilation successful
- Server running on http://localhost:5173
- Browser opens automatically (or open manually)
- Home page loads with:
  - Navigation bar
  - Hero section
  - Product categories
  - Login/Register buttons

---

Done! The frontend should now be working! 🎉

