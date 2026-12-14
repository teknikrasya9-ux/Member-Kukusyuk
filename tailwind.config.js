/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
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
        },
        primary: '#00652c',
        'primary-container': '#15803d',
        'on-primary': '#ffffff',
        'on-primary-container': '#d3ffd5',
        'primary-fixed': '#95f8a7',
        'on-primary-fixed': '#00210a',
        secondary: '#006c49',
        'secondary-container': '#6cf8bb',
        'on-secondary-container': '#00714d',
        'secondary-fixed': '#6ffbbe',
        'on-secondary-fixed': '#002113',
        'secondary-fixed-dim': '#4edea3',
        tertiary: '#006351',
        'tertiary-fixed-dim': '#3edebb',
        surface: '#fbf8fc',
        'surface-container-lowest': '#ffffff',
        'surface-container-low': '#f6f2f7',
        'surface-container': '#f0edf1',
        'surface-container-high': '#eae7eb',
        'surface-container-highest': '#e4e1e6',
        'surface-variant': '#e4e1e6',
        'on-surface': '#1b1b1e',
        'on-surface-variant': '#3f493f',
        'inverse-surface': '#303033',
        'inverse-on-surface': '#f3f0f4',
        outline: '#6f7a6e',
        'outline-variant': '#becabc',
        error: '#ba1a1a',
        'error-container': '#ffdad6',
        'on-error-container': '#93000a',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        display: ['"Space Grotesk"', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

