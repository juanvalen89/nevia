"use client";

import { useActionState, useState } from "react";
import { confirmarConducta } from "@/app/acciones/evaluaciones";

export function ConfirmarConducta({ evaluacionId, confirmada }: { evaluacionId: string; confirmada: boolean | null }) {
  const [estado, enviar, pendiente] = useActionState(confirmarConducta, undefined);
  const [acuerdo, setAcuerdo] = useState(confirmada !== false);
  return (
    <form action={enviar} className="space-y-3">
      <input type="hidden" name="evaluacionId" value={evaluacionId} />
      <div className="flex flex-wrap gap-2">
        {[["si", "Coincido con la conducta sugerida"], ["no", "Indico otra conducta"]].map(([v, t]) => (
          <label key={v} className="cursor-pointer rounded-full border border-slate-300 px-3.5 py-1.5 text-sm has-[:checked]:border-petroleo-700 has-[:checked]:bg-petroleo-700 has-[:checked]:text-white">
            <input type="radio" name="acuerdo" value={v} className="sr-only" checked={(v === "si") === acuerdo} onChange={() => setAcuerdo(v === "si")} />{t}
          </label>
        ))}
      </div>
      {!acuerdo && (
        <div className="grid gap-3">
          <div><label className="etiqueta" htmlFor="conductaMedico">Conducta indicada</label><input className="campo" id="conductaMedico" name="conductaMedico" required /></div>
          <div><label className="etiqueta" htmlFor="motivoDiferencia">Motivo</label><textarea className="campo" id="motivoDiferencia" name="motivoDiferencia" rows={2} required /></div>
        </div>
      )}
      <div><label className="etiqueta" htmlFor="proximoControl">Próximo control (opcional)</label><input className="campo max-w-[12rem]" id="proximoControl" name="proximoControl" type="date" /></div>
      {estado?.error && <p className="text-sm text-riesgo-alto">{estado.error}</p>}
      {estado?.ok && <p className="text-sm text-riesgo-bajo">{estado.ok}</p>}
      <button className="btn-primario" disabled={pendiente}>Registrar conducta</button>
    </form>
  );
}
