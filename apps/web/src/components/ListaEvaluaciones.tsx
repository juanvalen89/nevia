import Link from "next/link";
import type { Evaluacion, Lesion, Paciente } from "@prisma/client";
import { NivelBadge } from "./NivelBadge";

type Fila = Evaluacion & { lesion: Lesion & { paciente: Paciente } };
const fecha = (d: Date) => d.toLocaleDateString("es-AR", { timeZone: "UTC" });

export function ListaEvaluaciones({ filas, vacio, extra }: { filas: Fila[]; vacio: string; extra?: (f: Fila) => React.ReactNode }) {
  if (!filas.length) return <p className="py-6 text-center text-sm text-slate-500">{vacio}</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {filas.map((f) => (
        <li key={f.id}>
          <Link href={f.estado === "BORRADOR" ? `/evaluaciones/${f.id}/imagenes` : `/evaluaciones/${f.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-slate-50">
            <div>
              <p className="text-sm font-medium text-slate-900">HC {f.lesion.paciente.historiaClinica} · {f.lesion.ojo === "OD" ? "Ojo derecho" : "Ojo izquierdo"}</p>
              <p className="text-xs text-slate-500">Examen {fecha(f.fechaExamen)}{extra ? <> · {extra(f)}</> : null}</p>
            </div>
            <NivelBadge nivel={f.estado === "BORRADOR" ? null : f.nivel} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
