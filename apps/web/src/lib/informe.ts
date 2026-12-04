import "server-only";
import type { DatosClinicos, ResultadoEvaluacion } from "@nevia/motor";
import { evaluacionPropia } from "./evaluaciones";
import { leerArchivo } from "./almacenamiento";
import { auditar } from "./auditoria";
import type { DatosInforme } from "./pdf";

const NOMBRE = { RETINOGRAFIA: "Retinografía", ECOGRAFIA: "Ecografía", OCT: "OCT", AUTOFLUORESCENCIA: "Autofluorescencia", OTRO: "Otro" } as const;

export async function datosInforme(id: string, tipo: "informe" | "hoja_paciente"): Promise<DatosInforme | null> {
  const { u, ev } = await evaluacionPropia(id);
  if (!ev.resultado || !ev.datos) return null;
  const imagenes = await Promise.all(
    ev.imagenes.filter((i) => i.mime === "image/jpeg").map(async (i) => ({ tipo: NOMBRE[i.tipo], datos: await leerArchivo(i.clave) })),
  );
  await auditar(u.id, `pdf_${tipo}`, "evaluacion", ev.id);
  return {
    historiaClinica: ev.lesion.paciente.historiaClinica,
    ojo: ev.lesion.ojo,
    edad: ev.lesion.paciente.edad,
    fechaExamen: ev.fechaExamen,
    medico: { nombre: ev.medico.nombre, matricula: ev.medico.matricula },
    agudezaVisual: ev.agudezaVisual,
    datos: ev.datos as unknown as DatosClinicos,
    resultado: ev.resultado as unknown as ResultadoEvaluacion,
    conductaMedico: ev.conductaConfirmada === false ? ev.conductaMedico : null,
    imagenes,
  };
}

export function respuestaPdf(buffer: Buffer, nombre: string) {
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${nombre}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
