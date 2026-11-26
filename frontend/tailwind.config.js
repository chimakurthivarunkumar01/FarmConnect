/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "farm-green": "#1a5a2a",
        "farm-light": "#f5f9f7",
        "farm-yellow": "#f4a940",
        "farm-dark": "#0d3418",
      },
    },
  },
  plugins: [],
}
