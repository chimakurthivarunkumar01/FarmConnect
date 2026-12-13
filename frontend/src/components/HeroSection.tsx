import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useState } from 'react'

interface HeroProps {
  headline: string
  subheading: string
  ctaText?: string
  ctaLink?: string
  backgroundImage?: string
}

export default function HeroSection({ 
  headline, 
  subheading, 
  ctaText = "Get Started",
  ctaLink = "/register",
  backgroundImage = "https://images.unsplash.com/photo-1500382017468-f049863256f0?w=1920&h=1080&fit=crop"
}: HeroProps) {
  const [scrollY, setScrollY] = useState(0)

  const handleScroll = () => {
    setScrollY(window.scrollY)
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('scroll', handleScroll, { passive: true })
  }

  return (
    <div className="relative w-full h-screen overflow-hidden bg-mercury-dark">
      {/* Background Image with Parallax */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-transform duration-500"
        style={{
          backgroundImage: `url('${backgroundImage}')`,
          transform: `scale(${1 + scrollY * 0.0001}) brightness(${1 - scrollY * 0.0003})`,
        }}
      >
        {/* Gradient Overlay - fade to dark at top */}
        <div className="absolute inset-0 bg-gradient-to-b from-mercury-dark from-10% to-transparent opacity-80"></div>
        
        {/* Mist effect */}
        <div className="absolute inset-0 backdrop-blur-sm bg-black bg-opacity-20"></div>
      </div>

      {/* Hero Content */}
      <div className="relative z-10 h-full flex flex-col items-center justify-center px-4 text-center">
        {/* Hero Text - Fade in animation */}
        <div className="animate-fade-in max-w-3xl">
          {/* Main Headline */}
          <h1 className="hero-headline mb-6">
            {headline}
          </h1>

          {/* Subheading */}
          <p className="hero-subtext mb-12 text-opacity-90">
            {subheading}
          </p>

          {/* Sign-up Control */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
            <div className="signup-control">
              <input
                type="email"
                placeholder="Enter your email"
                className="input-mercury bg-transparent flex-1 border-none focus:ring-0"
              />
              <button className="btn-mercury-primary flex items-center gap-2">
                Get Started
                <ArrowRight size={16} />
              </button>
            </div>
            <Link to="/products" className="btn-mercury-secondary">
              Explore Products
            </Link>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2">
          <div className="animate-bounce text-mercury-text opacity-50 text-sm">
            ↓ Scroll to explore
          </div>
        </div>
      </div>
    </div>
  )
}
