/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f4ff',
          100: '#e0e9ff',
          200: '#c2d1ff',
          300: '#95aaff',
          400: '#5d81ff',
          500: '#3455ff',
          600: '#1d3ce9',
          700: '#112bd1',
          800: '#0a1fa9',
          900: '#07146b',
        },
        success: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#22c55e',
          500: '#15803d',
          600: '#0f763e',
          700: '#166534',
          800: '#17694a',
          900: '#164e39',
        }
      },
    },
  },
  plugins: [],
}