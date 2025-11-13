import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./lib/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        midnight: {
          950: "#050714",
          900: "#0a101f",
          800: "#121a30",
          700: "#1c2645",
          600: "#2a3865",
          500: "#374a85",
          400: "#4d5ea8",
          300: "#7382cb",
          200: "#9ca7e1",
          100: "#cad0f1",
          50: "#e6e9fb"
        }
      }
    }
  },
  plugins: []
};

export default config;
