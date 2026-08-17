/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: { 950: '#050508', 900: '#0b0b12', 800: '#12121e', 700: '#1b1b2e' },
        neon: { cyan: '#00f0ff', green: '#00ff88', orange: '#ff9900', red: '#ff0055', purple: '#b026ff', blue: '#3b82f6', gold: '#ffd700' }
      }
    },
  },
  plugins: [],
}
