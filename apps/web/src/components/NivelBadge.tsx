import type { NivelRiesgo } from "@prisma/client";

const ESTILOS: Record<NivelRiesgo, { texto: string; clase: string; icono: string }> = {
  ALTO: { texto: "Alto riesgo", clase: "bg-riesgo-altoFondo text-riesgo-alto ring-riesgo-alto/20", icono: "▲" },
  INTERMEDIO: { texto: "Riesgo intermedio", clase: "bg-riesgo-intermedioFondo text-riesgo-intermedio ring-riesgo-intermedio/20", icono: "◆" },
  BAJO: { texto: "Bajo riesgo", clase: "bg-riesgo-bajoFondo text-riesgo-bajo ring-riesgo-bajo/20", icono: "●" },
  INSUFICIENTE: { texto: "Información insuficiente", clase: "bg-riesgo-insuficienteFondo text-riesgo-insuficiente ring-riesgo-insuficiente/20", icono: "?" },
};

export function NivelBadge({ nivel }: { nivel: NivelRiesgo | null }) {
  if (!nivel) return <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200">Borrador</span>;
  const e = ESTILOS[nivel];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${e.clase}`}>
      <span aria-hidden="true">{e.icono}</span>{e.texto}
    </span>
  );
}
