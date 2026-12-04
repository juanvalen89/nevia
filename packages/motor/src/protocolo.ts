import type { NivelRiesgo } from "./tipos.js";

/**
 * Protocolo clínico versionado.
 *
 * Todos los umbrales vienen de las publicaciones citadas en `referencias`.
 * Las reglas de combinación entre TFSOM-DIM y MOLES y los plazos son decisiones
 * de diseño revisadas por el Dr. Juan (4 de diciembre de 2026) y requieren validación clínica.
 * Cambiar cualquier valor exige subir la versión.
 */
export interface Protocolo {
  id: string;
  version: string;
  fecha: string;
  umbrales: {
    /** TFSOM-DIM, factor T: espesor > 2 mm (Shields 2019). */
    tfsomEspesorMm: number;
    /** TFSOM-DIM, factor DIM: diámetro > 5 mm (Shields 2019). */
    tfsomDiametroMm: number;
    /** MOLES, tamaño: espesor < 1 mm = 0, 1 a 2 mm = 1, > 2 mm = 2 (guía Oxford). */
    molesEspesorMm: [number, number];
    /** MOLES, tamaño: < 3 DD = 0, 3 a 4 DD = 1, > 4 DD = 2 (guía Oxford). */
    molesDiametroDD: [number, number];
  };
  reglas: {
    /** Alto riesgo si el puntaje MOLES mínimo es >= este valor ("probable melanoma", guía Oxford). */
    altoMolesMinimo: number;
    /** Alto riesgo si hay >= este número de factores TFSOM-DIM presentes. */
    altoTfsomFactores: number;
  };
  conductas: Record<NivelRiesgo, string>;
  plazos: {
    alto: string | null;
    intermedio: string | null;
    bajoPrimeraVez: string | null;
    bajoDocumentada: string | null;
    insuficiente: string | null;
  };
  advertencia: string;
  referencias: Record<string, { cita: string; url: string }>;
}

export const PROTOCOLO_V0_1: Protocolo = {
  id: "nevia-lesiones-pigmentadas-coroideas",
  version: "0.1.0",
  fecha: "2026-12-04",
  umbrales: {
    tfsomEspesorMm: 2,
    tfsomDiametroMm: 5,
    molesEspesorMm: [1, 2],
    molesDiametroDD: [3, 4],
  },
  reglas: {
    altoMolesMinimo: 3,
    altoTfsomFactores: 3,
  },
  conductas: {
    alto: "Derivación prioritaria a especialista en retina y oncología ocular para evaluación presencial.",
    intermedio:
      "Requiere evaluación especializada o estudios complementarios, con control estrecho.",
    bajo: "Características compatibles con nevus. Seguimiento según protocolo con retinografía basal.",
    insuficiente:
      "No es posible clasificar adecuadamente la lesión. Solicitar los estudios faltantes o evaluación presencial.",
  },
  plazos: {
    alto: "Derivación inmediata; idealmente, consulta con el especialista dentro de la misma semana.",
    intermedio: "Control cada 3 meses; tras 1 año de estabilidad, cada 6 meses.",
    bajoPrimeraVez: "Control cada 3 meses; tras 1 año de estabilidad, cada 6 meses.",
    bajoDocumentada: null,
    insuficiente: null,
  },
  advertencia:
    "Evaluación de riesgo orientativa basada en criterios clínicos publicados. No es un diagnóstico " +
    "y no reemplaza el juicio clínico ni la evaluación por un especialista. Plazos sujetos a validación del protocolo clínico.",
  referencias: {
    shields2019: {
      cita: "Shields CL, Dalvin LA, Ancona-Lezama D, et al. Retina. 2019;39(10):1840-1851.",
      url: "https://doi.org/10.1097/IAE.0000000000002440",
    },
    alharby2021: {
      cita: "AlHarby L, Sagoo MS, O'Day R, et al. Ocul Oncol Pathol. 2021;7:294-302.",
      url: "https://doi.org/10.1159/000511363",
    },
    oxford: {
      cita: "Damato B. Oxford Eye Hospital guidelines for management of patients with melanocytic choroidal tumours.",
      url: "https://www.ouh.nhs.uk/media/0wehudgg/melanocytic-choroidal-tumours.pdf",
    },
    shields2009: {
      cita: "Shields CL, et al. Arch Ophthalmol. 2009;127(8):981-987.",
      url: "https://pubmed.ncbi.nlm.nih.gov/19667334/",
    },
  },
};
