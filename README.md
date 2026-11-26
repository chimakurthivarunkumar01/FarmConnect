# FarmConnect - AI-Powered Agricultural B2B Marketplace

FarmConnect is a production-oriented web application that directly connects farmers, manufacturers, and grocery retailers through an intelligent agricultural marketplace platform. The platform eliminates unnecessary intermediaries, improves market access, and leverages AI to optimize pricing and logistics.

## 🌾 Features

### Core Features
- **Multi-Role User System**: Farmers, Manufacturers, Retailers, Delivery Partners, and Admins
- **Product Listings**: Comprehensive agricultural product management with batches and quality tracking
- **Smart Supplier Comparison**: Compare multiple suppliers by price, distance, quality, and reliability
- **Group Purchasing**: Coordinate bulk purchases across multiple retailers
- **Order Management**: Complete lifecycle from quotation to delivery
- **Payment Integration**: Razorpay test mode with mock payment support
- **Real-time Delivery Tracking**: GPS-based delivery status updates

### AI/ML Features
- **Price Prediction**: Machine learning models predict future product prices
- **Demand Forecasting**: Analyze historical patterns to forecast product demand
- **Smart Recommendations**: Recommend best suppliers based on multiple factors
- **Transportation Optimization**: Calculate optimal delivery routes and costs

### UI/UX
- **Professional Design**: Clean, modern interface inspired by AgriTech startups
- **Responsive Layout**: Works on desktop, tablet, and mobile devices
- **Multi-Language Support**: English, Telugu, and Hindi
- **Role-Based Dashboards**: Customized interfaces for each user role
- **Accessible**: Built with accessibility standards in mind

## 🏗️ Architecture

### Technology Stack

**Frontend**
- React 18 with TypeScript
- Vite for blazing-fast development
- Tailwind CSS for styling
- React Router for navigation
- React Query for data fetching
- Lucide React for icons
- Recharts for analytics

**Backend**
- Python FastAPI
- SQLAlchemy ORM
- PostgreSQL database
- Pydantic for validation
- JWT authentication
- Alembic for migrations

**AI/ML**
- Scikit-learn for machine learning
- Pandas for data analysis
- NumPy for numerical computing
- Joblib for model persistence

**Infrastructure**
- Docker & Docker Compose
- PostgreSQL database
- Redis (optional, for caching)

## 📁 Project Structure

```
farmconnect/
├── frontend/                    # React application
│   ├── src/
│   │   ├── components/         # Reusable components
│   │   ├── pages/              # Page components
│   │   ├── dashboards/         # Role-specific dashboards
│   │   ├── services/           # API services
│   │   ├── hooks/              # Custom React hooks
│   │   ├── contexts/           # Context providers
│   │   ├── utils/              # Utility functions
│   │   ├── i18n/               # Internationalization
│   │   └── App.tsx             # Main app component
│   ├── public/                 # Static assets
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── package.json
│
├── backend/                     # FastAPI application
│   ├── app/
│   │   ├── api/                # API routes
│   │   ├── models/             # SQLAlchemy models
│   │   ├── schemas/            # Pydantic schemas
│   │   ├── services/           # Business logic
│   │   ├── repositories/       # Database access
│   │   ├── core/               # Core configs
│   │   ├── middleware/         # Middleware
│   │   ├── ml/                 # ML modules
│   │   └── main.py             # FastAPI app
│   ├── migrations/             # Alembic migrations
│   ├── tests/                  # Test suite
│   ├── requirements.txt        # Dependencies
│   ├── Dockerfile
│   └── .env.example
│
├── docs/                        # Documentation
├── scripts/                     # Utility scripts
├── docker-compose.yml          # Docker composition
├── .env.example               # Environment template
└── README.md                  # This file
```

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL 14+ (or use Docker)
- Docker & Docker Compose (optional)

### Option 1: Using Docker (Recommended)

```bash
# Clone repository
git clone <repository-url>
cd farmconnect

# Create .env file
cp .env.example .env

# Start services with Docker Compose
docker-compose up -d

# Backend available at: http://localhost:8000
# API Docs available at: http://localhost:8000/api/docs
```

### Option 2: Local Development

#### Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env

# Update DATABASE_URL in .env to point to your PostgreSQL

# Run migrations
alembic upgrade head

# Start development server
python -m uvicorn app.main:app --reload
```

#### Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Start development server
npm run dev
```

Access the application at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/api/docs

## 🗄️ Database Setup

### Create PostgreSQL Database (if not using Docker)

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE farmconnect_db OWNER farmconnect_user;
CREATE USER farmconnect_user WITH PASSWORD 'farmconnect_password';
ALTER ROLE farmconnect_user SET client_encoding TO 'utf8';
ALTER ROLE farmconnect_user SET default_transaction_isolation TO 'read committed';
ALTER ROLE farmconnect_user SET timezone TO 'UTC';
GRANT ALL PRIVILEGES ON DATABASE farmconnect_db TO farmconnect_user;
```

### Initialize Database

```bash
cd backend
alembic upgrade head
python -m app.scripts.seed_db  # Load sample data
```

## 👥 User Roles & Demo Accounts

### Role Descriptions

1. **Farmer/Manufacturer**
   - List agricultural products
   - Manage inventory
   - View orders
   - Track earnings
   - Accept/reject orders

2. **Grocery Retailer**
   - Browse products
   - Compare suppliers
   - Place bulk orders
   - Join group purchases
   - Track deliveries

3. **Delivery Partner**
   - Accept deliveries
   - Track shipments
   - Proof of delivery

4. **Administrator**
   - User management
   - Seller verification
   - Product approval
   - Dispute resolution
   - Analytics & reports

5. **Admin Dashboard**
   - **Email**: admin@farmconnect.in
   - **Password**: admin123456

### Demo Accounts (For Testing)

**Farmer Demo**
- **Email**: farmer1@demo.farmconnect.in
- **Password**: demo123456

**Retailer Demo**
- **Email**: retailer1@demo.farmconnect.in
- **Password**: demo123456

**Note**: Demo accounts contain sample data for demonstration purposes.

## 🔐 Security

- **Password Hashing**: Bcrypt with salt
- **Authentication**: JWT tokens
- **Authorization**: Role-based access control (RBAC)
- **Input Validation**: Pydantic schemas
- **CORS**: Configured for development
- **Environment Variables**: All secrets in .env
- **API Rate Limiting**: Available but not enabled in dev
- **SQL Injection Protection**: SQLAlchemy ORM

## 💳 Payment Integration

### Razorpay Test Mode

The application uses Razorpay test mode for development. No real payments are processed.

```
Test Key ID: rzp_test_demo_key
Test Secret: rzp_test_demo_secret
```

### Test Payment Methods

For testing, use:
- **Card**: 4111 1111 1111 1111
- **Expiry**: Any future date
- **CVV**: Any 3 digits

### Mock Payment Mode

For offline testing, enable mock payments:

```python
PAYMENT_MODE=mock  # In .env
```

## 🤖 AI/ML Features

### Price Prediction

```python
# Predicts agricultural product prices using historical data
# Uses Scikit-learn regression models
# Requires minimum 3 months of historical price data
```

### Demand Forecasting

```python
# Forecasts product demand based on seasonal patterns
# Analyzes historical orders
# Provides recommendations for stock planning
```

### Smart Recommendations

```python
# Ranks suppliers using:
# - Total landed cost (product + transport + tax)
# - Quality scores
# - Distance
# - Delivery time
# - Seller reliability
# - Stock availability
```

## 🧪 Testing

### Run Backend Tests

```bash
cd backend
pytest tests/ -v
```

### Test Coverage

```bash
pytest tests/ --cov=app --cov-report=html
```

### Run Frontend Tests

```bash
cd frontend
npm run test
```

## 📊 Available Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Products
- `GET /api/products/` - List products
- `POST /api/products/` - Create product
- `GET /api/products/{id}` - Get product details
- `PUT /api/products/{id}` - Update product
- `DELETE /api/products/{id}` - Delete product

### Orders
- `POST /api/orders/` - Create order
- `GET /api/orders/` - List user's orders
- `GET /api/orders/{id}` - Get order details
- `PUT /api/orders/{id}` - Update order status

### Suppliers
- `GET /api/suppliers/` - List suppliers
- `GET /api/suppliers/compare` - Compare suppliers
- `GET /api/suppliers/{id}` - Get supplier details

### Full API documentation available at: `http://localhost:8000/api/docs`

## 🌐 Language Support

Supported languages:
- English (en)
- Telugu (te)
- Hindi (hi)

Language can be changed from the UI language selector.

## 📱 Responsive Design

The application is fully responsive:
- **Desktop**: 1920px and above
- **Tablet**: 768px to 1024px
- **Mobile**: 320px to 767px

## 🔄 Sample Data

The database seeds with realistic demo data:
- 10+ farmer profiles
- 5+ manufacturer profiles
- 15+ grocery retailer profiles
- 30+ agricultural products
- Multiple suppliers for same products
- Sample orders and transactions
- Price history for analytics

All demo data is clearly labeled and contains no real information.

## 📝 Environment Variables

Required environment variables:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/farmconnect_db

# JWT
SECRET_KEY=your-secret-key-min-32-characters
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# API
API_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173
ENVIRONMENT=development

# External APIs (Optional)
GOOGLE_MAPS_API_KEY=your-api-key
CLOUDINARY_CLOUD_NAME=your-cloud-name
RAZORPAY_KEY_ID=rzp_test_key
RAZORPAY_KEY_SECRET=rzp_test_secret
```

## 🐛 Troubleshooting

### Backend won't start

```bash
# Check if PostgreSQL is running
sudo service postgresql status

# Check if port 8000 is in use
lsof -i :8000

# Verify database connection
psql -U farmconnect_user -d farmconnect_db -h localhost
```

### Frontend won't start

```bash
# Clear node_modules and reinstall
rm -rf node_modules
npm install

# Check if port 5173 is in use
lsof -i :5173
```

### Database migration issues

```bash
# Reset migrations (dev only!)
alembic downgrade base
alembic upgrade head

# Check migration status
alembic current
```

## 📈 Performance Optimization

- Database indexes on frequently queried columns
- Connection pooling for PostgreSQL
- Frontend code splitting with Vite
- Image optimization and lazy loading
- Caching strategies for API responses
- Pagination for large datasets

## 🤝 Contributing

This is a demonstration project. For modifications:
1. Create a feature branch
2. Make changes
3. Add tests
4. Submit pull request

## 📄 License

This project is for educational and demonstration purposes.

## 📧 Support

For questions or issues:
- Email: support@farmconnect.in
- Documentation: https://farmconnect.in/docs

## 🎯 Roadmap

- [ ] WhatsApp integration
- [ ] Mobile app (React Native)
- [ ] Advanced analytics dashboard
- [ ] Real-time notifications
- [ ] Video call consultation
- [ ] Blockchain verification
- [ ] IoT sensor integration
- [ ] Multilingual voice support

## 🚀 Deployment

### Production Deployment

1. **Frontend**: Deploy to Vercel, Netlify, or similar
2. **Backend**: Deploy to AWS, DigitalOcean, Heroku, or similar
3. **Database**: Use managed PostgreSQL services
4. **Secrets**: Use environment variable management services

### Environment Considerations

- Change SECRET_KEY in production
- Enable HTTPS everywhere
- Configure proper CORS origins
- Use production-grade database backups
- Enable rate limiting
- Set up monitoring and logging
- Use CDN for static assets

## 📞 Contact

**Demo Note**: This is a fully functional demonstration project. All data is sample data for testing purposes only.

---

**Version**: 1.0.0  
**Last Updated**: 2024  
**Status**: Production-Ready Demo
