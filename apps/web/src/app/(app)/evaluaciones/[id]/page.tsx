import Link from "next/link";
import { redirect } from "next/navigation";
import type { DatosClinicos, Hallazgo, ResultadoEvaluacion } from "@nevia/motor";
import { db } from "@/lib/db";
import { evaluacionPropia } from "@/lib/evaluaciones";
import { marcarDerivado, nuevoControl } from "@/app/acciones/evaluaciones";
import { ConfirmarConducta } from "@/components/ConfirmarConducta";
import { Pasos } from "@/components/Pasos";
import { CATEGORIA_MOLES, CENTRO_REFERENCIA, NIVEL_COLOR, NIVEL_TEXTO, referencia } from "@/lib/presentacion";

function Lista({ titulo, items, vacio, tono }: { titulo: string; items: (Hallazgo | string)[]; vacio: string; tono: string }) {
  return (
    <div>
      <h3 className={`mb-2 text-sm font-semibold ${tono}`}>{titulo}</h3>
      {items.length ? (
        <ul className="space-y-1.5 text-sm text-slate-700">
          {items.map((h, i) => {
            const texto = typeof h === "string" ? h : h.texto;
            const ref = typeof h === "string" ? undefined : referencia(h.referencia);
            return (
              <li key={i} className="flex gap-2"><span aria-hidden="true" className={tono}>•</span>
                <span>{texto}{ref && <a href={ref.url} target="_blank" rel="noreferrer" className="ml-1 text-xs text-petroleo-600 hover:underline">[fuente]</a>}</span>
              </li>
            );
          })}
        </ul>
      ) : <p className="text-sm text-slate-400">{vacio}</p>}
    </div>
  );
}

export default async function Resultado({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ev } = await evaluacionPropia(id);
  if (ev.estado === "BORRADOR" || !ev.resultado) redirect(`/evaluaciones/${ev.id}/clinico`);
  const r = ev.resultado as unknown as ResultadoEvaluacion;
  const d = ev.datos as unknown as DatosClinicos;
  const c = NIVEL_COLOR[r.nivel];

  // Comparación con el control anterior de la misma lesión.
  const anterior = await db.evaluacion.findFirst({
    where: { lesionId: ev.lesionId, estado: "COMPLETA", fechaExamen: { lt: ev.fechaExamen }, id: { not: ev.id } },
    orderBy: { fechaExamen: "desc" },
  });
  const dAnt = anterior?.datos as DatosClinicos | undefined;
  const cambios: { campo: string; antes: number; ahora: number }[] = [];
  if (dAnt) {
    const comparar = (campo: string, a: number | null | undefined, b: number | null | undefined) => {
      if (a != null && b != null) cambios.push({ campo, antes: a, ahora: b });
    };
    comparar("Espesor (mm)", dAnt.espesorMm, d.espesorMm);
    comparar("Diámetro basal mayor (mm)", dAnt.diametroBasalMayorMm, d.diametroBasalMayorMm);
  }
  // Definición de crecimiento de Shields 2019: aumento >= 0,5 mm de base o espesor.
  const posibleCrecimiento = cambios.some((x) => x.ahora - x.antes >= 0.5) && d.crecimiento !== "confirmado";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Pasos actual={3} />

      <section className={`rounded-2xl border ${c.borde} ${c.fondo} p-6`}>
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Evaluación de riesgo · HC {ev.lesion.paciente.historiaClinica} · {ev.lesion.ojo === "OD" ? "Ojo derecho" : "Ojo izquierdo"}</p>
        <h1 className={`mt-1 text-3xl font-bold tracking-tight ${c.texto}`}>{NIVEL_TEXTO[r.nivel]}</h1>
        <ul className="mt-3 space-y-1 text-sm text-slate-800">{r.motivos.map((m) => <li key={m}>{m}</li>)}</ul>
        <div className="mt-5 rounded-xl bg-white/70 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Conducta sugerida</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{r.conducta}</p>
          <p className="mt-2 text-sm text-slate-700"><span className="font-medium">Plazo orientativo: </span>{r.plazo ?? "a definir por el médico tratante (pendiente de validación del protocolo)."}</p>
          {r.nivel !== "bajo" && <p className="mt-2 text-sm text-slate-700"><span className="font-medium">Centro de referencia sugerido: </span>{CENTRO_REFERENCIA.nombre}. Podés derivar al centro que consideres adecuado.</p>}
        </div>
        {r.peorEscenario !== r.nivel && (
          <p className="mt-4 text-sm text-slate-700">Si los datos no evaluados resultaran positivos, el nivel sería <strong>{NIVEL_TEXTO[r.peorEscenario]}</strong>.</p>
        )}
        <p className="mt-4 text-xs text-slate-500">{r.advertencia}</p>
      </section>

      {posibleCrecimiento && (
        <section className="rounded-2xl border border-riesgo-intermedio/30 bg-riesgo-intermedioFondo p-5 text-sm text-slate-800">
          <strong>Posible crecimiento:</strong> hay un aumento de 0,5 mm o más respecto del control anterior (definición de crecimiento de Shields 2019). Revisá si corresponde marcar «crecimiento sospechado» o «confirmado» y recalcular.
        </section>
      )}

      <section className="tarjeta grid gap-6 sm:grid-cols-2">
        <Lista titulo="Hallazgos de riesgo" items={r.hallazgosPositivos} vacio="Ninguno" tono="text-riesgo-alto" />
        <Lista titulo="Hallazgos negativos" items={r.hallazgosNegativos} vacio="Ninguno" tono="text-riesgo-bajo" />
        <Lista titulo="Datos no evaluados" items={r.datosNoEvaluados} vacio="Ninguno" tono="text-riesgo-insuficiente" />
        <Lista titulo="Datos mínimos faltantes" items={r.datosMinimosFaltantes} vacio="Completos" tono="text-riesgo-insuficiente" />
        {(r.hallazgosSugestivos.length > 0 || r.hallazgosTranquilizadores.length > 0) && (<>
          <Lista titulo="Hallazgos sugestivos (contexto)" items={r.hallazgosSugestivos} vacio="Ninguno" tono="text-riesgo-intermedio" />
          <Lista titulo="Hallazgos tranquilizadores (contexto)" items={r.hallazgosTranquilizadores} vacio="Ninguno" tono="text-slate-500" />
        </>)}
      </section>

      <section className="tarjeta grid gap-6 sm:grid-cols-2">
        <div>
          <h3 className="mb-1 text-sm font-semibold">TFSOM-DIM <a className="text-xs font-normal text-petroleo-600 hover:underline" href={referencia("shields2019")?.url} target="_blank" rel="noreferrer">Shields 2019</a></h3>
          <p className="mb-3 text-xs text-slate-500">{r.tfsom.presentes} de 6 factores presentes · {r.tfsom.noEvaluados} no evaluados</p>
          <ul className="space-y-1 text-sm">
            {r.tfsom.factores.map((f) => (
              <li key={f.codigo} className="flex items-center justify-between gap-2">
                <span><span className="inline-block w-9 font-mono text-xs text-slate-500">{f.codigo}</span>{f.nombre}</span>
                <span className={`text-xs font-medium ${f.estado === "presente" ? "text-riesgo-alto" : f.estado === "ausente" ? "text-riesgo-bajo" : "text-slate-400"}`}>{f.estado.replace("_", " ")}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-1 text-sm font-semibold">MOLES <a className="text-xs font-normal text-petroleo-600 hover:underline" href={referencia("oxford")?.url} target="_blank" rel="noreferrer">Guía Oxford</a></h3>
          <p className="mb-3 text-xs text-slate-500">Puntaje {r.moles.cadena} = {r.moles.totalMinimo}{r.moles.totalMaximo !== r.moles.totalMinimo ? ` (hasta ${r.moles.totalMaximo} si faltan datos)` : ""} · {CATEGORIA_MOLES[r.moles.categoria]}</p>
          <ul className="space-y-1 text-sm">
            {r.moles.criterios.map((m) => (
              <li key={m.codigo} className="flex items-center justify-between gap-2">
                <span><span className="inline-block w-9 font-mono text-xs text-slate-500">{m.codigo}</span>{m.nombre}</span>
                <span className="font-mono text-xs">{m.puntaje ?? "?"}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {cambios.length > 0 && anterior && (
        <section className="tarjeta">
          <h3 className="mb-3 text-sm font-semibold">Comparación con el control del {anterior.fechaExamen.toLocaleDateString("es-AR", { timeZone: "UTC" })}</h3>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-slate-500"><th className="pb-2">Medida</th><th className="pb-2">Antes</th><th className="pb-2">Ahora</th><th className="pb-2">Diferencia</th></tr></thead>
            <tbody>{cambios.map((x) => (
              <tr key={x.campo} className="border-t border-slate-100"><td className="py-2">{x.campo}</td><td>{x.antes}</td><td>{x.ahora}</td>
                <td className={x.ahora - x.antes >= 0.5 ? "font-medium text-riesgo-intermedio" : ""}>{(x.ahora - x.antes >= 0 ? "+" : "") + (x.ahora - x.antes).toFixed(2)}</td></tr>
            ))}</tbody>
          </table>
        </section>
      )}

      <section className="tarjeta space-y-4">
        <h3 className="text-sm font-semibold">Tu conducta</h3>
        <p className="text-xs text-slate-500">La decisión es del médico. Si no coincidís con la sugerencia, queda registrado el motivo para mejorar el protocolo.</p>
        <ConfirmarConducta evaluacionId={ev.id} confirmada={ev.conductaConfirmada} />
      </section>

      <section className="flex flex-wrap gap-3">
        <a href={`/evaluaciones/${ev.id}/informe`} className="btn-primario" target="_blank">Informe PDF para el especialista</a>
        <a href={`/evaluaciones/${ev.id}/hoja-paciente`} className="btn-secundario" target="_blank">Hoja para el paciente</a>
        <Link href={`/evaluaciones/${ev.id}/clinico`} className="btn-secundario">Editar datos</Link>
        <form action={nuevoControl}><input type="hidden" name="evaluacionId" value={ev.id} /><button className="btn-secundario">Nuevo control de esta lesión</button></form>
        {!ev.derivadoEn ? (
          <form action={marcarDerivado}><input type="hidden" name="evaluacionId" value={ev.id} /><input type="hidden" name="centro" value={CENTRO_REFERENCIA.nombre} /><button className="btn-secundario">Marcar como derivado</button></form>
        ) : (
          <span className="self-center text-sm text-slate-500">Derivado a {ev.centroDerivacion} el {ev.derivadoEn.toLocaleDateString("es-AR")}</span>
        )}
      </section>

      <p className="text-xs text-slate-400">Protocolo {r.protocolo.id} v{r.protocolo.version}</p>
    </div>
  );
}
