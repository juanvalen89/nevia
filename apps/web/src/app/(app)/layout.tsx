import Link from "next/link";
import { Logo } from "@/components/Logo";
import { requerirUsuario } from "@/lib/auth";
import { salir } from "@/app/acciones/auth";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const u = await requerirUsuario();
  return (
    <div className="min-h-screen bg-slate-50/50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" aria-label="Inicio"><Logo /></Link>
          <nav className="flex items-center gap-1 text-sm">
            <Link className="rounded-md px-3 py-2 text-slate-600 hover:bg-slate-100" href="/historial">Historial</Link>
            {u.rol === "ADMIN" && <Link className="rounded-md px-3 py-2 text-slate-600 hover:bg-slate-100" href="/admin">Administración</Link>}
            <form action={salir}><button className="rounded-md px-3 py-2 text-slate-600 hover:bg-slate-100">Salir</button></form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
      <footer className="mx-auto max-w-5xl px-4 pb-10 text-xs text-slate-400">
        Herramienta de apoyo. No es un diagnóstico. Desarrollada por Consultores Oftalmológicos.
      </footer>
    </div>
  );
}
