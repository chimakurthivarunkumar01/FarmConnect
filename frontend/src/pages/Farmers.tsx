import { Mail, Phone, MapPin, Star, Users } from "lucide-react"
import Navbar from "../components/Navbar"
import Footer from "../components/Footer"

export default function Farmers() {
  const farmers = [
    {
      id: 1,
      name: "Farmer Raj Kumar",
      location: "Tamil Nadu",
      speciality: "Organic Sugar",
      rating: 4.8,
      reviews: 245,
      phone: "+91 94444 44444",
      email: "raj@farmconnect.in",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop",
      description: "Specialized in organic sugar production for over 15 years",
      products: ["Organic Sugar", "Jaggery"],
    },
    {
      id: 2,
      name: "Farmer Patel",
      location: "Rajasthan",
      speciality: "Rock Salt",
      rating: 4.6,
      reviews: 189,
      phone: "+91 94444 55555",
      email: "patel@farmconnect.in",
      image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop",
      description: "Premium rock salt mining and processing",
      products: ["Rock Salt", "Sea Salt"],
    },
    {
      id: 3,
      name: "Farmer Singh",
      location: "Punjab",
      speciality: "Basmati Rice",
      rating: 4.9,
      reviews: 512,
      phone: "+91 94444 66666",
      email: "singh@farmconnect.in",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop",
      description: "Best basmati rice grower in Punjab region",
      products: ["Basmati Rice", "Brown Rice"],
    },
    {
      id: 4,
      name: "Farmer Kumar",
      location: "Telangana",
      speciality: "Red Chili Powder",
      rating: 4.7,
      reviews: 356,
      phone: "+91 94444 77777",
      email: "kumar@farmconnect.in",
      image: "https://images.unsplash.com/photo-1534308143481-c55f00be8129?w=400&h=400&fit=crop",
      description: "Organic spice cultivation and processing",
      products: ["Red Chili Powder", "Green Chili"],
    },
    {
      id: 5,
      name: "Farmer Verma",
      location: "Haryana",
      speciality: "Wheat Flour",
      rating: 4.5,
      reviews: 198,
      phone: "+91 94444 88888",
      email: "verma@farmconnect.in",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop",
      description: "Fresh wheat milling and flour production",
      products: ["Wheat Flour", "Whole Wheat"],
    },
    {
      id: 6,
      name: "Farmer Desai",
      location: "Maharashtra",
      speciality: "Turmeric Powder",
      rating: 4.9,
      reviews: 423,
      phone: "+91 94444 99999",
      email: "desai@farmconnect.in",
      image: "https://images.unsplash.com/photo-1534308143481-c55f00be8129?w=400&h=400&fit=crop",
      description: "High curcumin turmeric production",
      products: ["Turmeric Powder", "Turmeric Root"],
    },
  ]

  return (
    <div className="min-h-screen bg-mercury-dark text-mercury-text">
      <Navbar />

      {/* Page Header */}
      <div className="bg-mercury-panel-1 border-b border-white border-opacity-6 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-5xl font-semibold text-mercury-text mb-4">
            Our Farmers
          </h1>
          <p className="text-mercury-text opacity-70 text-lg">
            Connect with verified farmers who supply premium agricultural products
          </p>
        </div>
      </div>

      {/* Farmers Grid */}
      <div className="py-16 px-4 bg-mercury-dark">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {farmers.map((farmer) => (
              <div key={farmer.id} className="card-mercury flex flex-col">
                {/* Farmer Image */}
                <img
                  src={farmer.image}
                  alt={farmer.name}
                  className="w-full h-40 object-cover rounded-lg mb-4"
                />

                {/* Farmer Info */}
                <h3 className="text-2xl font-semibold text-mercury-text mb-1">
                  {farmer.name}
                </h3>

                {/* Location */}
                <div className="flex items-center gap-2 text-mercury-accent mb-2">
                  <MapPin size={16} />
                  <span className="text-sm">{farmer.location}</span>
                </div>

                {/* Speciality */}
                <p className="text-mercury-text opacity-70 text-sm mb-3">
                  Speciality: <span className="font-semibold">{farmer.speciality}</span>
                </p>

                {/* Rating */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex text-mercury-accent">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={14}
                        fill={i < Math.floor(farmer.rating) ? "currentColor" : "none"}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-mercury-text opacity-60">
                    {farmer.rating} ({farmer.reviews} reviews)
                  </span>
                </div>

                {/* Description */}
                <p className="text-mercury-text opacity-70 text-sm mb-4">
                  {farmer.description}
                </p>

                {/* Products */}
                <div className="mb-4">
                  <p className="text-xs font-semibold text-mercury-accent mb-2">Products:</p>
                  <div className="flex flex-wrap gap-2">
                    {farmer.products.map((product) => (
                      <span
                        key={product}
                        className="text-xs bg-mercury-panel-2 text-mercury-text px-2 py-1 rounded"
                      >
                        {product}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Contact Section */}
                <div className="border-t border-white border-opacity-6 pt-4">
                  <p className="text-xs font-semibold text-mercury-accent mb-3">Contact</p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Phone size={14} className="text-mercury-accent" />
                      <a href={`tel:${farmer.phone}`} className="hover:text-mercury-accent transition">
                        {farmer.phone}
                      </a>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Mail size={14} className="text-mercury-accent" />
                      <a href={`mailto:${farmer.email}`} className="hover:text-mercury-accent transition">
                        {farmer.email}
                      </a>
                    </div>
                  </div>
                </div>

                {/* Connect Button */}
                <button className="btn-mercury-primary w-full mt-4">
                  Connect with Farmer
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <section className="py-16 px-4 bg-mercury-panel-1 border-t border-white border-opacity-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-5xl font-bold text-mercury-accent mb-2">1,200+</div>
              <p className="text-mercury-text opacity-70">Verified Farmers</p>
            </div>
            <div>
              <div className="text-5xl font-bold text-mercury-accent mb-2">50K+</div>
              <p className="text-mercury-text opacity-70">Happy Retailers</p>
            </div>
            <div>
              <div className="text-5xl font-bold text-mercury-accent mb-2">4.8★</div>
              <p className="text-mercury-text opacity-70">Average Rating</p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
