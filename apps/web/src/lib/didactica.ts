/**
 * Fichas didácticas por hallazgo.
 * BORRADOR para revisión del especialista: el texto resume la bibliografía del protocolo
 * y se reemplazará o completará con ejemplos de imágenes propias con consentimiento.
 */
export interface Ficha {
  titulo: string;
  queEs: string;
  estudio: string;
  comoEvaluar: string;
  confusiones?: string;
  referencia: string;
}

export const FICHAS: Record<string, Ficha> = {
  espesor: {
    titulo: "Espesor",
    queEs: "Altura máxima de la lesión, desde la superficie interna de la esclera hasta el ápice.",
    estudio: "Ecografía modo B. La OCT solo sirve para lesiones planas o muy delgadas.",
    comoEvaluar:
      "Medí en el corte que muestre la mayor altura, sin incluir la esclera. Un espesor mayor a 2 mm es el factor T de TFSOM-DIM; en MOLES puntúa 0 si es menor a 1 mm, 1 entre 1 y 2 mm y 2 si supera los 2 mm.",
    confusiones: "Pliegues coroideos o retina desprendida sobre la lesión pueden sobrestimar la altura.",
    referencia: "Shields 2019; guía Oxford (MOLES)",
  },
  diametro: {
    titulo: "Diámetro basal mayor",
    queEs: "La mayor dimensión de la base de la lesión.",
    estudio: "Retinografía (idealmente de campo amplio) o ecografía.",
    comoEvaluar:
      "Registrá el diámetro en mm y también en diámetros de disco (DD), comparando con el disco óptico del mismo ojo: MOLES puntúa en DD (0 si menos de 3 DD, 1 entre 3 y 4 DD, 2 si más de 4 DD). Más de 5 mm es el factor DIM de TFSOM-DIM.",
    confusiones: "Los bordes difusos y la atrofia peripapilar dificultan la medición: medí sobre el borde pigmentado.",
    referencia: "Shields 2019; guía Oxford (MOLES)",
  },
  liquido: {
    titulo: "Líquido subretiniano",
    queEs: "Desprendimiento seroso de la retina sobre la lesión o en sus márgenes.",
    estudio: "OCT. El líquido mínimo solo se ve en OCT.",
    comoEvaluar:
      "Marcá «solo en OCT» si son trazas visibles únicamente en OCT, y «visible en el fondo de ojo» si se ve en la oftalmoscopía. Es el factor F de TFSOM-DIM y la S de MOLES.",
    confusiones: "No confundir con edema intrarretiniano o con cambios degenerativos crónicos de la retina externa.",
    referencia: "Shields 2019; guía Oxford (MOLES)",
  },
  pigmentoNaranja: {
    titulo: "Pigmento naranja (lipofuscina)",
    queEs: "Acúmulo de lipofuscina sobre la lesión, de color naranja.",
    estudio: "Autofluorescencia: se ve hiperautofluorescente. La retinografía color ayuda.",
    comoEvaluar:
      "Marcá «polvillo o dudoso» si es escaso o no estás seguro, y «confluente» si hay grumos fácilmente visibles. Es el factor O de TFSOM-DIM y la O de MOLES.",
    confusiones:
      "Se confunde con drusas, que son blanco-amarillentas y típicas de nevus crónicos. Ante la duda, usá autofluorescencia.",
    referencia: "Shields 2019; AlHarby 2021",
  },
  sintomas: {
    titulo: "Síntomas visuales",
    queEs: "Pérdida de agudeza visual atribuible a la lesión.",
    estudio: "Agudeza visual con la mejor corrección.",
    comoEvaluar: "Es el factor S de TFSOM-DIM si la agudeza cae a 20/50 (5/10) o peor por la lesión.",
    confusiones: "Descartá otras causas de baja visión (catarata, maculopatía no relacionada).",
    referencia: "Shields 2019",
  },
  huecoAcustico: {
    titulo: "Hueco acústico",
    queEs: "Baja reflectividad interna de la lesión en la ecografía.",
    estudio: "Ecografía modo A y B.",
    comoEvaluar: "Es el factor M de TFSOM-DIM (Melanoma acoustic hollowness).",
    confusiones: "Las lesiones muy delgadas no permiten valorar la reflectividad: en ese caso marcá «No evaluado».",
    referencia: "Shields 2019",
  },
  formaHongo: {
    titulo: "Forma en hongo",
    queEs: "Crecimiento a través de la membrana de Bruch con un cuello y un reborde.",
    estudio: "Ecografía modo B y oftalmoscopía.",
    comoEvaluar:
      "«Incipiente» si hay erosión inicial o dudas; «presente» si la forma en hongo con reborde es definida. Es la M de MOLES.",
    referencia: "Guía Oxford (MOLES)",
  },
  crecimiento: {
    titulo: "Crecimiento documentado",
    queEs: "Aumento del tamaño de la lesión entre controles comparables.",
    estudio: "Retinografías y ecografías seriadas con la misma técnica.",
    comoEvaluar:
      "«Confirmado» si las imágenes seriadas lo demuestran; «sospechado» si hay cambio dudoso. En Shields 2019 el crecimiento se definió como un aumento de al menos 0,5 mm de base o espesor.",
    confusiones: "Diferencias de campo, magnificación o técnica entre equipos simulan crecimiento.",
    referencia: "Shields 2019; guía Oxford (MOLES)",
  },
  disco: {
    titulo: "Cercanía al disco óptico",
    queEs: "Margen de la lesión a 3 mm o menos del disco.",
    estudio: "Retinografía.",
    comoEvaluar: "Fue factor de riesgo en Shields 2009; no se retuvo en el modelo multimodal de 2019. Se muestra como contexto.",
    referencia: "Shields 2009",
  },
  drusas: {
    titulo: "Drusas",
    queEs: "Depósitos blanco-amarillentos sobre la lesión.",
    estudio: "Retinografía y OCT.",
    comoEvaluar: "Sugieren cronicidad. Su ausencia figuraba entre los factores de TFSOM-UHHD.",
    confusiones: "No confundir con pigmento naranja.",
    referencia: "Shields 2009",
  },
  epr: {
    titulo: "Alteraciones del epitelio pigmentario",
    queEs: "Atrofia, hiperplasia o metaplasia fibrosa del EPR sobre la lesión.",
    estudio: "Retinografía, autofluorescencia y OCT.",
    comoEvaluar: "Suelen indicar una lesión de larga evolución. Se muestran como contexto.",
    referencia: "Shields 2019",
  },
  halo: {
    titulo: "Halo",
    queEs: "Anillo despigmentado alrededor de la lesión.",
    estudio: "Retinografía.",
    comoEvaluar: "La ausencia de halo fue factor de riesgo en Shields 2009.",
    referencia: "Shields 2009",
  },
};
