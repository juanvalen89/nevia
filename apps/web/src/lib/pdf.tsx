import "server-only";
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { DatosClinicos, ResultadoEvaluacion } from "@nevia/motor";
import { PROTOCOLO_V0_1 } from "@nevia/motor";
import { CATEGORIA_MOLES, CENTRO_REFERENCIA, NIVEL_COLOR, NIVEL_TEXTO, TEXTO_PACIENTE } from "./presentacion";

// Las fuentes estándar de PDF no tienen algunos símbolos: se reemplazan.
const t = (s: string) => s.replace(/≥/g, ">=").replace(/≤/g, "<=");

Font.registerHyphenationCallback((palabra) => [palabra]);

const PETROLEO = "#0f4852";
const s = StyleSheet.create({
  pagina: { padding: 40, paddingBottom: 60, fontSize: 9.5, fontFamily: "Helvetica", color: "#1e293b", lineHeight: 1.4 },
  cabecera: { flexDirection: "row", justifyContent: "space-between", borderBottom: `1.5pt solid ${PETROLEO}`, paddingBottom: 8, marginBottom: 14 },
  marca: { fontSize: 16, fontFamily: "Helvetica-Bold", color: PETROLEO },
  gris: { color: "#64748b" },
  h2: { fontSize: 11, fontFamily: "Helvetica-Bold", color: PETROLEO, marginTop: 12, marginBottom: 5 },
  fila: { flexDirection: "row", gap: 16 },
  col: { flex: 1 },
  item: { flexDirection: "row", marginBottom: 2 },
  vineta: { width: 10 },
  caja: { padding: 12, borderRadius: 6, marginBottom: 4 },
  nivel: { fontSize: 20, fontFamily: "Helvetica-Bold" },
  tabla: { borderTop: "0.5pt solid #e2e8f0" },
  celda: { flexDirection: "row", borderBottom: "0.5pt solid #e2e8f0", paddingVertical: 3 },
  imagenes: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  imagen: { width: 160, height: 120, objectFit: "contain", backgroundColor: "#000" },
  pie: { position: "absolute", bottom: 24, left: 40, right: 40, fontSize: 7.5, color: "#94a3b8", textAlign: "center" },
});

export interface DatosInforme {
  historiaClinica: string;
  ojo: "OD" | "OI";
  edad: number | null;
  fechaExamen: Date;
  medico: { nombre: string; matricula: string };
  agudezaVisual: string | null;
  datos: DatosClinicos;
  resultado: ResultadoEvaluacion;
  conductaMedico: string | null;
  imagenes: { tipo: string; datos: Buffer }[];
}

const fecha = (d: Date) => d.toLocaleDateString("es-AR", { timeZone: "UTC" });
const ojo = (o: "OD" | "OI") => (o === "OD" ? "Ojo derecho" : "Ojo izquierdo");
const v = (n: number | null | undefined, u: string) => (n == null ? "No evaluado" : `${n.toLocaleString("es-AR")} ${u}`);

function Lista({ items }: { items: string[] }) {
  if (!items.length) return <Text style={s.gris}>Ninguno</Text>;
  return <View>{items.map((i, k) => <View key={k} style={s.item}><Text style={s.vineta}>•</Text><Text style={{ flex: 1 }}>{t(i)}</Text></View>)}</View>;
}

function Informe({ d }: { d: DatosInforme }) {
  const r = d.resultado;
  const c = NIVEL_COLOR[r.nivel];
  return (
    <Document title={`Nevia - Informe HC ${d.historiaClinica}`} author="Nevia">
      <Page size="A4" style={s.pagina}>
        <View style={s.cabecera}>
          <View><Text style={s.marca}>Nevia</Text><Text style={s.gris}>Evaluación de riesgo de lesión pigmentada coroidea</Text></View>
          <View style={{ alignItems: "flex-end" }}>
            <Text>HC {d.historiaClinica} · {ojo(d.ojo)}</Text>
            <Text style={s.gris}>Examen {fecha(d.fechaExamen)}{d.edad != null ? ` · ${d.edad} años` : ""}</Text>
          </View>
        </View>

        <View style={[s.caja, { backgroundColor: c.hexFondo }]}>
          <Text style={s.gris}>Evaluación de riesgo</Text>
          <Text style={[s.nivel, { color: c.hex }]}>{NIVEL_TEXTO[r.nivel]}</Text>
          {r.motivos.map((m) => <Text key={m}>{t(m)}</Text>)}
          <Text style={{ marginTop: 6, fontFamily: "Helvetica-Bold" }}>Conducta sugerida: <Text style={{ fontFamily: "Helvetica" }}>{r.conducta}</Text></Text>
          <Text>Plazo orientativo: {r.plazo ?? "a definir por el médico tratante."}</Text>
          {d.conductaMedico && <Text style={{ marginTop: 4 }}>Conducta indicada por el médico: {d.conductaMedico}</Text>}
          {r.peorEscenario !== r.nivel && <Text style={[s.gris, { marginTop: 4 }]}>Si los datos no evaluados resultaran positivos, el nivel sería {NIVEL_TEXTO[r.peorEscenario]}.</Text>}
        </View>

        <Text style={s.h2}>Mediciones</Text>
        <View style={s.tabla}>
          {[
            ["Diámetro basal mayor", `${v(d.datos.diametroBasalMayorMm, "mm")} · ${v(d.datos.diametroBasalMayorDD, "DD")}`],
            ["Diámetro basal menor", v(d.datos.diametroBasalMenorMm, "mm")],
            ["Espesor", `${v(d.datos.espesorMm, "mm")}${d.datos.espesorMm != null ? ` (${d.datos.espesorFuente === "oct" ? "OCT" : "ecografía"})` : ""}`],
            ["Agudeza visual", d.agudezaVisual ?? "No registrada"],
          ].map(([a, b]) => <View key={a} style={s.celda}><Text style={{ width: 150, color: "#64748b" }}>{a}</Text><Text>{b}</Text></View>)}
        </View>

        <View style={s.fila}>
          <View style={s.col}><Text style={s.h2}>Hallazgos de riesgo</Text><Lista items={r.hallazgosPositivos.map((h) => h.texto)} /></View>
          <View style={s.col}><Text style={s.h2}>Hallazgos negativos</Text><Lista items={r.hallazgosNegativos.map((h) => h.texto)} /></View>
        </View>
        <View style={s.fila}>
          <View style={s.col}><Text style={s.h2}>Datos no evaluados</Text><Lista items={r.datosNoEvaluados} /></View>
          <View style={s.col}><Text style={s.h2}>Contexto</Text><Lista items={[...r.hallazgosSugestivos, ...r.hallazgosTranquilizadores].map((h) => h.texto)} /></View>
        </View>

        <Text style={s.h2}>Criterios</Text>
        <Text>TFSOM-DIM: {r.tfsom.presentes} de 6 factores presentes ({r.tfsom.factores.map((f) => `${f.codigo} ${f.estado === "presente" ? "+" : f.estado === "ausente" ? "-" : "?"}`).join(", ")}).</Text>
        <Text>MOLES: {r.moles.cadena} = {r.moles.totalMinimo}{r.moles.totalMaximo !== r.moles.totalMinimo ? ` (hasta ${r.moles.totalMaximo})` : ""}, {CATEGORIA_MOLES[r.moles.categoria]}.</Text>

        {d.imagenes.length > 0 && (<>
          <Text style={s.h2}>Imágenes</Text>
          <View style={s.imagenes}>{d.imagenes.slice(0, 6).map((i, k) => (
            // eslint-disable-next-line jsx-a11y/alt-text
            <View key={k}><Image src={i.datos} style={s.imagen} /><Text style={s.gris}>{i.tipo}</Text></View>
          ))}</View>
        </>)}

        <Text style={s.h2}>Centro de referencia sugerido</Text>
        <Text>{CENTRO_REFERENCIA.nombre} · {CENTRO_REFERENCIA.contacto}</Text>

        <Text style={s.h2}>Bibliografía y protocolo</Text>
        {Object.values(PROTOCOLO_V0_1.referencias).map((ref) => <Text key={ref.url} style={s.gris}>{ref.cita} {ref.url}</Text>)}
        <Text style={[s.gris, { marginTop: 4 }]}>Protocolo {r.protocolo.id} v{r.protocolo.version}. Médico: {d.medico.nombre}, matrícula {d.medico.matricula}.</Text>

        <Text style={s.pie} fixed>{r.advertencia} Generado por Nevia, desarrollada por Consultores Oftalmológicos.</Text>
      </Page>
    </Document>
  );
}

function HojaPaciente({ d }: { d: DatosInforme }) {
  const r = d.resultado;
  const c = NIVEL_COLOR[r.nivel];
  const txt = TEXTO_PACIENTE[r.nivel];
  return (
    <Document title="Nevia - Indicaciones para el paciente" author="Nevia">
      <Page size="A4" style={[s.pagina, { fontSize: 11.5, lineHeight: 1.5 }]}>
        <View style={s.cabecera}>
          <Text style={s.marca}>Indicaciones para el paciente</Text>
          <Text style={s.gris}>HC {d.historiaClinica} · {fecha(d.fechaExamen)}</Text>
        </View>
        <Text style={s.h2}>¿Qué se encontró?</Text>
        <Text>{txt.que}</Text>
        <Text style={s.gris}>{ojo(d.ojo)}.</Text>
        <Text style={s.h2}>¿Qué tiene que hacer?</Text>
        <View style={[s.caja, { backgroundColor: c.hexFondo }]}>
          <Text style={{ fontFamily: "Helvetica-Bold" }}>{txt.hacer}</Text>
          {r.plazo && <Text>Controles: {r.plazo}</Text>}
          {r.datosMinimosFaltantes.length > 0 && r.nivel === "insuficiente" && <Text>Estudios que faltan: {r.datosMinimosFaltantes.join("; ")}.</Text>}
        </View>
        <Text style={s.h2}>¿Dónde consultar?</Text>
        <Text style={{ fontFamily: "Helvetica-Bold" }}>{CENTRO_REFERENCIA.nombre}</Text>
        <Text>{CENTRO_REFERENCIA.contacto}</Text>
        <Text style={s.gris}>{CENTRO_REFERENCIA.detalle}</Text>
        <Text style={s.h2}>Consulte antes si nota</Text>
        <Lista items={["Disminución de la visión en ese ojo", "Destellos de luz o manchas que se mueven", "Una sombra o pérdida de una parte del campo visual"]} />
        <Text style={[s.gris, { marginTop: 18, fontSize: 9 }]}>Esta hoja resume una evaluación de riesgo orientativa y no es un diagnóstico. Su médico: {d.medico.nombre}, matrícula {d.medico.matricula}.</Text>
      </Page>
    </Document>
  );
}

export const pdfInforme = (d: DatosInforme) => renderToBuffer(<Informe d={d} />);
export const pdfHojaPaciente = (d: DatosInforme) => renderToBuffer(<HojaPaciente d={d} />);
