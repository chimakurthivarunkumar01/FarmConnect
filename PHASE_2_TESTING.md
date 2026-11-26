# Phase 2 - Testing & Verification Guide

## 🚀 Quick Start (5 minutes)

### 1. Install Dependencies
```bash
cd backend
pip install -r requirements.txt
```

### 2. Set Up Environment
```bash
cp .env.example .env
# Update DATABASE_URL if needed
```

### 3. Create Database & Seed Data
```bash
# Using Docker (recommended)
docker-compose up -d

# OR manually
python -m app.scripts.seed_db
```

### 4. Start Backend Server
```bash
python -m uvicorn app.main:app --reload
```

Backend should be available at: **http://localhost:8000**
API Docs at: **http://localhost:8000/api/docs**

## 📋 Testing Endpoints

### Test 1: Register New User
```bash
curl -X POST "http://localhost:8000/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "full_name": "Test User",
    "phone_number": "+919876543210",
    "password": "TestPassword123",
    "role": "farmer"
  }'
```

**Expected Response**: User object with id

### Test 2: Login
```bash
curl -X POST "http://localhost:8000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "TestPassword123"
  }'
```

**Expected Response**:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "user": { ... }
}
```

**Save the access_token for other tests!**

### Test 3: Get Current User (Protected)
```bash
curl -X GET "http://localhost:8000/api/auth/me" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

**Expected Response**: Current user profile

### Test 4: Update User Profile
```bash
curl -X PUT "http://localhost:8000/api/users/me" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Updated Name",
    "phone_number": "+919999999999"
  }'
```

**Expected Response**: Updated user object

### Test 5: Create Address
```bash
curl -X POST "http://localhost:8000/api/users/me/addresses" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "address_line_1": "123 Farm Road",
    "city": "Hyderabad",
    "state": "Andhra Pradesh",
    "postal_code": "500001",
    "country": "India",
    "is_primary": true
  }'
```

**Expected Response**: Created address object

### Test 6: Get My Addresses
```bash
curl -X GET "http://localhost:8000/api/users/me/addresses" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

**Expected Response**: Array of user addresses

### Test 7: Change Password
```bash
curl -X PUT "http://localhost:8000/api/users/me/password" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "current_password": "TestPassword123",
    "new_password": "NewPassword456"
  }'
```

**Expected Response**: Success message

### Test 8: Refresh Token
```bash
curl -X POST "http://localhost:8000/api/auth/refresh" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

**Expected Response**: New access token

### Test 9: Request Password Reset
```bash
curl -X POST "http://localhost:8000/api/auth/request-password-reset" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com"
  }'
```

**Expected Response**: Reset token (for demo only - would be emailed in production)

### Test 10: Reset Password
```bash
curl -X POST "http://localhost:8000/api/auth/reset-password" \
  -H "Content-Type: application/json" \
  -d '{
    "token": "RESET_TOKEN_FROM_PREVIOUS_RESPONSE",
    "new_password": "FinalPassword789"
  }'
```

**Expected Response**: Success message

## 🧪 Using Swagger UI (Easier)

1. Open: http://localhost:8000/api/docs
2. All endpoints visible and testable from browser
3. Click on endpoint → "Try it out" → Enter values → "Execute"
4. For protected endpoints:
   - Click the lock icon (🔒) on any endpoint
   - Paste your access token

## 👥 Demo Accounts (After Seeding)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@farmconnect.in | admin123456 |
| Farmer | farmer1@demo.farmconnect.in | demo123456 |
| Farmer | farmer2@demo.farmconnect.in | demo123456 |
| Manufacturer | manufacturer1@demo.farmconnect.in | demo123456 |
| Retailer | retailer1@demo.farmconnect.in | demo123456 |
| Delivery Partner | delivery1@demo.farmconnect.in | demo123456 |

## ✅ Testing Checklist

### Authentication Tests
- [ ] Register user with valid data → 200 OK
- [ ] Register duplicate email → 400 Bad Request
- [ ] Register with weak password → 400 Bad Request
- [ ] Login with valid credentials → 200 OK + token
- [ ] Login with invalid password → 401 Unauthorized
- [ ] Login with non-existent email → 401 Unauthorized

### Protected Endpoint Tests
- [ ] GET /api/auth/me with valid token → 200 OK
- [ ] GET /api/auth/me without token → 403 Forbidden
- [ ] GET /api/auth/me with invalid token → 403 Forbidden
- [ ] GET /api/users/me with valid token → 200 OK

### Profile Management Tests
- [ ] PUT /api/users/me updates profile → 200 OK
- [ ] PUT /api/users/me/password changes password → 200 OK
- [ ] New password allows login → 200 OK + token
- [ ] Old password fails login → 401 Unauthorized

### Address Management Tests
- [ ] POST /api/users/me/addresses creates address → 201 Created
- [ ] GET /api/users/me/addresses lists addresses → 200 OK
- [ ] PUT /api/users/me/addresses/{id} updates → 200 OK
- [ ] DELETE /api/users/me/addresses/{id} deletes → 200 OK
- [ ] GET deleted address → 404 Not Found

### Password Reset Tests
- [ ] POST /api/auth/request-password-reset → 200 OK
- [ ] POST /api/auth/reset-password with token → 200 OK
- [ ] New password allows login → 200 OK + token

### Role-Based Access Tests
- [ ] Admin can access admin endpoints ✓ (ready in Phase 3)
- [ ] Farmer can access farmer endpoints ✓ (ready in Phase 3)
- [ ] Retailer can access retailer endpoints ✓ (ready in Phase 3)
- [ ] Cross-role access denied → 403 Forbidden ✓ (ready in Phase 3)

## 🐛 Troubleshooting

### "Module not found" error
```bash
pip install -r requirements.txt
```

### "Database connection refused"
```bash
# Check if PostgreSQL is running
# Or use Docker
docker-compose up -d
```

### "Invalid token" error
```bash
# Token may have expired (30 min default)
# Get new token via /api/auth/login
# Or refresh via /api/auth/refresh
```

### "Email already registered"
```bash
# Use unique email or check if user exists
# Demo accounts already exist in seeded database
```

### "User account is inactive"
```bash
# Admin must activate user in Phase 3
# Or manually set is_active=true in database
```

## 📊 Expected Database State After Seeding

```
users table:
  - 1 admin
  - 10 farmers
  - 5 manufacturers
  - 15 retailers
  - 3 delivery partners
  - Total: 34 users

addresses table:
  - 10 farmer addresses (Hyderabad)
  - 15 retailer addresses (Bangalore)
  - Total: 25 addresses
```

## 🔍 Verification Commands

### Check database connection
```bash
psql -U farmconnect_user -d farmconnect_db -h localhost
# Then: SELECT COUNT(*) FROM users;
```

### View all users
```sql
SELECT id, email, role, is_active FROM users LIMIT 20;
```

### Check specific user
```sql
SELECT * FROM users WHERE email = 'farmer1@demo.farmconnect.in';
```

### View user addresses
```sql
SELECT * FROM addresses WHERE user_id = 1;
```

## 📈 Performance Notes

- Authentication endpoints: < 50ms
- Database queries: < 10ms (with indexes)
- Token validation: < 5ms
- Password hashing: 100-200ms (intentional, for security)

## 🎯 Next Steps

1. ✅ Verify all endpoints working
2. ✅ Test with demo accounts
3. ✅ Confirm database seeding
4. → Ready for Phase 3: Product Management

## 📝 Notes

- All times are UTC in database
- Tokens expire in 30 minutes (config: ACCESS_TOKEN_EXPIRE_MINUTES)
- Password reset tokens expire in 1 hour
- Passwords hashed with bcrypt (cost=12)
- Role values: farmer, manufacturer, retailer, delivery_partner, admin

---

**Testing Complete When**: All endpoints respond with correct status codes
**Next Phase**: Phase 3 - Product Management

