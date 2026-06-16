/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/app/**/*.{js,jsx,ts,tsx}",
    "./src/components/**/*.{js,jsx,ts,tsx}"
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#1a2b4c", // Deep Navy
        secondary: "#1b6d24", // Emerald Green
        accent: "#ffddb5", // Amber
        background: "#fbf8fc",
        surface: "#ffffff",
      },
      fontFamily: {
        inter: ["Inter"],
        mono: ["JetBrains Mono"]
      }
    },
  },
  plugins: [],
}
