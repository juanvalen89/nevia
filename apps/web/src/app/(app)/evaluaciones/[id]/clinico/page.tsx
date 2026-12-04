import type { DatosClinicos } from "@nevia/motor";
import { evaluacionPropia } from "@/lib/evaluaciones";
import { calcularEvaluacion } from "@/app/acciones/evaluaciones";
import { Numero, Opciones } from "@/components/CampoClinico";
import { Pasos } from "@/components/Pasos";

const TRI = [["presente", "Presente"], ["ausente", "Ausente"], ["no_evaluado", "No evaluado"]] as const;

export default async function DatosClinicosPagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ev } = await evaluacionPropia(id);
  const d = (ev.datos ?? {}) as Partial<DatosClinicos>;
  const tieneRetino = ev.imagenes.some((i) => i.tipo === "RETINOGRAFIA");
  const triValor = (v?: string) => v ?? "no_evaluado";

  return (
    <div className="mx-auto max-w-2xl">
      <Pasos actual={2} />
      <form action={calcularEvaluacion} className="space-y-6">
        <input type="hidden" name="evaluacionId" value={ev.id} />

        <section className="tarjeta">
          <h2 className="text-lg font-semibold">Calidad y contexto</h2>
          <p className="subtitulo">Lo que no se evaluó se deja en «No evaluado»: nunca se toma como ausente.</p>
          <Opciones nombre="retinografiaCalidadAceptable" etiqueta={tieneRetino ? "¿La retinografía muestra la lesión completa con calidad suficiente?" : "No hay retinografía cargada: ¿la lesión se documentó con calidad suficiente?"}
            opciones={[["si", "Sí"], ["no", "No"]]} valor={d.retinografiaCalidadAceptable ? "si" : "no"} />
          <Opciones nombre="lesionDocumentadaPreviamente" etiqueta="¿La lesión estaba documentada en exámenes previos?"
            opciones={[["si", "Sí"], ["no", "No, es la primera vez"], ["no_evaluado", "No se sabe"]]}
            valor={d.lesionDocumentadaPreviamente === true ? "si" : d.lesionDocumentadaPreviamente === false ? "no" : "no_evaluado"} />
        </section>

        <section className="tarjeta divide-y divide-slate-100">
          <h2 className="pb-2 text-lg font-semibold">Tamaño</h2>
          <div className="grid gap-x-6 sm:grid-cols-2">
            <Numero nombre="diametroBasalMayorMm" etiqueta="Diámetro basal mayor" unidad="mm" valor={d.diametroBasalMayorMm} />
            <Numero nombre="diametroBasalMayorDD" etiqueta="Diámetro basal mayor" unidad="DD" valor={d.diametroBasalMayorDD} />
          </div>
          <div><Numero nombre="diametroBasalMenorMm" etiqueta="Diámetro basal menor" unidad="mm" valor={d.diametroBasalMenorMm} ficha="diametro" /></div>
          <div>
            <Numero nombre="espesorMm" etiqueta="Espesor" unidad="mm" valor={d.espesorMm} ficha="espesor" />
            <Opciones nombre="espesorFuente" etiqueta="Espesor medido con" opciones={[["ecografia", "Ecografía"], ["oct", "OCT"]]} valor={d.espesorFuente ?? "ecografia"} />
            <Opciones nombre="lesionPlanaPorOct" etiqueta="Si lo mediste por OCT: ¿la lesión es plana?" opciones={[["si", "Sí, plana"], ["no", "No"]]} valor={d.lesionPlanaPorOct ? "si" : "no"} />
          </div>
        </section>

        <section className="tarjeta divide-y divide-slate-100">
          <h2 className="pb-2 text-lg font-semibold">Signos de riesgo</h2>
          <Opciones nombre="liquidoSubretiniano" etiqueta="Líquido subretiniano" ficha="liquido" valor={d.liquidoSubretiniano}
            opciones={[["ausente", "Ausente"], ["solo_oct", "Solo en OCT"], ["visible_fondo", "Visible en el fondo de ojo"], ["no_evaluado", "No evaluado"]]} />
          <Opciones nombre="pigmentoNaranja" etiqueta="Pigmento naranja (lipofuscina)" ficha="pigmentoNaranja" valor={d.pigmentoNaranja}
            opciones={[["ausente", "Ausente"], ["polvillo", "Polvillo o dudoso"], ["confluente", "Confluente"], ["no_evaluado", "No evaluado"]]} />
          <Opciones nombre="perdidaAgudezaVisual" etiqueta="Síntomas: pérdida de AV a 20/50 (5/10) o peor por la lesión" ficha="sintomas" valor={triValor(d.perdidaAgudezaVisual)} opciones={TRI} />
          <Opciones nombre="huecoAcustico" etiqueta="Hueco acústico en la ecografía" ficha="huecoAcustico" valor={triValor(d.huecoAcustico)} opciones={TRI} />
          <Opciones nombre="formaHongo" etiqueta="Forma en hongo" ficha="formaHongo" valor={d.formaHongo}
            opciones={[["ausente", "Ausente"], ["incipiente", "Incipiente o dudosa"], ["presente", "Presente"], ["no_evaluado", "No evaluado"]]} />
          <Opciones nombre="crecimiento" etiqueta="Crecimiento en controles previos" ficha="crecimiento" valor={d.crecimiento}
            opciones={[["ninguno", "Sin crecimiento"], ["sin_controles_previos", "Sin imágenes previas"], ["sospechado", "Sospechado"], ["confirmado", "Confirmado"], ["no_evaluado", "No evaluado"]]} />
        </section>

        <section className="tarjeta divide-y divide-slate-100">
          <h2 className="pb-2 text-lg font-semibold">Otros hallazgos</h2>
          <p className="pb-2 text-xs text-slate-500">Se muestran en el informe como contexto; no cambian el nivel de riesgo en esta versión del protocolo.</p>
          <Opciones nombre="margenA3mmDelDisco" etiqueta="Margen a 3 mm o menos del disco óptico" ficha="disco" valor={triValor(d.margenA3mmDelDisco)} opciones={TRI} />
          <Opciones nombre="drusas" etiqueta="Drusas sobre la lesión" ficha="drusas" valor={triValor(d.drusas)} opciones={TRI} />
          <Opciones nombre="alteracionesEPR" etiqueta="Alteraciones del epitelio pigmentario" ficha="epr" valor={triValor(d.alteracionesEPR)} opciones={TRI} />
          <Opciones nombre="halo" etiqueta="Halo" ficha="halo" valor={triValor(d.halo)} opciones={TRI} />
        </section>

        <div className="flex justify-between gap-3">
          <a href={`/evaluaciones/${ev.id}/imagenes`} className="btn-secundario">Volver a imágenes</a>
          <button className="btn-primario">Calcular evaluación de riesgo</button>
        </div>
      </form>
    </div>
  );
}
