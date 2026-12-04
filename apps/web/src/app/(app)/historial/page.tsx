import Link from "next/link";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { ListaEvaluaciones } from "@/components/ListaEvaluaciones";

export default async function Historial({ searchParams }: { searchParams: Promise<{ hc?: string }> }) {
  const u = await requerirUsuario();
  const { hc } = await searchParams;
  const filas = await db.evaluacion.findMany({
    where: {
      medicoId: u.id,
      ...(hc ? { lesion: { paciente: { historiaClinica: { contains: hc.trim(), mode: "insensitive" } } } } : {}),
    },
    include: { lesion: { include: { paciente: true } } },
    orderBy: { fechaExamen: "desc" },
    take: 100,
  });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="titulo">Historial</h1><p className="subtitulo">Tus evaluaciones e informes, del más reciente al más antiguo.</p></div>
        <form className="flex gap-2" role="search">
          <input className="campo" name="hc" defaultValue={hc} placeholder="Buscar por N° de HC" aria-label="Buscar por número de historia clínica" />
          <button className="btn-secundario">Buscar</button>
        </form>
      </div>
      <div className="tarjeta">
        <ListaEvaluaciones filas={filas} vacio={hc ? "No hay evaluaciones con esa historia clínica." : "Todavía no hay evaluaciones."} />
        {hc && <Link href={`/evaluaciones/nueva?hc=${encodeURIComponent(hc)}`} className="btn-secundario mt-4">Nueva evaluación para HC {hc}</Link>}
      </div>
    </div>
  );
}
