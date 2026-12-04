import Link from "next/link";
import { evaluacionPropia } from "@/lib/evaluaciones";
import { eliminarImagen } from "@/app/acciones/evaluaciones";
import { SubirImagenes } from "@/components/SubirImagenes";
import { Pasos } from "@/components/Pasos";

const NOMBRE = { RETINOGRAFIA: "Retinografía", ECOGRAFIA: "Ecografía", OCT: "OCT", AUTOFLUORESCENCIA: "Autofluorescencia", OTRO: "Otro" } as const;

export default async function Imagenes({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ev } = await evaluacionPropia(id);
  const hayRetino = ev.imagenes.some((i) => i.tipo === "RETINOGRAFIA");
  return (
    <div className="mx-auto max-w-3xl">
      <Pasos actual={1} />
      <div className="grid gap-6 md:grid-cols-5">
        <div className="tarjeta md:col-span-2">
          <h1 className="mb-1 text-lg font-semibold">Imágenes</h1>
          <p className="subtitulo mb-4">HC {ev.lesion.paciente.historiaClinica} · {ev.lesion.ojo === "OD" ? "ojo derecho" : "ojo izquierdo"}</p>
          <SubirImagenes evaluacionId={ev.id} />
        </div>
        <div className="tarjeta md:col-span-3">
          <h2 className="mb-3 font-semibold">Archivos cargados ({ev.imagenes.length})</h2>
          {!ev.imagenes.length && <p className="py-8 text-center text-sm text-slate-500">Todavía no cargaste archivos. La retinografía es necesaria para clasificar.</p>}
          <ul className="grid grid-cols-2 gap-3">
            {ev.imagenes.map((img) => {
              const calidad = img.calidad as { aceptable?: boolean; avisos?: string[] } | null;
              return (
                <li key={img.id} className="overflow-hidden rounded-xl border border-slate-200">
                  {img.mime === "application/pdf" ? (
                    <a href={`/api/imagenes/${img.id}`} target="_blank" className="flex h-32 items-center justify-center bg-slate-50 text-sm text-petroleo-700">Ver PDF</a>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/imagenes/${img.id}`} alt={NOMBRE[img.tipo]} className="h-32 w-full bg-black object-contain" />
                  )}
                  <div className="space-y-1 p-2.5">
                    <p className="text-xs font-medium">{NOMBRE[img.tipo]}</p>
                    {calidad?.avisos?.length ? <p className="text-xs text-riesgo-intermedio">{calidad.avisos.join(" · ")}</p> : <p className="text-xs text-riesgo-bajo">Calidad técnica aceptable</p>}
                    <form action={eliminarImagen}>
                      <input type="hidden" name="evaluacionId" value={ev.id} /><input type="hidden" name="imagenId" value={img.id} />
                      <button className="text-xs text-slate-500 hover:text-riesgo-alto">Eliminar</button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-6 flex justify-end">
            <Link href={`/evaluaciones/${ev.id}/clinico`} className="btn-primario">{hayRetino ? "Continuar a datos clínicos" : "Continuar sin retinografía"}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
