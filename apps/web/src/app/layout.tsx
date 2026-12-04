import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Nevia · Triage de lesiones pigmentadas oculares",
  description: "Herramienta de apoyo para estructurar el riesgo de lesiones pigmentadas coroideas. No es un diagnóstico.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#0f4852" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={inter.variable}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
