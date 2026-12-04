import Link from "next/link";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { ListaEvaluaciones } from "@/components/ListaEvaluaciones";

export default async function Inicio() {
  const u = await requerirUsuario();
  const incluir = { lesion: { include: { paciente: true } } } as const;
  const en30dias = new Date(Date.now() + 30 * 864e5);
  const [pendientes, controles, recientes] = await Promise.all([
    db.evaluacion.findMany({
      where: { medicoId: u.id, OR: [{ estado: "BORRADOR" }, { nivel: "INSUFICIENTE" }, { nivel: "ALTO", derivadoEn: null }] },
      include: incluir, orderBy: { actualizadoEn: "desc" }, take: 10,
    }),
    db.evaluacion.findMany({
      where: { medicoId: u.id, proximoControl: { lte: en30dias } },
      include: incluir, orderBy: { proximoControl: "asc" }, take: 10,
    }),
    db.evaluacion.findMany({ where: { medicoId: u.id, estado: "COMPLETA" }, include: incluir, orderBy: { actualizadoEn: "desc" }, take: 5 }),
  ]);

  return (
    <div className="space-y-6">
      <section className="tarjeta flex flex-col items-start justify-between gap-4 bg-gradient-to-br from-petroleo-700 to-petroleo-900 text-white sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Hola, {u.nombre.split(" ")[0]}</h1>
          <p className="mt-1 text-sm text-petroleo-100">Evaluá una lesión pigmentada del fondo de ojo en menos de 3 minutos.</p>
        </div>
        <Link href="/evaluaciones/nueva" className="btn bg-turquesa-400 text-petroleo-900 hover:bg-turquesa-500">+ Nueva evaluación</Link>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="tarjeta">
          <h2 className="mb-1 font-semibold">Casos pendientes</h2>
          <p className="subtitulo mb-3">Borradores, información insuficiente y alto riesgo sin derivar.</p>
          <ListaEvaluaciones filas={pendientes} vacio="No hay casos pendientes." />
        </section>
        <section className="tarjeta">
          <h2 className="mb-1 font-semibold">Controles próximos</h2>
          <p className="subtitulo mb-3">Vencidos o en los próximos 30 días.</p>
          <ListaEvaluaciones filas={controles} vacio="No hay controles próximos." extra={(f) => <>control {f.proximoControl?.toLocaleDateString("es-AR", { timeZone: "UTC" })}</>} />
        </section>
      </div>

      <section className="tarjeta">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Informes recientes</h2>
          <Link href="/historial" className="text-sm font-medium text-petroleo-600 hover:underline">Ver historial</Link>
        </div>
        <ListaEvaluaciones filas={recientes} vacio="Todavía no hay evaluaciones." />
      </section>
    </div>
  );
}
