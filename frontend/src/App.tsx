import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import About from './pages/About'
import FarmerDashboard from './pages/FarmerDashboard'
import ProductsPage from './pages/dashboard/Products'
import OrdersPage from './pages/dashboard/Orders'
import ProfilePage from './pages/dashboard/Profile'
import SettingsPage from './pages/dashboard/Settings'

// Create a client
const queryClient = new QueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/about" element={<About />} />
          
          {/* Farmer Dashboard Routes */}
          <Route path="/dashboard" element={<FarmerDashboard />} />
          <Route path="/dashboard/products" element={<ProductsPage />} />
          <Route path="/dashboard/orders" element={<OrdersPage />} />
          <Route path="/dashboard/profile" element={<ProfilePage />} />
          <Route path="/dashboard/settings" element={<SettingsPage />} />
        </Routes>
      </Router>
    </QueryClientProvider>
  )
}

export default App
