import { describe, expect, it } from "vitest";
import { evaluar, type DatosClinicos } from "../src/index.js";

/** Nevus plano, pequeño, todo evaluado y negativo. */
const nevusComun: DatosClinicos = {
  edad: 45,
  lesionDocumentadaPreviamente: false,
  retinografiaCalidadAceptable: true,
  espesorMm: 0.8,
  espesorFuente: "ecografia",
  diametroBasalMayorMm: 3,
  diametroBasalMayorDD: 2,
  liquidoSubretiniano: "ausente",
  pigmentoNaranja: "ausente",
  perdidaAgudezaVisual: "ausente",
  huecoAcustico: "ausente",
  formaHongo: "ausente",
  crecimiento: "sin_controles_previos",
  drusas: "presente",
  halo: "presente",
};

const con = (cambios: Partial<DatosClinicos>): DatosClinicos => ({ ...nevusComun, ...cambios });

describe("motor clínico v0.1", () => {
  it("clasifica como bajo riesgo un nevus plano con todo negativo", () => {
    const r = evaluar(nevusComun);
    expect(r.nivel).toBe("bajo");
    expect(r.moles.cadena).toBe("0-0-0-0-0");
    expect(r.moles.categoria).toBe("nevus_comun");
    expect(r.tfsom.presentes).toBe(0);
    expect(r.peorEscenario).toBe("bajo");
    expect(r.plazo).toBe("Control cada 3 meses; tras 1 año de estabilidad, cada 6 meses.");
    expect(r.hallazgosTranquilizadores.map((h) => h.texto)).toContain("Halo presente");
  });

  it("en bajo riesgo con lesión ya documentada el plazo queda a definir", () => {
    expect(evaluar(con({ lesionDocumentadaPreviamente: true })).plazo).toBeNull();
  });

  it("si no se sabe si la lesión se vio antes, usa el plazo de primera vez", () => {
    const r = evaluar(con({ lesionDocumentadaPreviamente: null }));
    expect(r.plazo).toContain("cada 3 meses");
  });

  it("un factor TFSOM-DIM lleva a riesgo intermedio", () => {
    const r = evaluar(con({ diametroBasalMayorMm: 5.5 }));
    expect(r.nivel).toBe("intermedio");
    expect(r.tfsom.presentes).toBe(1);
    expect(r.motivos.join(" ")).toContain("1 factor TFSOM-DIM presente");
  });

  it("espesor exactamente 2 mm no cumple T (> 2 mm) pero suma 1 en MOLES", () => {
    const r = evaluar(con({ espesorMm: 2 }));
    expect(r.tfsom.factores.find((f) => f.codigo === "T")?.estado).toBe("ausente");
    expect(r.moles.criterios.find((c) => c.codigo === "L")?.puntaje).toBe(1);
    expect(r.nivel).toBe("intermedio");
  });

  it("el ejemplo del brief (espesor, líquido, pigmento naranja, diámetro) es alto riesgo", () => {
    const r = evaluar(
      con({
        espesorMm: 2.6,
        diametroBasalMayorMm: 6.2,
        diametroBasalMayorDD: 4.2,
        liquidoSubretiniano: "solo_oct",
        pigmentoNaranja: "confluente",
      }),
    );
    expect(r.nivel).toBe("alto");
    expect(r.tfsom.presentes).toBe(4);
    expect(r.plazo).toBe("Derivación inmediata; idealmente, consulta con el especialista dentro de la misma semana.");
    expect(r.moles.cadena).toBe("0-2-2-0-1");
    expect(r.moles.totalMinimo).toBe(5);
    expect(r.moles.categoria).toBe("probable_melanoma");
    expect(r.conducta).toMatch(/Derivación prioritaria/);
  });

  it("MOLES 3 sin factores TFSOM-DIM alcanza para alto riesgo", () => {
    // Pigmento en polvillo (O=1 y T-DIM O presente) se evita: usamos hongo incipiente + DD grande.
    const r = evaluar(con({ formaHongo: "incipiente", diametroBasalMayorDD: 4.5, diametroBasalMayorMm: 5 }));
    expect(r.tfsom.presentes).toBe(0);
    expect(r.moles.totalMinimo).toBe(3);
    expect(r.nivel).toBe("alto");
  });

  it("crecimiento confirmado es alto riesgo aunque todo lo demás sea negativo", () => {
    const r = evaluar(con({ crecimiento: "confirmado" }));
    expect(r.nivel).toBe("alto");
    expect(r.motivos).toContain("Crecimiento confirmado por imágenes seriadas");
  });

  it("forma en hongo presente es alto riesgo", () => {
    expect(evaluar(con({ formaHongo: "presente" })).nivel).toBe("alto");
  });

  it("un dato faltante nunca baja el riesgo: sin ecografía no puede ser bajo", () => {
    const r = evaluar(con({ espesorMm: null, espesorFuente: null, huecoAcustico: "no_evaluado" }));
    expect(r.nivel).toBe("insuficiente");
    expect(r.datosMinimosFaltantes).toContain("Espesor (ecografía, u OCT si la lesión es plana)");
    expect(r.peorEscenario).toBe("intermedio");
  });

  it("espesor por OCT vale como dato mínimo solo si el médico declara la lesión plana", () => {
    expect(evaluar(con({ espesorFuente: "oct", lesionPlanaPorOct: false })).nivel).toBe("insuficiente");
    expect(evaluar(con({ espesorFuente: "oct", lesionPlanaPorOct: true })).nivel).toBe("bajo");
  });

  it("hallazgos de alto riesgo mandan aunque falten datos", () => {
    const r = evaluar(
      con({
        espesorMm: null,
        espesorFuente: null,
        huecoAcustico: "no_evaluado",
        liquidoSubretiniano: "visible_fondo",
        pigmentoNaranja: "confluente",
        diametroBasalMayorMm: 6,
        diametroBasalMayorDD: 4,
      }),
    );
    expect(r.nivel).toBe("alto");
    expect(r.datosMinimosFaltantes.length).toBeGreaterThan(0);
  });

  it("intermedio con datos mínimos faltantes pasa a información insuficiente", () => {
    const r = evaluar(con({ diametroBasalMayorMm: 5.5, pigmentoNaranja: "no_evaluado" }));
    expect(r.nivel).toBe("insuficiente");
  });

  it("retinografía de mala calidad impide clasificar como bajo", () => {
    expect(evaluar(con({ retinografiaCalidadAceptable: false })).nivel).toBe("insuficiente");
  });

  it("tamaño MOLES parcial: espesor > 2 mm puntúa 2 aunque falte el diámetro en DD", () => {
    const r = evaluar(con({ espesorMm: 2.4, diametroBasalMayorDD: null }));
    const L = r.moles.criterios.find((c) => c.codigo === "L");
    expect(L?.puntaje).toBe(2);
  });

  it("tamaño MOLES parcial: sin DD y espesor bajo queda como rango", () => {
    const r = evaluar(con({ diametroBasalMayorDD: null }));
    const L = r.moles.criterios.find((c) => c.codigo === "L");
    expect(L?.puntaje).toBeNull();
    expect(L?.minimo).toBe(0);
    expect(L?.maximo).toBe(2);
    expect(r.moles.cadena).toBe("0-0-?-0-0");
  });

  it("guarda la versión del protocolo y la advertencia de no diagnóstico", () => {
    const r = evaluar(nevusComun);
    expect(r.protocolo.version).toBe("0.1.0");
    expect(r.advertencia).toMatch(/No es un diagnóstico/);
  });

  it("nunca usa la palabra diagnóstico como afirmación en conductas", () => {
    const r = evaluar(con({ crecimiento: "confirmado" }));
    expect(r.conducta.toLowerCase()).not.toContain("diagnóstico");
  });
});
