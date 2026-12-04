import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sesionActual } from "@/lib/auth";
import { leerArchivo } from "@/lib/almacenamiento";
import { auditar } from "@/lib/auditoria";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await sesionActual();
  if (!s || !s.segundoFactor) return new NextResponse("No autorizado", { status: 401 });
  const { id } = await params;
  const img = await db.imagen.findUnique({ where: { id }, include: { evaluacion: true } });
  if (!img || (img.evaluacion.medicoId !== s.usuarioId && s.usuario.rol !== "ADMIN"))
    return new NextResponse("No encontrado", { status: 404 });
  const datos = await leerArchivo(img.clave);
  await auditar(s.usuarioId, "imagen_vista", "imagen", img.id);
  return new NextResponse(new Uint8Array(datos), {
    headers: { "Content-Type": img.mime, "Cache-Control": "private, no-store" },
  });
}
