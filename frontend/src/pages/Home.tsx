import { Link } from 'react-router-dom'
import { ArrowRight, Leaf, Users, TrendingUp } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-farm-green to-farm-dark text-white py-20">
        <div className="max-w-6xl mx-auto px-4">
          <h1 className="text-5xl font-bold mb-4">
            From Farm to Shop, Without Unnecessary Middlemen
          </h1>
          <p className="text-xl text-gray-100 mb-8">
            Discover trusted agricultural suppliers, compare wholesale prices and purchase quality products 
            directly from farmers and manufacturers.
          </p>
          <div className="flex gap-4">
            <Link to="/register" className="btn-primary flex items-center gap-2">
              Get Started <ArrowRight size={20} />
            </Link>
            <button className="btn-secondary">Learn More</button>
          </div>
        </div>
      </section>

      {/* Search Section */}
      <section className="py-12 bg-farm-light">
        <div className="max-w-6xl mx-auto px-4">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h2 className="text-2xl font-bold mb-6 text-center">Find Agricultural Products</h2>
            <div className="flex gap-4">
              <input
                type="text"
                placeholder="Search products..."
                className="input-field flex-1"
              />
              <select className="input-field w-32">
                <option>All Categories</option>
                <option>Jaggery</option>
                <option>Peanuts</option>
                <option>Rice</option>
                <option>Wheat</option>
              </select>
              <button className="btn-primary">Search</button>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 max-w-6xl mx-auto px-4">
        <h2 className="text-3xl font-bold mb-12 text-center">Popular Categories</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {['Jaggery', 'Peanuts', 'Rice', 'Spices'].map((cat) => (
            <div key={cat} className="card text-center cursor-pointer hover:border-farm-green border-2">
              <Leaf className="mx-auto mb-4 text-farm-green" size={32} />
              <h3 className="font-semibold text-lg">{cat}</h3>
              <p className="text-gray-600 text-sm">Browse products</p>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 bg-farm-light">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl font-bold mb-12 text-center">Why FarmConnect?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="card">
              <Users className="text-farm-green mb-4" size={32} />
              <h3 className="font-semibold text-xl mb-2">Direct Connection</h3>
              <p className="text-gray-600">
                Connect directly with farmers and manufacturers, eliminating unnecessary intermediaries.
              </p>
            </div>
            <div className="card">
              <TrendingUp className="text-farm-green mb-4" size={32} />
              <h3 className="font-semibold text-xl mb-2">Best Prices</h3>
              <p className="text-gray-600">
                Compare prices from multiple suppliers and get the best wholesale prices in one place.
              </p>
            </div>
            <div className="card">
              <Leaf className="text-farm-green mb-4" size={32} />
              <h3 className="font-semibold text-xl mb-2">Quality Assured</h3>
              <p className="text-gray-600">
                All products are verified and rated by our community for transparency and trust.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-farm-green text-white text-center">
        <h2 className="text-3xl font-bold mb-4">Ready to Transform Your Business?</h2>
        <p className="text-xl mb-8">Join thousands of farmers and retailers already on FarmConnect</p>
        <Link to="/register" className="bg-white text-farm-green px-8 py-3 rounded-lg font-semibold hover:bg-gray-100">
          Sign Up Now
        </Link>
      </section>

      <Footer />
    </div>
  )
}
