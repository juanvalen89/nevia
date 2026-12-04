import { datosInforme, respuestaPdf } from "@/lib/informe";
import { pdfInforme } from "@/lib/pdf";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await datosInforme(id, "informe");
  if (!d) return new Response("La evaluación no está completa", { status: 409 });
  return respuestaPdf(await pdfInforme(d), `nevia-informe-hc-${d.historiaClinica}.pdf`);
}
