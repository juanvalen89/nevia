import type { NivelRiesgo, ResultadoEvaluacion } from "@nevia/motor";
import { PROTOCOLO_V0_1 } from "@nevia/motor";

export const NIVEL_TEXTO: Record<NivelRiesgo, string> = {
  alto: "ALTO",
  intermedio: "INTERMEDIO",
  bajo: "BAJO",
  insuficiente: "INFORMACIÓN INSUFICIENTE",
};

export const NIVEL_COLOR: Record<NivelRiesgo, { texto: string; fondo: string; borde: string; hex: string; hexFondo: string }> = {
  alto: { texto: "text-riesgo-alto", fondo: "bg-riesgo-altoFondo", borde: "border-riesgo-alto/30", hex: "#b42318", hexFondo: "#fef3f2" },
  intermedio: { texto: "text-riesgo-intermedio", fondo: "bg-riesgo-intermedioFondo", borde: "border-riesgo-intermedio/30", hex: "#b54708", hexFondo: "#fffaeb" },
  bajo: { texto: "text-riesgo-bajo", fondo: "bg-riesgo-bajoFondo", borde: "border-riesgo-bajo/30", hex: "#067647", hexFondo: "#ecfdf3" },
  insuficiente: { texto: "text-riesgo-insuficiente", fondo: "bg-riesgo-insuficienteFondo", borde: "border-riesgo-insuficiente/30", hex: "#475467", hexFondo: "#f2f4f7" },
};

export const CATEGORIA_MOLES: Record<ResultadoEvaluacion["moles"]["categoria"], string> = {
  nevus_comun: "nevus común",
  nevus_bajo_riesgo: "nevus de bajo riesgo",
  nevus_alto_riesgo: "nevus de alto riesgo",
  probable_melanoma: "probable melanoma",
};

export const referencia = (clave?: string) =>
  clave ? PROTOCOLO_V0_1.referencias[clave] : undefined;

/** Texto para el paciente, en lenguaje simple y sin términos alarmantes ni diagnósticos. */
export const TEXTO_PACIENTE: Record<NivelRiesgo, { que: string; hacer: string }> = {
  alto: {
    que: "En el fondo de su ojo se encontró una mancha pigmentada con características que conviene que evalúe pronto un especialista en tumores oculares.",
    hacer: "Pida un turno prioritario con un especialista en retina y oncología ocular. Lleve esta hoja.",
  },
  intermedio: {
    que: "En el fondo de su ojo se encontró una mancha pigmentada (similar a un lunar) que tiene algunas características que conviene estudiar o controlar de cerca.",
    hacer: "Realice los controles indicados y consulte con un especialista en retina y oncología ocular.",
  },
  bajo: {
    que: "En el fondo de su ojo se encontró una mancha pigmentada (similar a un lunar) con características habituales de una lesión benigna.",
    hacer: "Es importante que realice los controles en las fechas indicadas, aunque no tenga síntomas.",
  },
  insuficiente: {
    que: "En el fondo de su ojo se encontró una mancha pigmentada que necesita estudios adicionales para poder evaluarla bien.",
    hacer: "Realice los estudios solicitados o consulte con un especialista en retina y oncología ocular.",
  },
};

export const CENTRO_REFERENCIA = {
  nombre: "Consultores Oftalmológicos",
  detalle: "Centro de referencia sugerido. Usted puede consultar en el centro especializado de su preferencia.",
  contacto: "Montevideo 1410 (C1018ACF), Ciudad de Buenos Aires · Turnos: (011) 2150-2990 · recepcion@consultoresoftalmologicos.com · consultoresoftalmologicos.com",
};
