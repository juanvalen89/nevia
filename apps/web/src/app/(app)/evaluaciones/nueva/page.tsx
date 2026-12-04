import { crearEvaluacion } from "@/app/acciones/evaluaciones";
import { FormularioSimple } from "@/components/FormularioSimple";
import { Pasos } from "@/components/Pasos";

export default async function NuevaEvaluacion({ searchParams }: { searchParams: Promise<{ hc?: string }> }) {
  const { hc } = await searchParams;
  const hoy = new Date().toISOString().slice(0, 10);
  return (
    <div className="mx-auto max-w-2xl">
      <Pasos actual={0} />
      <div className="tarjeta">
        <h1 className="titulo mb-1">Datos del paciente</h1>
        <p className="subtitulo mb-6">Sin nombre ni DNI: el paciente se identifica por el número de historia clínica de tu consultorio. Si la HC ya existe, se agrega como nuevo control.</p>
        <FormularioSimple accion={crearEvaluacion} boton="Continuar a imágenes">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="etiqueta" htmlFor="historiaClinica">Número de historia clínica</label><input className="campo" id="historiaClinica" name="historiaClinica" defaultValue={hc} required autoFocus /></div>
            <div><label className="etiqueta" htmlFor="fechaExamen">Fecha del examen</label><input className="campo" id="fechaExamen" name="fechaExamen" type="date" defaultValue={hoy} max={hoy} required /></div>
            <div><label className="etiqueta" htmlFor="edad">Edad</label><input className="campo" id="edad" name="edad" type="number" min={0} max={120} inputMode="numeric" /></div>
            <div><label className="etiqueta" htmlFor="sexo">Sexo (opcional)</label>
              <select className="campo" id="sexo" name="sexo" defaultValue=""><option value="">Sin especificar</option><option value="F">Femenino</option><option value="M">Masculino</option><option value="X">Otro</option></select></div>
          </div>
          <fieldset>
            <legend className="etiqueta">Ojo afectado</legend>
            <div className="grid grid-cols-2 gap-3">
              {[["OD", "Derecho"], ["OI", "Izquierdo"]].map(([v, t]) => (
                <label key={v} className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-3 text-sm has-[:checked]:border-petroleo-600 has-[:checked]:bg-petroleo-50 has-[:checked]:font-medium">
                  <input type="radio" name="ojo" value={v} required className="sr-only" />{t}
                </label>
              ))}
            </div>
          </fieldset>
          <div><label className="etiqueta" htmlFor="agudezaVisual">Agudeza visual del ojo afectado (opcional)</label><input className="campo" id="agudezaVisual" name="agudezaVisual" placeholder="Ej. 10/10 o 20/20" /></div>
          <label className="flex items-start gap-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            <input type="checkbox" name="consentimiento" value="si" required className="mt-0.5 h-4 w-4 accent-petroleo-700" />
            El paciente dio su consentimiento para el uso de sus imágenes y datos clínicos en esta evaluación.
          </label>
        </FormularioSimple>
      </div>
    </div>
  );
}
