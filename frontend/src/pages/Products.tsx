import { useState } from "react"
import { Search } from "lucide-react"
import Navbar from "../components/Navbar"
import ProductCard from "../components/ProductCard"
import Footer from "../components/Footer"

export default function Products() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")

  // Real product data with actual images and expiry dates
  const products = [
    { 
      id: 1, 
      name: "Organic Sugar", 
      category: "Sugar", 
      price: 45, 
      image: "https://images.unsplash.com/photo-1599599810694-b5ac4dd97a97?w=500&h=400&fit=crop",
      farmer: "Farmer Raj Kumar", 
      farmerLocation: "Tamil Nadu",
      rating: 4.8, 
      expiryDate: "2025-06-15",
      description: "Pure organic sugar from sugarcane"
    },
    { 
      id: 2, 
      name: "Rock Salt (Sendha Namak)", 
      category: "Salt", 
      price: 60, 
      image: "https://images.unsplash.com/photo-1599599810296-a6e6f6d19b98?w=500&h=400&fit=crop",
      farmer: "Farmer Patel", 
      farmerLocation: "Rajasthan",
      rating: 4.6, 
      expiryDate: "2026-12-31",
      description: "Natural rock salt rich in minerals"
    },
    { 
      id: 3, 
      name: "Basmati Rice", 
      category: "Rice", 
      price: 320, 
      image: "https://images.unsplash.com/photo-1599599810332-a0a9e1b9e5b8?w=500&h=400&fit=crop",
      farmer: "Farmer Singh", 
      farmerLocation: "Punjab",
      rating: 4.9, 
      expiryDate: "2025-12-15",
      description: "Premium quality basmati rice"
    },
    { 
      id: 4, 
      name: "Red Chili Powder", 
      category: "Spices", 
      price: 400, 
      image: "https://images.unsplash.com/photo-1599599810473-4c7f9b2f0c8f?w=500&h=400&fit=crop",
      farmer: "Farmer Kumar", 
      farmerLocation: "Telangana",
      rating: 4.7, 
      expiryDate: "2025-09-20",
      description: "Organic red chili powder"
    },
    { 
      id: 5, 
      name: "Wheat Flour", 
      category: "Flour", 
      price: 150, 
      image: "https://images.unsplash.com/photo-1599599810447-5b5e5b9f7d8e?w=500&h=400&fit=crop",
      farmer: "Farmer Verma", 
      farmerLocation: "Haryana",
      rating: 4.5, 
      expiryDate: "2025-08-10",
      description: "Fresh whole wheat flour"
    },
    { 
      id: 6, 
      name: "Turmeric Powder", 
      category: "Spices", 
      price: 350, 
      image: "https://images.unsplash.com/photo-1599599810492-8bf1e2c3d8c3?w=500&h=400&fit=crop",
      farmer: "Farmer Desai", 
      farmerLocation: "Maharashtra",
      rating: 4.9, 
      expiryDate: "2025-10-05",
      description: "Pure turmeric powder with high curcumin"
    },
    { 
      id: 7, 
      name: "Mustard Seeds", 
      category: "Seeds", 
      price: 220, 
      image: "https://images.unsplash.com/photo-1599599810521-c3d8c6d9f9e1?w=500&h=400&fit=crop",
      farmer: "Farmer Nair", 
      farmerLocation: "Kerala",
      rating: 4.4, 
      expiryDate: "2025-11-20",
      description: "Premium mustard seeds"
    },
    { 
      id: 8, 
      name: "Jaggery (Gur)", 
      category: "Jaggery", 
      price: 250, 
      image: "https://images.unsplash.com/photo-1599599810547-8e2e0c5f8d9f?w=500&h=400&fit=crop",
      farmer: "Farmer Reddy", 
      farmerLocation: "Karnataka",
      rating: 4.6, 
      expiryDate: "2025-07-30",
      description: "Organic jaggery from sugarcane"
    },
  ]

  const categories = ["All", "Sugar", "Salt", "Rice", "Spices", "Flour", "Seeds", "Jaggery"]

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "All" || product.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  return (
    <div className="min-h-screen bg-mercury-dark text-mercury-text">
      <Navbar />

      {/* Page Header */}
      <div className="bg-mercury-panel-1 border-b border-white border-opacity-6 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-5xl font-semibold text-mercury-text mb-4">
            Agricultural Products
          </h1>
          <p className="text-mercury-text opacity-70 text-lg">
            Browse our collection of premium agricultural products from verified farmers
          </p>
        </div>
      </div>

      {/* Search & Filter Section */}
      <div className="bg-mercury-dark border-b border-white border-opacity-6 py-8 px-4 sticky top-20 z-40">
        <div className="max-w-7xl mx-auto">
          {/* Search Bar */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-4 top-3 text-mercury-accent opacity-50" size={20} />
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-mercury w-full pl-12 pr-4 h-11"
              />
            </div>
          </div>

          {/* Category Filter */}
          <div className="flex gap-2 flex-wrap">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={
                    isActive
                      ? "btn-mercury-primary px-4"
                      : "btn-mercury-secondary px-4"
                  }
                >
                  {cat}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="py-16 px-4 bg-mercury-dark">
        <div className="max-w-7xl mx-auto">
          {filteredProducts.length > 0 ? (
            <>
              <p className="text-mercury-text opacity-70 mb-8">
                Showing {filteredProducts.length} product{filteredProducts.length !== 1 ? "s" : ""}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} {...product} />
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-16">
              <p className="text-mercury-text opacity-70 text-xl mb-4">
                No products found
              </p>
              <button
                onClick={() => {
                  setSearchTerm("")
                  setSelectedCategory("All")
                }}
                className="btn-mercury-secondary"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  )
}
