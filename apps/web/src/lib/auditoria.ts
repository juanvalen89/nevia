import { headers } from "next/headers";
import { db } from "./db";

/** Registra un evento en la tabla de auditoría (solo inserciones; nunca se edita ni borra). */
export async function auditar(
  usuarioId: string | null,
  accion: string,
  entidad?: string,
  entidadId?: string,
  detalle?: Record<string, unknown>,
) {
  let ip: string | null = null;
  try {
    const h = await headers();
    ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  } catch {
    // fuera de una solicitud (scripts)
  }
  await db.auditoria.create({
    data: { usuarioId, accion, entidad, entidadId, detalle: detalle as object | undefined, ip },
  });
}
