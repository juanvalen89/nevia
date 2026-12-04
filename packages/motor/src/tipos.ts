/**
 * Tipos del motor clínico de Nevia.
 *
 * Convención: `null` o el valor "no_evaluado" significan que el dato NO se evaluó.
 * Un dato no evaluado nunca se interpreta como ausente.
 */

export type TriEstado = "presente" | "ausente" | "no_evaluado";

export type LiquidoSubretiniano =
  | "ausente"
  | "solo_oct" // trazas, visibles solo en OCT
  | "visible_fondo" // visible en la oftalmoscopía
  | "no_evaluado";

export type PigmentoNaranja =
  | "ausente"
  | "polvillo" // polvillo o dudoso
  | "confluente"
  | "no_evaluado";

export type FormaHongo = "ausente" | "incipiente" | "presente" | "no_evaluado";

export type Crecimiento =
  | "ninguno" // controles previos comparables sin cambios
  | "sin_controles_previos"
  | "sospechado" // cambio sospechado al comparar imágenes
  | "confirmado" // crecimiento confirmado por imágenes seriadas
  | "no_evaluado";

export type FuenteEspesor = "ecografia" | "oct";

export interface DatosClinicos {
  /** Edad en años. Solo contexto, no cambia el nivel en v0.1. */
  edad?: number | null;
  /** ¿La lesión se vio antes? Define el plazo de control en bajo riesgo. null = no se sabe. */
  lesionDocumentadaPreviamente?: boolean | null;

  /** El médico confirma que la retinografía tiene calidad suficiente y muestra la lesión completa. */
  retinografiaCalidadAceptable: boolean;

  espesorMm: number | null;
  espesorFuente?: FuenteEspesor | null;
  /** Solo relevante si el espesor se midió por OCT: el médico declara que la lesión es plana. */
  lesionPlanaPorOct?: boolean;

  diametroBasalMayorMm: number | null;
  diametroBasalMenorMm?: number | null;
  /** Diámetro basal mayor en diámetros de disco (MOLES puntúa en DD, no en mm). */
  diametroBasalMayorDD: number | null;

  liquidoSubretiniano: LiquidoSubretiniano;
  pigmentoNaranja: PigmentoNaranja;
  /** Pérdida de agudeza visual a 20/50 o peor atribuible a la lesión. */
  perdidaAgudezaVisual: TriEstado;
  /** Hueco acústico (baja reflectividad interna) en la ecografía. */
  huecoAcustico: TriEstado;
  formaHongo: FormaHongo;
  crecimiento: Crecimiento;

  // Hallazgos sugestivos o tranquilizadores: se muestran, no cambian el nivel en v0.1.
  margenA3mmDelDisco?: TriEstado;
  drusas?: TriEstado;
  alteracionesEPR?: TriEstado;
  halo?: TriEstado;
}

export type NivelRiesgo = "alto" | "intermedio" | "bajo" | "insuficiente";

export type EstadoFactor = "presente" | "ausente" | "no_evaluado";

export interface FactorTfsom {
  codigo: "T" | "F" | "S" | "O" | "M" | "DIM";
  nombre: string;
  estado: EstadoFactor;
  detalle: string;
  referencia: string;
}

export interface CriterioMoles {
  codigo: "M" | "O" | "L" | "E" | "S";
  nombre: string;
  /** Puntaje conocido (0, 1 o 2), o null si no se pudo puntuar. */
  puntaje: 0 | 1 | 2 | null;
  /** Mínimo y máximo posibles cuando falta información. */
  minimo: 0 | 1 | 2;
  maximo: 0 | 1 | 2;
  detalle: string;
}

export type CategoriaMoles =
  | "nevus_comun"
  | "nevus_bajo_riesgo"
  | "nevus_alto_riesgo"
  | "probable_melanoma";

export interface Hallazgo {
  texto: string;
  referencia?: string;
}

export interface ResultadoEvaluacion {
  nivel: NivelRiesgo;
  /** Nivel que tendría la lesión si todos los datos no evaluados fueran positivos. */
  peorEscenario: NivelRiesgo;
  /** Frases con la regla exacta que llevó al nivel. */
  motivos: string[];
  tfsom: {
    factores: FactorTfsom[];
    presentes: number;
    noEvaluados: number;
  };
  moles: {
    criterios: CriterioMoles[];
    totalMinimo: number;
    totalMaximo: number;
    /** Ej. "0-1-2-?-1" en el orden M-O-L-E-S. */
    cadena: string;
    categoria: CategoriaMoles;
  };
  hallazgosPositivos: Hallazgo[];
  hallazgosNegativos: Hallazgo[];
  hallazgosSugestivos: Hallazgo[];
  hallazgosTranquilizadores: Hallazgo[];
  datosNoEvaluados: string[];
  datosMinimosFaltantes: string[];
  conducta: string;
  plazo: string | null;
  protocolo: { id: string; version: string };
  advertencia: string;
}
