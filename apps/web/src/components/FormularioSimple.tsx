"use client";

import { useActionState } from "react";
import type { EstadoForm } from "@/app/acciones/auth";

export function FormularioSimple({
  accion,
  boton,
  children,
}: {
  accion: (e: EstadoForm, f: FormData) => Promise<EstadoForm>;
  boton: string;
  children: React.ReactNode;
}) {
  const [estado, enviar, pendiente] = useActionState(accion, undefined);
  return (
    <form action={enviar} className="space-y-4">
      {children}
      {estado?.error && <p role="alert" className="rounded-lg bg-riesgo-altoFondo px-3 py-2 text-sm text-riesgo-alto">{estado.error}</p>}
      {estado?.ok && <p role="status" className="rounded-lg bg-riesgo-bajoFondo px-3 py-2 text-sm text-riesgo-bajo">{estado.ok}</p>}
      <button className="btn-primario w-full" disabled={pendiente}>{pendiente ? "Procesando…" : boton}</button>
    </form>
  );
}
