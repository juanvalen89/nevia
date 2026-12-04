import type { DatosClinicos, TriEstado } from "@nevia/motor";

/** Convierte el formulario clínico en DatosClinicos del motor. Vacío = no evaluado. */
export function datosDesdeFormulario(f: FormData, extra: { edad: number | null }): DatosClinicos {
  const txt = (k: string) => String(f.get(k) ?? "").trim();
  const num = (k: string): number | null => {
    const v = txt(k).replace(",", ".");
    if (!v) return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const opcion = <T extends string>(k: string, validas: readonly T[], porDefecto: T): T => {
    const v = txt(k) as T;
    return validas.includes(v) ? v : porDefecto;
  };
  const tri = (k: string): TriEstado => opcion(k, ["presente", "ausente", "no_evaluado"] as const, "no_evaluado");
  const previa = txt("lesionDocumentadaPreviamente");

  return {
    edad: extra.edad,
    lesionDocumentadaPreviamente: previa === "si" ? true : previa === "no" ? false : null,
    retinografiaCalidadAceptable: txt("retinografiaCalidadAceptable") === "si",
    espesorMm: num("espesorMm"),
    espesorFuente: opcion("espesorFuente", ["ecografia", "oct"] as const, "ecografia"),
    lesionPlanaPorOct: txt("lesionPlanaPorOct") === "si",
    diametroBasalMayorMm: num("diametroBasalMayorMm"),
    diametroBasalMenorMm: num("diametroBasalMenorMm"),
    diametroBasalMayorDD: num("diametroBasalMayorDD"),
    liquidoSubretiniano: opcion("liquidoSubretiniano", ["ausente", "solo_oct", "visible_fondo", "no_evaluado"] as const, "no_evaluado"),
    pigmentoNaranja: opcion("pigmentoNaranja", ["ausente", "polvillo", "confluente", "no_evaluado"] as const, "no_evaluado"),
    perdidaAgudezaVisual: tri("perdidaAgudezaVisual"),
    huecoAcustico: tri("huecoAcustico"),
    formaHongo: opcion("formaHongo", ["ausente", "incipiente", "presente", "no_evaluado"] as const, "no_evaluado"),
    crecimiento: opcion("crecimiento", ["ninguno", "sin_controles_previos", "sospechado", "confirmado", "no_evaluado"] as const, "no_evaluado"),
    margenA3mmDelDisco: tri("margenA3mmDelDisco"),
    drusas: tri("drusas"),
    alteracionesEPR: tri("alteracionesEPR"),
    halo: tri("halo"),
  };
}
