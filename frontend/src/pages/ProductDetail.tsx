import { useParams, useNavigate } from "react-router-dom"
import { ArrowLeft, ShoppingCart, Star, Truck, Shield } from "lucide-react"
import { useState } from "react"
import Navbar from "../components/Navbar"
import Footer from "../components/Footer"

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [quantity, setQuantity] = useState(1)

  const product = {
    id: parseInt(id || "1"),
    name: "Organic Basmati Rice",
    category: "Rice",
    price: 320,
    rating: 4.9,
    numberOfReviews: 1240,
    farmer: "Farmer Singh",
    farmerLocation: "Punjab",
    image: "🌾",
    longDescription: "Our organic basmati rice is cultivated using sustainable farming practices in the fertile lands of Punjab. Each grain is carefully selected and processed to maintain its natural fragrance and long, slender shape. This rice is perfect for biryani, pilaf, and everyday cooking.",
    specifications: [
      { label: "Origin", value: "Punjab, India" },
      { label: "Certification", value: "Organic" },
      { label: "Grain Length", value: "8.5mm" },
      { label: "Moisture", value: "<12%" },
      { label: "Broken Grains", value: "<5%" },
    ],
    customerReviews: [
      { author: "Rajesh Kumar", rating: 5, text: "Excellent quality rice. Great aroma and taste." },
      { author: "Priya Sharma", rating: 5, text: "Very fresh. Definitely buying again." },
      { author: "Amit Patel", rating: 4, text: "Good quality, though a bit pricey." },
    ],
  }

  const handleAddToCart = () => {
    const cart = JSON.parse(localStorage.getItem("cart") || "[]")
    const existingItem = cart.find((item: any) => item.id === product.id)
    
    if (existingItem) {
      existingItem.quantity += quantity
    } else {
      const { numberOfReviews, ...productToAdd } = product
      cart.push({ ...productToAdd, quantity })
    }
    
    localStorage.setItem("cart", JSON.stringify(cart))
    alert("Added to cart!")
  }

  return (
    <div className="min-h-screen bg-mercury-dark text-mercury-text">
      <Navbar />

      {/* Breadcrumb */}
      <div className="bg-mercury-panel-1 border-b border-white border-opacity-6">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <button
            onClick={() => navigate("/products")}
            className="flex items-center gap-2 text-mercury-accent hover:opacity-70 transition"
          >
            <ArrowLeft size={18} />
            Back to Products
          </button>
        </div>
      </div>

      {/* Product Detail */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          {/* Product Image */}
          <div className="card-mercury flex items-center justify-center min-h-96">
            <div className="text-9xl animate-drift">{product.image}</div>
          </div>

          {/* Product Info */}
          <div>
            {/* Category */}
            <span className="text-mercury-accent text-xs font-semibold uppercase tracking-widest mb-4 inline-block">
              {product.category}
            </span>

            {/* Name */}
            <h1 className="text-4xl md:text-5xl font-semibold text-mercury-text mb-4">
              {product.name}
            </h1>

            {/* Rating */}
            <div className="flex items-center gap-4 mb-6">
              <div className="flex items-center gap-2">
                <div className="flex text-mercury-accent">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={18} fill={i < Math.floor(product.rating) ? "currentColor" : "none"} />
                  ))}
                </div>
                <span className="text-mercury-text opacity-70 text-sm">
                  {product.rating} ({product.numberOfReviews} reviews)
                </span>
              </div>
            </div>

            {/* Price */}
            <div className="text-5xl font-bold text-mercury-accent mb-8">
              ₹{product.price}
              <span className="text-lg text-mercury-text opacity-60 font-normal ml-2">/kg</span>
            </div>

            {/* Farmer Info */}
            <div className="card-mercury mb-8">
              <p className="text-mercury-text opacity-70 text-sm mb-2">Supplied by</p>
              <p className="text-xl font-semibold text-mercury-text">{product.farmer}</p>
              <p className="text-mercury-accent text-sm">{product.farmerLocation}</p>
            </div>

            {/* Description */}
            <p className="text-mercury-text opacity-80 mb-8">
              {product.longDescription}
            </p>

            {/* Quantity Selector */}
            <div className="mb-8">
              <label className="text-mercury-text text-sm font-semibold mb-3 block">Quantity (kg)</label>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="btn-mercury-secondary w-10 h-10 p-0 flex items-center justify-center"
                >
                  −
                </button>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="input-mercury w-20 text-center"
                />
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="btn-mercury-secondary w-10 h-10 p-0 flex items-center justify-center"
                >
                  +
                </button>
              </div>
            </div>

            {/* Add to Cart Button */}
            <button
              onClick={handleAddToCart}
              className="btn-mercury-primary w-full h-12 flex items-center justify-center gap-2 mb-4 text-lg"
            >
              <ShoppingCart size={20} />
              Add to Cart
            </button>

            {/* Benefits */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-12 pt-8 border-t border-white border-opacity-6">
              <div className="flex gap-4">
                <Truck className="text-mercury-accent flex-shrink-0 mt-1" size={20} />
                <div>
                  <p className="font-semibold text-mercury-text">Free Delivery</p>
                  <p className="text-mercury-text opacity-60 text-sm">On orders above 500</p>
                </div>
              </div>
              <div className="flex gap-4">
                <Shield className="text-mercury-accent flex-shrink-0 mt-1" size={20} />
                <div>
                  <p className="font-semibold text-mercury-text">Quality Guarantee</p>
                  <p className="text-mercury-text opacity-60 text-sm">100% authentic products</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Specifications */}
        <div className="mt-20">
          <h2 className="text-3xl font-semibold text-mercury-text mb-8">Specifications</h2>
          <div className="card-mercury">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
              {product.specifications.map((spec) => (
                <div key={spec.label}>
                  <p className="text-mercury-accent text-xs font-semibold uppercase tracking-widest mb-2">
                    {spec.label}
                  </p>
                  <p className="text-mercury-text font-medium">{spec.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Reviews */}
        <div className="mt-20">
          <h2 className="text-3xl font-semibold text-mercury-text mb-8">Customer Reviews</h2>
          <div className="space-y-6">
            {product.customerReviews.map((review, idx) => (
              <div key={idx} className="card-mercury">
                <div className="flex items-center justify-between mb-4">
                  <p className="font-semibold text-mercury-text">{review.author}</p>
                  <div className="flex text-mercury-accent text-sm">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={16} fill={i < review.rating ? "currentColor" : "none"} />
                    ))}
                  </div>
                </div>
                <p className="text-mercury-text opacity-80">{review.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  )
}
