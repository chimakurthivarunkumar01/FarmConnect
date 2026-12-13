import { CheckCircle, Users, Leaf, TrendingUp } from "lucide-react"
import Navbar from "../components/Navbar"
import Footer from "../components/Footer"

export default function About() {
  return (
    <div className="min-h-screen bg-mercury-dark text-mercury-text">
      <Navbar />

      {/* Hero Section */}
      <div className="bg-gradient-to-b from-mercury-panel-1 to-mercury-dark border-b border-white border-opacity-6 py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-semibold text-mercury-text mb-6">
            About FarmConnect
          </h1>
          <p className="text-mercury-text opacity-70 text-xl">
            Revolutionizing agricultural trade by connecting farmers directly with retailers
          </p>
        </div>
      </div>

      {/* Mission Section */}
      <section className="py-20 px-4 bg-mercury-dark">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-semibold text-mercury-text mb-6">
                Our Mission
              </h2>
              <p className="text-mercury-text opacity-80 mb-4">
                FarmConnect aims to eliminate middlemen and create direct connections between farmers and retailers. We believe in fair prices, authentic products, and sustainable farming practices.
              </p>
              <p className="text-mercury-text opacity-80">
                By leveraging technology, we empower farmers to reach more customers and help retailers access premium agricultural products at transparent prices.
              </p>
            </div>
            <div className="card-mercury p-8">
              <Leaf className="text-mercury-accent mb-4" size={48} />
              <h3 className="text-2xl font-semibold text-mercury-text mb-4">
                Sustainable Agriculture
              </h3>
              <p className="text-mercury-text opacity-70">
                We promote organic farming practices and support farmers in adopting sustainable methods that benefit both the environment and consumers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20 px-4 bg-mercury-panel-1 border-t border-white border-opacity-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-semibold text-mercury-text mb-12 text-center">
            Our Core Values
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Users,
                title: "Community",
                description: "Building a strong network of farmers and retailers",
              },
              {
                icon: TrendingUp,
                title: "Growth",
                description: "Helping farmers and businesses grow together",
              },
              {
                icon: Leaf,
                title: "Sustainability",
                description: "Promoting eco-friendly farming practices",
              },
              {
                icon: CheckCircle,
                title: "Quality",
                description: "Ensuring only the best products reach customers",
              },
            ].map((value, idx) => {
              const Icon = value.icon
              return (
                <div key={idx} className="card-mercury text-center">
                  <Icon className="text-mercury-accent mx-auto mb-4" size={40} />
                  <h3 className="text-xl font-semibold text-mercury-text mb-2">
                    {value.title}
                  </h3>
                  <p className="text-mercury-text opacity-70 text-sm">
                    {value.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 px-4 bg-mercury-dark">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-semibold text-mercury-text mb-12 text-center">
            Our Impact
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { number: "1,200+", label: "Farmers Connected" },
              { number: "50K+", label: "Active Retailers" },
              { number: "500+", label: "Products Available" },
              { number: "10M+", label: "Orders Completed" },
            ].map((stat, idx) => (
              <div key={idx} className="card-mercury text-center">
                <div className="text-5xl font-bold text-mercury-accent mb-2">
                  {stat.number}
                </div>
                <p className="text-mercury-text opacity-70">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20 px-4 bg-mercury-panel-1 border-t border-white border-opacity-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-semibold text-mercury-text mb-12 text-center">
            Our Team
          </h2>

          <p className="text-center text-mercury-text opacity-70 max-w-2xl mx-auto mb-16">
            FarmConnect is built by a passionate team of farmers, technologists, and entrepreneurs dedicated to transforming agricultural trade. We work together with farmers and retailers to create a fairer, more transparent marketplace.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                name: "Rajesh Sharma",
                role: "Founder & CEO",
                image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop",
              },
              {
                name: "Priya Patel",
                role: "COO",
                image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop",
              },
              {
                name: "Amit Kumar",
                role: "CTO",
                image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop",
              },
            ].map((member, idx) => (
              <div key={idx} className="card-mercury text-center">
                <img
                  src={member.image}
                  alt={member.name}
                  className="w-24 h-24 rounded-full mx-auto mb-4 object-cover"
                />
                <h3 className="text-xl font-semibold text-mercury-text mb-1">
                  {member.name}
                </h3>
                <p className="text-mercury-accent text-sm">{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-mercury-dark">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-semibold text-mercury-text mb-6">
            Join the FarmConnect Movement
          </h2>
          <p className="text-mercury-text opacity-70 text-lg mb-8">
            Whether you are a farmer or retailer, join us in building a fairer agricultural marketplace
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="/register" className="btn-mercury-primary">
              Get Started Today
            </a>
            <a href="/contact" className="btn-mercury-secondary">
              Contact Us
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
