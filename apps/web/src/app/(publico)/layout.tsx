import { Logo } from "@/components/Logo";

export default function LayoutPublico({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-petroleo-50 to-white px-4 py-12">
      <Logo className="mb-8" />
      <div className="w-full max-w-md">{children}</div>
      <p className="mt-8 max-w-md text-center text-xs text-slate-500">
        Herramienta de apoyo educativo y de estructuración del riesgo. No emite diagnósticos ni reemplaza el juicio clínico.
      </p>
    </main>
  );
}
