import { datosInforme, respuestaPdf } from "@/lib/informe";
import { pdfHojaPaciente } from "@/lib/pdf";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await datosInforme(id, "hoja_paciente");
  if (!d) return new Response("La evaluación no está completa", { status: 409 });
  return respuestaPdf(await pdfHojaPaciente(d), `nevia-indicaciones-hc-${d.historiaClinica}.pdf`);
}
