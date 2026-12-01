/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        campusfit: {
          green: '#10b981',
          darkgreen: '#064e3b',
          amber: '#f59e0b',
        },
        brand: {
          charcoal: '#18181B',
          darkcard: '#1F1D1B',
          cream: '#F9F8F6',
          amber: '#F59E0B',
          amberdark: '#D97706',
          emerald: '#10B981',
          emeralddark: '#059669',
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

