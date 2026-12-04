"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { evaluar, type NivelRiesgo } from "@nevia/motor";
import type { TipoImagen } from "@prisma/client";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { auditar } from "@/lib/auditoria";
import { borrarArchivo, guardarArchivo } from "@/lib/almacenamiento";
import { datosDesdeFormulario } from "@/lib/formulario";
import { evaluacionPropia } from "@/lib/evaluaciones";
import type { EstadoForm } from "./auth";

const NIVEL_DB: Record<NivelRiesgo, "ALTO" | "INTERMEDIO" | "BAJO" | "INSUFICIENTE"> = {
  alto: "ALTO",
  intermedio: "INTERMEDIO",
  bajo: "BAJO",
  insuficiente: "INSUFICIENTE",
};

const pacienteSchema = z.object({
  historiaClinica: z.string().trim().min(1, "Ingresá el número de historia clínica").max(40),
  edad: z.coerce.number().int().min(0).max(120).optional().or(z.literal("").transform(() => undefined)),
  sexo: z.enum(["F", "M", "X", ""]).optional(),
  ojo: z.enum(["OD", "OI"], { message: "Elegí el ojo afectado" }),
  fechaExamen: z.string().min(1, "Ingresá la fecha del examen"),
  agudezaVisual: z.string().trim().max(20).optional(),
  consentimiento: z.literal("si", { message: "Confirmá el consentimiento del paciente para el uso de sus imágenes y datos" }),
});

export async function crearEvaluacion(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const u = await requerirUsuario();
  const r = pacienteSchema.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0]?.message };
  const d = r.data;

  const paciente = await db.paciente.upsert({
    where: { medicoId_historiaClinica: { medicoId: u.id, historiaClinica: d.historiaClinica } },
    create: { historiaClinica: d.historiaClinica, edad: d.edad ?? null, sexo: d.sexo || null, medicoId: u.id },
    update: { edad: d.edad ?? undefined, sexo: d.sexo || undefined },
  });
  // Misma lesión si ya existe una en ese ojo (controles longitudinales). En v0.1, una lesión por ojo.
  const lesion =
    (await db.lesion.findFirst({ where: { pacienteId: paciente.id, ojo: d.ojo } })) ??
    (await db.lesion.create({ data: { pacienteId: paciente.id, ojo: d.ojo } }));

  const ev = await db.evaluacion.create({
    data: {
      lesionId: lesion.id,
      medicoId: u.id,
      fechaExamen: new Date(d.fechaExamen),
      consentimiento: true,
      agudezaVisual: d.agudezaVisual || null,
    },
  });
  await auditar(u.id, "evaluacion_creada", "evaluacion", ev.id);
  redirect(`/evaluaciones/${ev.id}/imagenes`);
}

const TIPOS: TipoImagen[] = ["RETINOGRAFIA", "ECOGRAFIA", "OCT", "AUTOFLUORESCENCIA", "OTRO"];

export async function subirImagenes(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const { u, ev } = await evaluacionPropia(String(form.get("evaluacionId")));
  const tipo = String(form.get("tipo")) as TipoImagen;
  if (!TIPOS.includes(tipo)) return { error: "Tipo de estudio inválido" };
  const archivos = form.getAll("archivos").filter((a): a is File => a instanceof File && a.size > 0);
  if (!archivos.length) return { error: "Elegí al menos un archivo" };

  const avisos: string[] = [];
  for (const a of archivos) {
    try {
      const g = await guardarArchivo(Buffer.from(await a.arrayBuffer()), a.type);
      const img = await db.imagen.create({
        data: { evaluacionId: ev.id, tipo, clave: g.clave, mime: g.mime, bytes: g.bytes, ancho: g.ancho, alto: g.alto, calidad: g.calidad as object },
      });
      await auditar(u.id, "imagen_subida", "imagen", img.id, { tipo });
      if (!g.calidad.aceptable) avisos.push(`${a.name}: ${g.calidad.avisos.join(", ")}`);
    } catch (e) {
      return { error: `${a.name}: ${e instanceof Error ? e.message : "no se pudo procesar"}` };
    }
  }
  revalidatePath(`/evaluaciones/${ev.id}/imagenes`);
  return avisos.length ? { error: `Revisá la calidad: ${avisos.join(" · ")}` } : { ok: "Archivos cargados" };
}

export async function eliminarImagen(form: FormData) {
  const { u, ev } = await evaluacionPropia(String(form.get("evaluacionId")));
  const img = await db.imagen.findFirst({ where: { id: String(form.get("imagenId")), evaluacionId: ev.id } });
  if (img) {
    await db.imagen.delete({ where: { id: img.id } });
    await borrarArchivo(img.clave);
    await auditar(u.id, "imagen_eliminada", "imagen", img.id);
  }
  revalidatePath(`/evaluaciones/${ev.id}/imagenes`);
}

export async function calcularEvaluacion(form: FormData) {
  const { u, ev } = await evaluacionPropia(String(form.get("evaluacionId")));
  const datos = datosDesdeFormulario(form, { edad: ev.lesion.paciente.edad });
  const resultado = evaluar(datos);
  await db.evaluacion.update({
    where: { id: ev.id },
    data: {
      datos: datos as object,
      resultado: resultado as object,
      nivel: NIVEL_DB[resultado.nivel],
      protocoloVersion: resultado.protocolo.version,
      estado: "COMPLETA",
      // La conducta debe confirmarla de nuevo el médico si recalcula.
      conductaConfirmada: null,
      conductaMedico: null,
      motivoDiferencia: null,
    },
  });
  await auditar(u.id, "evaluacion_calculada", "evaluacion", ev.id, {
    nivel: resultado.nivel,
    protocolo: resultado.protocolo.version,
  });
  redirect(`/evaluaciones/${ev.id}`);
}

export async function confirmarConducta(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const { u, ev } = await evaluacionPropia(String(form.get("evaluacionId")));
  const acuerdo = form.get("acuerdo") === "si";
  const conductaMedico = String(form.get("conductaMedico") ?? "").trim();
  const motivo = String(form.get("motivoDiferencia") ?? "").trim();
  if (!acuerdo && (!conductaMedico || !motivo))
    return { error: "Si no coincidís con la conducta sugerida, indicá tu conducta y el motivo" };
  const proximo = String(form.get("proximoControl") ?? "");
  await db.evaluacion.update({
    where: { id: ev.id },
    data: {
      conductaConfirmada: acuerdo,
      conductaMedico: acuerdo ? null : conductaMedico,
      motivoDiferencia: acuerdo ? null : motivo,
      proximoControl: proximo ? new Date(proximo) : null,
    },
  });
  await auditar(u.id, "conducta_confirmada", "evaluacion", ev.id, { acuerdo });
  revalidatePath(`/evaluaciones/${ev.id}`);
  return { ok: "Conducta registrada" };
}

export async function marcarDerivado(form: FormData) {
  const { u, ev } = await evaluacionPropia(String(form.get("evaluacionId")));
  const centro = String(form.get("centro") ?? "").trim() || "Consultores Oftalmológicos";
  await db.evaluacion.update({ where: { id: ev.id }, data: { derivadoEn: new Date(), centroDerivacion: centro } });
  await auditar(u.id, "derivacion_registrada", "evaluacion", ev.id, { centro });
  revalidatePath(`/evaluaciones/${ev.id}`);
}

/** Nuevo control de la misma lesión: copia paciente y ojo, sin copiar hallazgos. */
export async function nuevoControl(form: FormData) {
  const { u, ev } = await evaluacionPropia(String(form.get("evaluacionId")));
  const nueva = await db.evaluacion.create({
    data: { lesionId: ev.lesionId, medicoId: u.id, fechaExamen: new Date(), consentimiento: ev.consentimiento },
  });
  await auditar(u.id, "control_creado", "evaluacion", nueva.id, { anterior: ev.id });
  redirect(`/evaluaciones/${nueva.id}/imagenes`);
}
