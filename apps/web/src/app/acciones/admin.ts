"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requerirUsuario } from "@/lib/auth";
import { auditar } from "@/lib/auditoria";

export async function cambiarUsuario(form: FormData) {
  const admin = await requerirUsuario({ admin: true });
  const id = String(form.get("usuarioId"));
  if (id === admin.id) return; // un admin no se desactiva ni se quita el rol a sí mismo
  const accion = String(form.get("accion"));
  const data =
    accion === "activar" ? { activo: true } :
    accion === "desactivar" ? { activo: false } :
    accion === "hacer_admin" ? { rol: "ADMIN" as const } :
    accion === "quitar_admin" ? { rol: "MEDICO" as const } : null;
  if (!data) return;
  await db.usuario.update({ where: { id }, data });
  if (accion === "desactivar") await db.sesion.deleteMany({ where: { usuarioId: id } });
  await auditar(admin.id, `usuario_${accion}`, "usuario", id);
  revalidatePath("/admin");
}
