import { Link } from 'react-router-dom'
import { Leaf, Menu, LogOut, ChevronRight } from 'lucide-react'
import { useState, useEffect } from 'react'

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    const userData = localStorage.getItem('user')
    if (userData) {
      setUser(JSON.parse(userData))
    }
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '/'
  }

  return (
    <>
      {/* Announcement Strip */}
      <div className="announcement-strip">
        🌾 FarmConnect: Connecting Farmers with Retailers Directly
      </div>

      {/* Mercury-styled Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-mercury bg-black bg-opacity-30 border-b border-white border-opacity-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 text-mercury-text hover:text-mercury-accent transition">
            <Leaf size={24} className="text-mercury-accent" />
            <span className="text-sm font-semibold tracking-wide">FARMCONNECT</span>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex gap-8 items-center">
            <Link to="/" className="nav-mercury flex items-center gap-1 group">
              Home
              <ChevronRight size={16} className="opacity-0 group-hover:opacity-100 transition" />
            </Link>
            <Link to="/products" className="nav-mercury flex items-center gap-1 group">
              Products
              <ChevronRight size={16} className="opacity-0 group-hover:opacity-100 transition" />
            </Link>
            <a href="#about" className="nav-mercury flex items-center gap-1 group">
              About
              <ChevronRight size={16} className="opacity-0 group-hover:opacity-100 transition" />
            </a>
            <a href="#contact" className="nav-mercury flex items-center gap-1 group">
              Contact
              <ChevronRight size={16} className="opacity-0 group-hover:opacity-100 transition" />
            </a>
          </div>

          {/* Right side: Auth buttons */}
          <div className="hidden md:flex gap-3 items-center">
            {user ? (
              <>
                <span className="text-mercury-text text-sm opacity-70">
                  {user.name || user.email}
                </span>
                <button
                  onClick={handleLogout}
                  className="btn-mercury-secondary flex items-center gap-2"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-mercury-secondary">
                  Log in
                </Link>
                <Link to="/register" className="btn-mercury-primary">
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-mercury-text hover:text-mercury-accent transition"
            onClick={() => setIsOpen(!isOpen)}
          >
            <Menu size={24} />
          </button>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden border-t border-white border-opacity-10 bg-black bg-opacity-50 backdrop-blur-mercury">
            <div className="px-6 py-4 flex flex-col gap-4">
              <Link to="/" className="nav-mercury">Home</Link>
              <Link to="/products" className="nav-mercury">Products</Link>
              <a href="#about" className="nav-mercury">About</a>
              <a href="#contact" className="nav-mercury">Contact</a>
              <div className="border-t border-white border-opacity-10 pt-4 flex flex-col gap-2">
                {user ? (
                  <button
                    onClick={handleLogout}
                    className="btn-mercury-secondary w-full justify-center flex items-center gap-2"
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                ) : (
                  <>
                    <Link to="/login" className="btn-mercury-secondary w-full text-center">
                      Log in
                    </Link>
                    <Link to="/register" className="btn-mercury-primary w-full text-center">
                      Sign Up
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Spacer for fixed navbar */}
      <div className="h-20"></div>
    </>
  )
}
