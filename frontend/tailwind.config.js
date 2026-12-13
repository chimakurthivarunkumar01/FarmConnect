/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Mercury Color Palette
        "mercury-dark": "#171721",      // Base: blue-tinted night
        "mercury-panel-1": "#1E1E2A",   // Panel color 1
        "mercury-panel-2": "#272735",   // Panel color 2
        "mercury-text": "#EDEDF3",      // Off-white text
        "mercury-accent": "#5266EB",    // Periwinkle buttons
        "mercury-paper": "#FCFCFA",     // Light paper for announcements
        
        // Keep FarmConnect branding
        "farm-green": "#1a5a2a",
        "farm-light": "#f5f9f7",
        "farm-yellow": "#f4a940",
        "farm-dark": "#0d3418",
      },
      fontFamily: {
        "mercury": ["Figtree", "ui-sans-serif", "system-ui"],
      },
      fontSize: {
        "mercury-hero": "49px",
        "mercury-subheading": "20px",
        "mercury-nav": "15px",
        "mercury-legal": "11px",
      },
      lineHeight: {
        "mercury-hero": "1.1",
      },
      borderRadius: {
        "mercury-button": "32px",
        "mercury-card": "16px",
      },
      backdropBlur: {
        "mercury": "12px",
      },
      opacity: {
        '6': '0.06',
        '12': '0.12',
      },
    },
  },
  plugins: [],
}
