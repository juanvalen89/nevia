import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        petroleo: { 50: "#eef7f8", 100: "#d5ebee", 200: "#a9d6dc", 500: "#1f6f7c", 600: "#155a66", 700: "#0f4852", 800: "#0b3840", 900: "#082a30" },
        turquesa: { 400: "#2dd4bf", 500: "#14b8a6", 600: "#0d9488" },
        riesgo: {
          alto: "#b42318", altoFondo: "#fef3f2",
          intermedio: "#b54708", intermedioFondo: "#fffaeb",
          bajo: "#067647", bajoFondo: "#ecfdf3",
          insuficiente: "#475467", insuficienteFondo: "#f2f4f7",
        },
      },
      fontFamily: { sans: ["var(--font-inter)", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
} satisfies Config;
