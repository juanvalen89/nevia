import "server-only";
import { redirect } from "next/navigation";
import { db } from "./db";
import { requerirUsuario } from "./auth";

/** Busca una evaluación del médico actual (o cualquiera si es admin). */
export async function evaluacionPropia(id: string) {
  const u = await requerirUsuario();
  const ev = await db.evaluacion.findUnique({
    where: { id },
    include: { lesion: { include: { paciente: true } }, imagenes: { orderBy: { creadoEn: "asc" } }, medico: true },
  });
  if (!ev || (ev.medicoId !== u.id && u.rol !== "ADMIN")) redirect("/");
  return { u, ev };
}

