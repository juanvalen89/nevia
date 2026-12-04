import { PROTOCOLO_V0_1, type Protocolo } from "./protocolo.js";
import type {
  CategoriaMoles,
  CriterioMoles,
  DatosClinicos,
  EstadoFactor,
  FactorTfsom,
  Hallazgo,
  NivelRiesgo,
  ResultadoEvaluacion,
  TriEstado,
} from "./tipos.js";

type Puntaje = 0 | 1 | 2;

const fmt = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 2 });

function puntajePorBandas(valor: number, [b1, b2]: [number, number]): Puntaje {
  if (valor < b1) return 0;
  if (valor <= b2) return 1;
  return 2;
}

function criterio(
  codigo: CriterioMoles["codigo"],
  nombre: string,
  puntaje: Puntaje | null,
  detalle: string,
  minimoSiFalta: Puntaje = 0,
): CriterioMoles {
  return puntaje === null
    ? { codigo, nombre, puntaje: null, minimo: minimoSiFalta, maximo: 2, detalle }
    : { codigo, nombre, puntaje, minimo: puntaje, maximo: puntaje, detalle };
}

function factor(
  codigo: FactorTfsom["codigo"],
  nombre: string,
  estado: EstadoFactor,
  detalle: string,
): FactorTfsom {
  return { codigo, nombre, estado, detalle, referencia: "shields2019" };
}

function triAFactor(t: TriEstado): EstadoFactor {
  return t;
}

/** Factores TFSOM-DIM (Shields 2019). */
export function calcularTfsom(d: DatosClinicos, p: Protocolo): FactorTfsom[] {
  const u = p.umbrales;

  const T =
    d.espesorMm === null
      ? factor("T", "Espesor > 2 mm", "no_evaluado", "Espesor no evaluado")
      : factor(
          "T",
          "Espesor > 2 mm",
          d.espesorMm > u.tfsomEspesorMm ? "presente" : "ausente",
          `Espesor ${fmt(d.espesorMm)} mm${d.espesorFuente ? ` (${d.espesorFuente === "ecografia" ? "ecografía" : "OCT"})` : ""}`,
        );

  const F =
    d.liquidoSubretiniano === "no_evaluado"
      ? factor("F", "Líquido subretiniano", "no_evaluado", "Líquido subretiniano no evaluado")
      : factor(
          "F",
          "Líquido subretiniano",
          d.liquidoSubretiniano === "ausente" ? "ausente" : "presente",
          d.liquidoSubretiniano === "ausente"
            ? "Sin líquido subretiniano"
            : d.liquidoSubretiniano === "solo_oct"
              ? "Líquido subretiniano visible solo en OCT"
              : "Líquido subretiniano visible en el fondo de ojo",
        );

  const S = factor(
    "S",
    "Síntomas: pérdida de AV a 20/50 o peor",
    triAFactor(d.perdidaAgudezaVisual),
    d.perdidaAgudezaVisual === "no_evaluado"
      ? "Agudeza visual no evaluada"
      : d.perdidaAgudezaVisual === "presente"
        ? "Pérdida de agudeza visual a 20/50 o peor atribuible a la lesión"
        : "Sin pérdida de agudeza visual atribuible",
  );

  const O =
    d.pigmentoNaranja === "no_evaluado"
      ? factor("O", "Pigmento naranja", "no_evaluado", "Pigmento naranja no evaluado")
      : factor(
          "O",
          "Pigmento naranja",
          d.pigmentoNaranja === "ausente" ? "ausente" : "presente",
          d.pigmentoNaranja === "ausente"
            ? "Sin pigmento naranja"
            : d.pigmentoNaranja === "polvillo"
              ? "Pigmento naranja en polvillo o dudoso"
              : "Pigmento naranja confluente",
        );

  const M = factor(
    "M",
    "Hueco acústico en la ecografía",
    triAFactor(d.huecoAcustico),
    d.huecoAcustico === "no_evaluado"
      ? "Ecogenicidad no evaluada"
      : d.huecoAcustico === "presente"
        ? "Hueco acústico presente"
        : "Sin hueco acústico",
  );

  const DIM =
    d.diametroBasalMayorMm === null
      ? factor("DIM", "Diámetro > 5 mm", "no_evaluado", "Diámetro basal en mm no evaluado")
      : factor(
          "DIM",
          "Diámetro > 5 mm",
          d.diametroBasalMayorMm > u.tfsomDiametroMm ? "presente" : "ausente",
          `Diámetro basal mayor ${fmt(d.diametroBasalMayorMm)} mm`,
        );

  return [T, F, S, O, M, DIM];
}

/** Criterios MOLES (guía Oxford, AlHarby 2021). */
export function calcularMoles(d: DatosClinicos, p: Protocolo): CriterioMoles[] {
  const u = p.umbrales;

  const M = criterio(
    "M",
    "Forma en hongo",
    d.formaHongo === "no_evaluado"
      ? null
      : ({ ausente: 0, incipiente: 1, presente: 2 } as const)[d.formaHongo],
    d.formaHongo === "no_evaluado" ? "Forma no evaluada" : `Forma en hongo: ${d.formaHongo}`,
  );

  const O = criterio(
    "O",
    "Pigmento naranja",
    d.pigmentoNaranja === "no_evaluado"
      ? null
      : ({ ausente: 0, polvillo: 1, confluente: 2 } as const)[d.pigmentoNaranja],
    d.pigmentoNaranja === "no_evaluado"
      ? "Pigmento naranja no evaluado"
      : `Pigmento naranja: ${d.pigmentoNaranja}`,
  );

  // Tamaño: el mayor entre espesor y diámetro en DD.
  const pe = d.espesorMm === null ? null : puntajePorBandas(d.espesorMm, u.molesEspesorMm);
  const pd =
    d.diametroBasalMayorDD === null ? null : puntajePorBandas(d.diametroBasalMayorDD, u.molesDiametroDD);
  const conocidos = [pe, pd].filter((x): x is Puntaje => x !== null);
  const maxConocido = (conocidos.length ? Math.max(...conocidos) : 0) as Puntaje;
  const partesL: string[] = [];
  partesL.push(pe === null ? "espesor no evaluado" : `espesor ${fmt(d.espesorMm!)} mm (${pe})`);
  partesL.push(
    pd === null ? "diámetro en DD no evaluado" : `diámetro ${fmt(d.diametroBasalMayorDD!)} DD (${pd})`,
  );
  const L =
    conocidos.length === 2 || maxConocido === 2
      ? criterio("L", "Tamaño", maxConocido, `Tamaño: ${partesL.join(", ")}`)
      : criterio("L", "Tamaño", null, `Tamaño: ${partesL.join(", ")}`, maxConocido);

  const E = criterio(
    "E",
    "Crecimiento",
    d.crecimiento === "no_evaluado"
      ? null
      : ({ ninguno: 0, sin_controles_previos: 0, sospechado: 1, confirmado: 2 } as const)[d.crecimiento],
    {
      ninguno: "Sin crecimiento en controles previos",
      sin_controles_previos: "Sin imágenes previas para comparar",
      sospechado: "Crecimiento sospechado al comparar imágenes",
      confirmado: "Crecimiento confirmado por imágenes seriadas",
      no_evaluado: "Crecimiento no evaluado",
    }[d.crecimiento],
  );

  const S = criterio(
    "S",
    "Líquido subretiniano",
    d.liquidoSubretiniano === "no_evaluado"
      ? null
      : ({ ausente: 0, solo_oct: 1, visible_fondo: 2 } as const)[d.liquidoSubretiniano],
    d.liquidoSubretiniano === "no_evaluado"
      ? "Líquido subretiniano no evaluado"
      : `Líquido subretiniano: ${d.liquidoSubretiniano.replace("_", " ")}`,
  );

  return [M, O, L, E, S];
}

export function categoriaMoles(total: number): CategoriaMoles {
  if (total <= 0) return "nevus_comun";
  if (total === 1) return "nevus_bajo_riesgo";
  if (total === 2) return "nevus_alto_riesgo";
  return "probable_melanoma";
}

/** Datos mínimos sin los cuales el motor no clasifica como bajo ni intermedio. */
export function datosMinimosFaltantes(d: DatosClinicos): string[] {
  const faltan: string[] = [];
  if (!d.retinografiaCalidadAceptable) faltan.push("Retinografía de calidad aceptable con la lesión completa");
  if (d.diametroBasalMayorMm === null && d.diametroBasalMayorDD === null) faltan.push("Diámetro basal mayor");
  const espesorValido =
    d.espesorMm !== null &&
    (d.espesorFuente === "ecografia" || (d.espesorFuente === "oct" && d.lesionPlanaPorOct === true));
  if (!espesorValido) faltan.push("Espesor (ecografía, u OCT si la lesión es plana)");
  if (d.liquidoSubretiniano === "no_evaluado") faltan.push("Líquido subretiniano");
  if (d.pigmentoNaranja === "no_evaluado") faltan.push("Pigmento naranja");
  return faltan;
}

interface EntradaClasificacion {
  tfsomPresentes: number;
  molesTotal: number;
  crecimientoConfirmado: boolean;
  formaHongoPresente: boolean;
  minimosCompletos: boolean;
}

function clasificar(e: EntradaClasificacion, p: Protocolo): { nivel: NivelRiesgo; motivos: string[] } {
  const motivos: string[] = [];
  if (e.molesTotal >= p.reglas.altoMolesMinimo)
    motivos.push(`Puntaje MOLES ${e.molesTotal} (≥ ${p.reglas.altoMolesMinimo}: probable melanoma según la guía de Oxford)`);
  if (e.tfsomPresentes >= p.reglas.altoTfsomFactores)
    motivos.push(`${e.tfsomPresentes} factores TFSOM-DIM presentes (≥ ${p.reglas.altoTfsomFactores})`);
  if (e.crecimientoConfirmado) motivos.push("Crecimiento confirmado por imágenes seriadas");
  if (e.formaHongoPresente) motivos.push("Forma en hongo presente");
  if (motivos.length) return { nivel: "alto", motivos };

  if (!e.minimosCompletos)
    return { nivel: "insuficiente", motivos: ["Faltan datos mínimos para clasificar la lesión"] };

  if (e.molesTotal >= 1)
    motivos.push(`Puntaje MOLES ${e.molesTotal} (${e.molesTotal === 1 ? "nevus de bajo riesgo" : "nevus de alto riesgo"} según la guía de Oxford)`);
  if (e.tfsomPresentes >= 1)
    motivos.push(`${e.tfsomPresentes} ${e.tfsomPresentes === 1 ? "factor" : "factores"} TFSOM-DIM ${e.tfsomPresentes === 1 ? "presente" : "presentes"}`);
  if (motivos.length) return { nivel: "intermedio", motivos };

  return {
    nivel: "bajo",
    motivos: ["Puntaje MOLES 0 y ningún factor TFSOM-DIM presente, con los datos mínimos evaluados"],
  };
}

function hallazgosContexto(d: DatosClinicos) {
  const sugestivos: Hallazgo[] = [];
  const tranquilizadores: Hallazgo[] = [];
  if (d.margenA3mmDelDisco === "presente")
    sugestivos.push({ texto: "Margen a 3 mm o menos del disco óptico", referencia: "shields2009" });
  if (d.halo === "ausente") sugestivos.push({ texto: "Ausencia de halo", referencia: "shields2009" });
  if (d.drusas === "ausente") sugestivos.push({ texto: "Ausencia de drusas" });
  if (d.halo === "presente") tranquilizadores.push({ texto: "Halo presente" });
  if (d.drusas === "presente") tranquilizadores.push({ texto: "Drusas sobre la lesión" });
  if (d.alteracionesEPR === "presente")
    tranquilizadores.push({ texto: "Alteraciones del epitelio pigmentario (signo de cronicidad)" });
  if (d.edad != null && d.edad > 60) sugestivos.push({ texto: `Edad ${d.edad} años (> 60)` });
  return { sugestivos, tranquilizadores };
}

export function evaluar(d: DatosClinicos, p: Protocolo = PROTOCOLO_V0_1): ResultadoEvaluacion {
  const factores = calcularTfsom(d, p);
  const criterios = calcularMoles(d, p);

  const presentes = factores.filter((f) => f.estado === "presente").length;
  const noEvaluados = factores.filter((f) => f.estado === "no_evaluado").length;
  const totalMinimo = criterios.reduce((s, c) => s + c.minimo, 0);
  const totalMaximo = criterios.reduce((s, c) => s + c.maximo, 0);
  const cadena = criterios.map((c) => (c.puntaje === null ? "?" : String(c.puntaje))).join("-");

  const faltantes = datosMinimosFaltantes(d);

  const { nivel, motivos } = clasificar(
    {
      tfsomPresentes: presentes,
      molesTotal: totalMinimo,
      crecimientoConfirmado: d.crecimiento === "confirmado",
      formaHongoPresente: d.formaHongo === "presente",
      minimosCompletos: faltantes.length === 0,
    },
    p,
  );

  // Peor escenario: todo lo no evaluado se asume positivo.
  const peor = clasificar(
    {
      tfsomPresentes: presentes + noEvaluados,
      molesTotal: totalMaximo,
      crecimientoConfirmado: d.crecimiento === "confirmado" || d.crecimiento === "no_evaluado",
      formaHongoPresente: d.formaHongo === "presente" || d.formaHongo === "no_evaluado",
      minimosCompletos: true,
    },
    p,
  ).nivel;

  const positivos: Hallazgo[] = [
    ...factores
      .filter((f) => f.estado === "presente")
      .map((f) => ({ texto: `${f.detalle}: factor ${f.codigo} de TFSOM-DIM`, referencia: f.referencia })),
    ...criterios
      .filter((c) => c.puntaje !== null && c.puntaje > 0 && !["O", "S"].includes(c.codigo))
      .map((c) => ({ texto: `${c.detalle}: MOLES ${c.codigo} = ${c.puntaje}`, referencia: "oxford" })),
  ];
  const negativos: Hallazgo[] = factores
    .filter((f) => f.estado === "ausente")
    .map((f) => ({ texto: f.detalle, referencia: f.referencia }));

  const datosNoEvaluados = [
    ...factores.filter((f) => f.estado === "no_evaluado").map((f) => f.detalle),
    ...criterios
      .filter((c) => c.puntaje === null && ["M", "E"].includes(c.codigo))
      .map((c) => c.detalle),
  ];

  const { sugestivos, tranquilizadores } = hallazgosContexto(d);

  const plazo =
    nivel === "bajo"
      ? d.lesionDocumentadaPreviamente === true
        ? p.plazos.bajoDocumentada
        : p.plazos.bajoPrimeraVez
      : p.plazos[nivel];

  return {
    nivel,
    peorEscenario: peor,
    motivos,
    tfsom: { factores, presentes, noEvaluados },
    moles: {
      criterios,
      totalMinimo,
      totalMaximo,
      cadena,
      categoria: categoriaMoles(totalMinimo),
    },
    hallazgosPositivos: positivos,
    hallazgosNegativos: negativos,
    hallazgosSugestivos: sugestivos,
    hallazgosTranquilizadores: tranquilizadores,
    datosNoEvaluados,
    datosMinimosFaltantes: faltantes,
    conducta: p.conductas[nivel],
    plazo,
    protocolo: { id: p.id, version: p.version },
    advertencia: p.advertencia,
  };
}
