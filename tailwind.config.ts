import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#22242a",
        paper: "#fffaf0",
        mint: "#7ddfc0",
        coral: "#ff7b72",
        honey: "#ffd166",
        night: "#26283d"
      },
      boxShadow: {
        soft: "0 18px 60px rgba(34, 36, 42, 0.18)"
      }
    }
  },
  plugins: []
};

export default config;
