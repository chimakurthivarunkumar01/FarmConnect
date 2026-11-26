import { Mail, Phone, MapPin } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-farm-dark text-white py-12">
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div>
            <h3 className="font-bold text-lg mb-4">FarmConnect</h3>
            <p className="text-gray-300">Direct agricultural marketplace connecting farmers and retailers.</p>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2 text-gray-300">
              <li><a href="#" className="hover:text-farm-yellow">About Us</a></li>
              <li><a href="#" className="hover:text-farm-yellow">Products</a></li>
              <li><a href="#" className="hover:text-farm-yellow">Blog</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Legal</h4>
            <ul className="space-y-2 text-gray-300">
              <li><a href="#" className="hover:text-farm-yellow">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-farm-yellow">Terms & Conditions</a></li>
              <li><a href="#" className="hover:text-farm-yellow">Contact</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Contact</h4>
            <div className="space-y-3 text-gray-300">
              <div className="flex items-center gap-2">
                <Mail size={18} />
                <span>info@farmconnect.in</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone size={18} />
                <span>+91 1800 123 4567</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin size={18} />
                <span>Hyderabad, Andhra Pradesh</span>
              </div>
            </div>
          </div>
        </div>

        <hr className="border-gray-700 mb-8" />
        <p className="text-center text-gray-400">
          © 2024 FarmConnect. All rights reserved. Demo Data Only.
        </p>
      </div>
    </footer>
  )
}
