"use client";

import { useActionState, useRef, useState } from "react";
import { subirImagenes } from "@/app/acciones/evaluaciones";

const TIPOS = [
  ["RETINOGRAFIA", "Retinografía"],
  ["ECOGRAFIA", "Ecografía modo B"],
  ["OCT", "OCT"],
  ["AUTOFLUORESCENCIA", "Autofluorescencia"],
  ["OTRO", "Otro estudio"],
] as const;

export function SubirImagenes({ evaluacionId }: { evaluacionId: string }) {
  const [estado, enviar, pendiente] = useActionState(subirImagenes, undefined);
  const [arrastrando, setArrastrando] = useState(false);
  const [nombres, setNombres] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  return (
    <form action={enviar} className="space-y-4">
      <input type="hidden" name="evaluacionId" value={evaluacionId} />
      <div>
        <label className="etiqueta" htmlFor="tipo">Tipo de estudio</label>
        <select id="tipo" name="tipo" className="campo">{TIPOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      </div>
      <label
        onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={(e) => {
          e.preventDefault(); setArrastrando(false);
          if (input.current && e.dataTransfer.files.length) {
            input.current.files = e.dataTransfer.files;
            setNombres(Array.from(e.dataTransfer.files).map((f) => f.name));
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-10 text-center transition ${arrastrando ? "border-turquesa-500 bg-turquesa-400/10" : "border-slate-300 hover:border-petroleo-500"}`}
      >
        <span className="text-sm font-medium text-slate-800">Arrastrá los archivos o hacé clic para elegirlos</span>
        <span className="mt-1 text-xs text-slate-500">JPG, PNG, WebP, TIFF o PDF · hasta 20 MB · se eliminan los metadatos</span>
        {nombres.length > 0 && <span className="mt-3 text-xs text-petroleo-700">{nombres.join(", ")}</span>}
        <input ref={input} type="file" name="archivos" multiple accept="image/jpeg,image/png,image/webp,image/tiff,application/pdf" className="sr-only"
          onChange={(e) => setNombres(Array.from(e.target.files ?? []).map((f) => f.name))} />
      </label>
      {estado?.error && <p role="alert" className="rounded-lg bg-riesgo-intermedioFondo px-3 py-2 text-sm text-riesgo-intermedio">{estado.error}</p>}
      {estado?.ok && <p role="status" className="rounded-lg bg-riesgo-bajoFondo px-3 py-2 text-sm text-riesgo-bajo">{estado.ok}</p>}
      <button className="btn-secundario w-full" disabled={pendiente}>{pendiente ? "Procesando…" : "Cargar archivos"}</button>
    </form>
  );
}
