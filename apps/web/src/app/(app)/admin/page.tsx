import Link from "next/link";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { cambiarUsuario } from "@/app/acciones/admin";
import { ListaEvaluaciones } from "@/components/ListaEvaluaciones";

export default async function Admin() {
  await requerirUsuario({ admin: true });
  const incluir = { lesion: { include: { paciente: true } } } as const;
  const [usuarios, altoRiesgo, derivados, auditoria, totales] = await Promise.all([
    db.usuario.findMany({ orderBy: [{ activo: "asc" }, { creadoEn: "desc" }] }),
    db.evaluacion.findMany({ where: { nivel: "ALTO" }, include: incluir, orderBy: { actualizadoEn: "desc" }, take: 20 }),
    db.evaluacion.findMany({ where: { derivadoEn: { not: null } }, include: incluir, orderBy: { derivadoEn: "desc" }, take: 20 }),
    db.auditoria.findMany({ include: { usuario: true }, orderBy: { creadoEn: "desc" }, take: 50 }),
    db.evaluacion.groupBy({ by: ["nivel"], where: { estado: "COMPLETA" }, _count: true }),
  ]);
  const total = (n: string) => totales.find((t) => t.nivel === n)?._count ?? 0;

  return (
    <div className="space-y-6">
      <h1 className="titulo">Administración</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["ALTO", "Alto"], ["INTERMEDIO", "Intermedio"], ["BAJO", "Bajo"], ["INSUFICIENTE", "Insuficiente"]].map(([k, t]) => (
          <div key={k} className="tarjeta"><p className="subtitulo">{t}</p><p className="text-2xl font-semibold">{total(k)}</p></div>
        ))}
      </div>

      <section className="tarjeta overflow-x-auto">
        <h2 className="mb-3 font-semibold">Usuarios y permisos</h2>
        <table className="w-full min-w-[640px] text-sm">
          <thead><tr className="text-left text-xs text-slate-500"><th className="pb-2">Nombre</th><th>Matrícula</th><th>Email</th><th>Rol</th><th>Estado</th><th /></tr></thead>
          <tbody>{usuarios.map((u) => (
            <tr key={u.id} className="border-t border-slate-100">
              <td className="py-2">{u.nombre}</td><td>{u.matricula}</td><td>{u.email}</td><td>{u.rol === "ADMIN" ? "Admin" : "Médico"}</td>
              <td>{u.activo ? <span className="text-riesgo-bajo">Activo</span> : <span className="text-riesgo-intermedio">Pendiente de verificación</span>}</td>
              <td className="flex justify-end gap-2 py-2">
                {[u.activo ? ["desactivar", "Desactivar"] : ["activar", "Activar"], u.rol === "ADMIN" ? ["quitar_admin", "Quitar admin"] : ["hacer_admin", "Hacer admin"]].map(([a, t]) => (
                  <form key={a} action={cambiarUsuario}><input type="hidden" name="usuarioId" value={u.id} /><input type="hidden" name="accion" value={a} /><button className="text-xs font-medium text-petroleo-600 hover:underline">{t}</button></form>
                ))}
              </td>
            </tr>
          ))}</tbody>
        </table>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="tarjeta"><h2 className="mb-3 font-semibold">Casos de alto riesgo</h2><ListaEvaluaciones filas={altoRiesgo} vacio="Sin casos de alto riesgo." extra={(f) => <>{f.derivadoEn ? "derivado" : "sin derivar"}</>} /></section>
        <section className="tarjeta"><h2 className="mb-3 font-semibold">Derivaciones</h2><ListaEvaluaciones filas={derivados} vacio="Sin derivaciones registradas." extra={(f) => <>{f.centroDerivacion}</>} /></section>
      </div>

      <section className="tarjeta overflow-x-auto">
        <h2 className="mb-3 font-semibold">Registro de auditoría (últimos 50 eventos)</h2>
        <table className="w-full min-w-[560px] text-xs">
          <thead><tr className="text-left text-slate-500"><th className="pb-2">Fecha</th><th>Usuario</th><th>Acción</th><th>Entidad</th></tr></thead>
          <tbody>{auditoria.map((a) => (
            <tr key={a.id} className="border-t border-slate-100"><td className="py-1.5">{a.creadoEn.toLocaleString("es-AR")}</td><td>{a.usuario?.email ?? "—"}</td><td>{a.accion}</td>
              <td>{a.entidad === "evaluacion" && a.entidadId ? <Link className="text-petroleo-600 hover:underline" href={`/evaluaciones/${a.entidadId}`}>evaluación</Link> : a.entidad ?? ""}</td></tr>
          ))}</tbody>
        </table>
      </section>
      <p className="text-xs text-slate-400">La exportación anonimizada para investigación y la comparación longitudinal avanzada quedan para la siguiente etapa.</p>
    </div>
  );
}
