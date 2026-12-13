import { Mail, Phone, MapPin, Leaf } from "lucide-react"
import { Link } from "react-router-dom"

export default function Footer() {
  return (
    <footer className="bg-mercury-panel-1 border-t border-white border-opacity-6">
      <div className="max-w-7xl mx-auto px-4 py-16">
        {/* Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Leaf size={24} className="text-mercury-accent" />
              <span className="text-sm font-semibold tracking-wide">FARMCONNECT</span>
            </div>
            <p className="text-mercury-text opacity-70 text-sm leading-relaxed">
              Direct agricultural marketplace connecting farmers and retailers with authentic, farm-fresh products.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold text-mercury-text mb-6 text-sm uppercase tracking-widest">
              Products
            </h4>
            <ul className="space-y-3">
              <li>
                <Link to="/products" className="text-mercury-text opacity-70 hover:text-mercury-accent transition text-sm">
                  Browse Products
                </Link>
              </li>
              <li>
                <Link to="/farmers" className="text-mercury-text opacity-70 hover:text-mercury-accent transition text-sm">
                  Our Farmers
                </Link>
              </li>
              <li>
                <a href="#categories" className="text-mercury-text opacity-70 hover:text-mercury-accent transition text-sm">
                  Categories
                </a>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-semibold text-mercury-text mb-6 text-sm uppercase tracking-widest">
              Company
            </h4>
            <ul className="space-y-3">
              <li>
                <Link to="/about" className="text-mercury-text opacity-70 hover:text-mercury-accent transition text-sm">
                  About Us
                </Link>
              </li>
              <li>
                <a href="#blog" className="text-mercury-text opacity-70 hover:text-mercury-accent transition text-sm">
                  Blog
                </a>
              </li>
              <li>
                <a href="#careers" className="text-mercury-text opacity-70 hover:text-mercury-accent transition text-sm">
                  Careers
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold text-mercury-text mb-6 text-sm uppercase tracking-widest">
              Contact
            </h4>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Mail size={16} className="text-mercury-accent flex-shrink-0 mt-0.5" />
                <span className="text-mercury-text opacity-70 text-sm">
                  info@farmconnect.in
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Phone size={16} className="text-mercury-accent flex-shrink-0 mt-0.5" />
                <span className="text-mercury-text opacity-70 text-sm">
                  +91 1800 123 4567
                </span>
              </div>
              <div className="flex items-start gap-3">
                <MapPin size={16} className="text-mercury-accent flex-shrink-0 mt-0.5" />
                <span className="text-mercury-text opacity-70 text-sm">
                  Hyderabad, Andhra Pradesh, India
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-white border-opacity-6 py-8">
          {/* Legal Links */}
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
            <div className="flex gap-6 text-sm flex-wrap justify-center md:justify-start">
              <Link to="/privacy" className="text-mercury-text opacity-60 hover:text-mercury-accent transition">
                Privacy Policy
              </Link>
              <Link to="/terms" className="text-mercury-text opacity-60 hover:text-mercury-accent transition">
                Terms of Service
              </Link>
              <a href="#cookies" className="text-mercury-text opacity-60 hover:text-mercury-accent transition">
                Cookie Settings
              </a>
            </div>
          </div>

          {/* Copyright */}
          <div className="text-center">
            <p className="text-mercury-text opacity-50 text-xs">
              © {new Date().getFullYear()} FarmConnect. All rights reserved. | Demo Data Only
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
