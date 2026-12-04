"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditar } from "@/lib/auditoria";
import {
  cerrarSesion,
  crearSesion,
  hashPassword,
  marcarSegundoFactor,
  nuevoSecretoTotp,
  sesionActual,
  verificarPassword,
  verificarTotp,
} from "@/lib/auth";

export type EstadoForm = { error?: string; ok?: string } | undefined;

const registroSchema = z.object({
  nombre: z.string().trim().min(3, "Ingresá tu nombre completo"),
  email: z.string().trim().toLowerCase().email("Email inválido"),
  matricula: z.string().trim().min(3, "Ingresá tu matrícula"),
  password: z.string().min(12, "La contraseña debe tener al menos 12 caracteres"),
});

export async function registrar(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const r = registroSchema.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0]?.message };
  const existe = await db.usuario.findUnique({ where: { email: r.data.email } });
  if (existe) return { error: "Ya existe una cuenta con ese email" };
  const u = await db.usuario.create({
    data: {
      nombre: r.data.nombre,
      email: r.data.email,
      matricula: r.data.matricula,
      passwordHash: await hashPassword(r.data.password),
    },
  });
  await auditar(u.id, "registro", "usuario", u.id);
  return { ok: "Cuenta creada. Un administrador va a verificar tu matrícula y activar el acceso." };
}

export async function iniciarSesion(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const u = await db.usuario.findUnique({ where: { email } });
  const valido = u ? await verificarPassword(password, u.passwordHash) : false;
  if (!u || !valido) {
    await auditar(u?.id ?? null, "login_fallido", "usuario", u?.id, { email });
    return { error: "Email o contraseña incorrectos" };
  }
  if (!u.activo) return { error: "Tu cuenta todavía no fue activada por un administrador" };
  await crearSesion(u.id, false);
  await auditar(u.id, "login", "usuario", u.id);
  redirect(u.totpActivo ? "/login/codigo" : "/seguridad/configurar");
}

export async function verificarCodigo(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const s = await sesionActual();
  if (!s) redirect("/login");
  const codigo = String(form.get("codigo") ?? "");
  if (!s.usuario.totpSecret || !verificarTotp(codigo, s.usuario.totpSecret)) {
    await auditar(s.usuarioId, "segundo_factor_fallido", "usuario", s.usuarioId);
    return { error: "Código incorrecto" };
  }
  await marcarSegundoFactor();
  redirect("/");
}

/** Genera el secreto TOTP la primera vez (antes de confirmarlo). */
export async function prepararTotp() {
  const s = await sesionActual();
  if (!s) redirect("/login");
  if (s.usuario.totpActivo) redirect("/");
  if (s.usuario.totpSecret) return s.usuario.totpSecret;
  const secreto = nuevoSecretoTotp();
  await db.usuario.update({ where: { id: s.usuarioId }, data: { totpSecret: secreto } });
  return secreto;
}

export async function confirmarTotp(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const s = await sesionActual();
  if (!s) redirect("/login");
  const codigo = String(form.get("codigo") ?? "");
  if (!s.usuario.totpSecret || !verificarTotp(codigo, s.usuario.totpSecret))
    return { error: "Código incorrecto. Revisá la hora del teléfono y probá de nuevo." };
  await db.usuario.update({ where: { id: s.usuarioId }, data: { totpActivo: true } });
  await marcarSegundoFactor();
  await auditar(s.usuarioId, "segundo_factor_activado", "usuario", s.usuarioId);
  redirect("/");
}

export async function aceptarTerminos() {
  const s = await sesionActual();
  if (!s || !s.segundoFactor) redirect("/login");
  await db.usuario.update({ where: { id: s.usuarioId }, data: { aceptoTerminos: new Date() } });
  await auditar(s.usuarioId, "terminos_aceptados", "usuario", s.usuarioId);
  redirect("/");
}

export async function salir() {
  const s = await sesionActual();
  if (s) await auditar(s.usuarioId, "logout", "usuario", s.usuarioId);
  await cerrarSesion();
  redirect("/login");
}
