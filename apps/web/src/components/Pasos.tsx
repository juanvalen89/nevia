const PASOS = ["Paciente", "Imágenes", "Datos clínicos", "Resultado"];

export function Pasos({ actual }: { actual: number }) {
  return (
    <ol className="mb-6 flex items-center gap-2 text-xs sm:text-sm" aria-label="Pasos de la evaluación">
      {PASOS.map((p, i) => (
        <li key={p} className="flex items-center gap-2" aria-current={i === actual ? "step" : undefined}>
          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${i < actual ? "bg-turquesa-500 text-white" : i === actual ? "bg-petroleo-700 text-white" : "bg-slate-200 text-slate-500"}`}>{i < actual ? "✓" : i + 1}</span>
          <span className={`hidden sm:inline ${i === actual ? "font-medium text-slate-900" : "text-slate-500"}`}>{p}</span>
          {i < PASOS.length - 1 && <span className="h-px w-4 bg-slate-300 sm:w-8" aria-hidden="true" />}
        </li>
      ))}
    </ol>
  );
}
