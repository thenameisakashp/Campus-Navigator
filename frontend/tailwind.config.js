/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#0A0F1D',
          800: '#111827',
          700: '#1F2937',
        },
        electric: {
          500: '#3B82F6',
          600: '#2563EB',
        },
        cyan: {
          400: '#22D3EE',
          500: '#06B6D4',
        }
      }
    },
  },
  plugins: [],
}
