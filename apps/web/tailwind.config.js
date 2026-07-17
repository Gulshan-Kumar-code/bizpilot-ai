/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        base: {
          950: "#0F0D0A",
          900: "#15130F",
          800: "#1D1A15",
          700: "#28241D",
          600: "#3A342A",
          500: "#57503F",
          400: "#8A8271",
          300: "#B5AD9A",
          200: "#DAD4C4",
          100: "#F0ECE0",
        },
        gold: {
          400: "#E4C170",
          DEFAULT: "#D4A94A",
          600: "#B4872F",
          700: "#8C6A25",
        },
        good: { DEFAULT: "#6EBE8A", muted: "#1E2B22" },
        bad: { DEFAULT: "#E0685A", muted: "#2B1D1B" },
      },
      fontFamily: {
        display: ["Sora", "sans-serif"],
        sans: ["Inter", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
