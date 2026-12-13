import { Link } from "react-router-dom"
import { ArrowRight, Calendar } from "lucide-react"

interface ProductCardProps {
  id: number
  name: string
  category: string
  price: number
  image?: string
  farmer?: string
  farmerLocation?: string
  rating?: number
  expiryDate?: string
  description?: string
}

export default function ProductCard({
  id,
  name,
  category,
  price,
  image,
  farmer,
  farmerLocation,
  rating = 4.5,
  expiryDate,
  description,
}: ProductCardProps) {
  return (
    <Link to={`/products/${id}`}>
      <div className="card-mercury group cursor-pointer h-full flex flex-col transition-all duration-300 hover:border-mercury-accent hover:border-opacity-50">
        {/* Image */}
        <div className="relative w-full h-48 bg-gradient-to-br from-mercury-panel-1 to-mercury-panel-2 rounded-lg mb-4 overflow-hidden">
          {image ? (
            <img
              src={image}
              alt={name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              onError={(e) => {
                e.currentTarget.style.display = "none"
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-5xl bg-mercury-panel-2">
              📦
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col">
          {/* Category */}
          <span className="text-mercury-accent text-xs font-semibold uppercase tracking-widest mb-2 opacity-80">
            {category}
          </span>

          {/* Name */}
          <h3 className="text-lg font-semibold text-mercury-text mb-1 group-hover:text-mercury-accent transition line-clamp-2">
            {name}
          </h3>

          {/* Farmer Info */}
          {farmer && (
            <p className="text-xs text-mercury-text opacity-60 mb-1">
              by {farmer}
            </p>
          )}

          {/* Location */}
          {farmerLocation && (
            <p className="text-xs text-mercury-accent opacity-70 mb-3">
              📍 {farmerLocation}
            </p>
          )}

          {/* Rating */}
          {rating && (
            <div className="flex items-center gap-1 mb-3">
              <span className="text-xs text-mercury-accent">★★★★☆</span>
              <span className="text-xs text-mercury-text opacity-60">({rating})</span>
            </div>
          )}

          {/* Expiry Date */}
          {expiryDate && (
            <div className="flex items-center gap-1 mb-3 text-xs text-mercury-text opacity-70">
              <Calendar size={12} />
              <span>Expires: {new Date(expiryDate).toLocaleDateString()}</span>
            </div>
          )}

          {/* Price and CTA */}
          <div className="mt-auto flex items-center justify-between">
            <div className="text-xl font-bold text-mercury-accent">
              ₹{price}
              <span className="text-xs text-mercury-text opacity-60 font-normal">/kg</span>
            </div>
            <div className="text-mercury-accent opacity-0 group-hover:opacity-100 transition">
              <ArrowRight size={18} />
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}
