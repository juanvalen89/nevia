import { FICHAS } from "@/lib/didactica";

export function Ficha({ id }: { id: keyof typeof FICHAS }) {
  const f = FICHAS[id];
  if (!f) return null;
  return (
    <details className="group mt-2 rounded-lg bg-petroleo-50/60 text-sm">
      <summary className="cursor-pointer list-none px-3 py-2 text-xs font-medium text-petroleo-700 marker:hidden">
        <span className="group-open:hidden">¿Cómo lo reconozco?</span><span className="hidden group-open:inline">Ocultar ayuda</span>
      </summary>
      <dl className="space-y-1.5 px-3 pb-3 text-xs text-slate-700">
        <div><dt className="inline font-semibold">Qué es: </dt><dd className="inline">{f.queEs}</dd></div>
        <div><dt className="inline font-semibold">Estudio: </dt><dd className="inline">{f.estudio}</dd></div>
        <div><dt className="inline font-semibold">Cómo evaluarlo: </dt><dd className="inline">{f.comoEvaluar}</dd></div>
        {f.confusiones && <div><dt className="inline font-semibold">Con qué se confunde: </dt><dd className="inline">{f.confusiones}</dd></div>}
        <div className="text-slate-500">Fuente: {f.referencia}</div>
      </dl>
    </details>
  );
}

export function Opciones({
  nombre, etiqueta, opciones, valor, ficha,
}: {
  nombre: string;
  etiqueta: string;
  opciones: readonly (readonly [string, string])[];
  valor?: string;
  ficha?: keyof typeof FICHAS;
}) {
  return (
    <fieldset className="py-4">
      <legend className="etiqueta">{etiqueta}</legend>
      <div className="flex flex-wrap gap-2">
        {opciones.map(([v, t]) => (
          <label key={v} className="cursor-pointer rounded-full border border-slate-300 px-3.5 py-1.5 text-sm text-slate-700 transition hover:border-petroleo-500 has-[:checked]:border-petroleo-700 has-[:checked]:bg-petroleo-700 has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-turquesa-500">
            <input type="radio" name={nombre} value={v} defaultChecked={(valor ?? "no_evaluado") === v} className="sr-only" />{t}
          </label>
        ))}
      </div>
      {ficha && <Ficha id={ficha} />}
    </fieldset>
  );
}

export function Numero({ nombre, etiqueta, unidad, valor, ficha }: { nombre: string; etiqueta: string; unidad: string; valor?: number | null; ficha?: keyof typeof FICHAS }) {
  return (
    <div className="py-4">
      <label className="etiqueta" htmlFor={nombre}>{etiqueta}</label>
      <div className="flex items-center gap-2">
        <input className="campo max-w-[10rem]" id={nombre} name={nombre} inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" defaultValue={valor ?? ""} placeholder="No evaluado" />
        <span className="text-sm text-slate-500">{unidad}</span>
      </div>
      {ficha && <Ficha id={ficha} />}
    </div>
  );
}
