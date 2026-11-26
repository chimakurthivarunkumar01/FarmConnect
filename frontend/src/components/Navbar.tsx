import { Link } from 'react-router-dom'
import { Leaf, Menu } from 'lucide-react'
import { useState } from 'react'

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <nav className="bg-farm-green text-white shadow-lg">
      <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2 text-2xl font-bold">
          <Leaf size={28} />
          <span>FarmConnect</span>
        </Link>

        <div className="hidden md:flex gap-8">
          <Link to="/" className="hover:text-farm-yellow transition">Home</Link>
          <a href="#products" className="hover:text-farm-yellow transition">Products</a>
          <a href="#about" className="hover:text-farm-yellow transition">About</a>
          <a href="#contact" className="hover:text-farm-yellow transition">Contact</a>
        </div>

        <div className="hidden md:flex gap-4">
          <Link to="/login" className="border-2 border-white px-4 py-2 rounded hover:bg-white hover:text-farm-green transition">
            Login
          </Link>
          <Link to="/register" className="bg-farm-yellow text-farm-green px-4 py-2 rounded font-semibold hover:bg-white transition">
            Sign Up
          </Link>
        </div>

        <button
          className="md:hidden"
          onClick={() => setIsOpen(!isOpen)}
        >
          <Menu size={24} />
        </button>
      </div>

      {isOpen && (
        <div className="md:hidden bg-farm-dark py-4 px-4">
          <div className="flex flex-col gap-4">
            <Link to="/" className="hover:text-farm-yellow">Home</Link>
            <a href="#products" className="hover:text-farm-yellow">Products</a>
            <a href="#about" className="hover:text-farm-yellow">About</a>
            <a href="#contact" className="hover:text-farm-yellow">Contact</a>
            <Link to="/login" className="border-2 border-white px-4 py-2 rounded hover:bg-white hover:text-farm-green">
              Login
            </Link>
          </div>
        </div>
      )}
    </nav>
  )
}
