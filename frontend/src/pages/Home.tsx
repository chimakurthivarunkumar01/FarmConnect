import Navbar from "../components/Navbar"
import HeroSection from "../components/HeroSection"
import ProductCard from "../components/ProductCard"
import Footer from "../components/Footer"

export default function Home() {
  const featuredProducts = [
    { 
      id: 1, 
      name: "Organic Sugar", 
      category: "Sugar", 
      price: 45, 
      image: "https://images.unsplash.com/photo-1599599810694-b5ac4dd97a97?w=500&h=400&fit=crop",
      farmer: "Farmer Raj Kumar", 
      farmerLocation: "Tamil Nadu",
      rating: 4.8,
      expiryDate: "2025-06-15"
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
      expiryDate: "2026-12-31"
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
      expiryDate: "2025-12-15"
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
      expiryDate: "2025-09-20"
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
      expiryDate: "2025-08-10"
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
      expiryDate: "2025-10-05"
    },
  ]

  return (
    <div className="min-h-screen bg-mercury-dark text-mercury-text">
      <Navbar />

      {/* Hero Section */}
      <HeroSection
        headline="Farm-to-Table Excellence"
        subheading="Discover authentic agricultural products directly from verified farmers. No middlemen, just pure quality."
        backgroundImage="https://images.unsplash.com/photo-1500382017468-f049863256f0?w=1920&h=1080&fit=crop"
      />

      {/* Featured Products Section */}
      <section className="py-20 px-4 bg-mercury-dark">
        <div className="max-w-7xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-semibold text-mercury-text mb-4">
              Featured Products
            </h2>
            <p className="text-mercury-text opacity-70 text-lg">
              Handpicked selections from our network of trusted farmers
            </p>
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                {...product}
              />
            ))}
          </div>

          {/* CTA Button */}
          <div className="text-center mt-16">
            <a href="/products" className="btn-mercury-primary inline-flex items-center gap-2">
              View All Products
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </a>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 px-4 bg-mercury-panel-1 border-t border-white border-opacity-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-semibold text-mercury-text mb-4">
              How FarmConnect Works
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { number: "01", title: "Browse", description: "Explore our curated selection of agricultural products from verified farmers" },
              { number: "02", title: "Select", description: "Choose your products and quantities with transparent pricing and details" },
              { number: "03", title: "Deliver", description: "Fast, reliable delivery directly to your door with tracking" },
            ].map((step) => (
              <div key={step.number} className="card-mercury text-center">
                <div className="text-5xl font-bold text-mercury-accent mb-4 opacity-20">
                  {step.number}
                </div>
                <h3 className="text-xl font-semibold text-mercury-text mb-3">
                  {step.title}
                </h3>
                <p className="text-mercury-text opacity-70">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-mercury-dark">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-semibold text-mercury-text mb-6">
            Ready to Experience Farm-Fresh Quality?
          </h2>
          <p className="text-mercury-text opacity-70 text-lg mb-8">
            Join thousands of retailers getting fresh agricultural products directly from farmers
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="/register" className="btn-mercury-primary">
              Become a Member
            </a>
            <a href="/products" className="btn-mercury-secondary">
              Explore Products
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
