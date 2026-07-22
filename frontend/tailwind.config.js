/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        f1red: '#E10600',
        darkbg: '#0B0C10',
        glass: 'rgba(255, 255, 255, 0.05)',
      }
    },
  },
  plugins: [],
}
