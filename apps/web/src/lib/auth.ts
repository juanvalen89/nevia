import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { authenticator } from "otplib";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Usuario } from "@prisma/client";
import { db } from "./db";

const COOKIE = "nevia_sesion";
const DURACION_MS = 8 * 60 * 60 * 1000; // 8 horas

authenticator.options = { window: 1 };

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export const hashPassword = (p: string) => bcrypt.hash(p, 12);
export const verificarPassword = (p: string, h: string) => bcrypt.compare(p, h);

export function nuevoSecretoTotp() {
  return authenticator.generateSecret();
}
export function uriTotp(email: string, secreto: string) {
  return authenticator.keyuri(email, "Nevia", secreto);
}
export function verificarTotp(codigo: string, secreto: string) {
  return authenticator.check(codigo.replace(/\s/g, ""), secreto);
}

export async function crearSesion(usuarioId: string, segundoFactor: boolean) {
  const token = randomBytes(32).toString("base64url");
  await db.sesion.create({
    data: { id: hash(token), usuarioId, segundoFactor, expira: new Date(Date.now() + DURACION_MS) },
  });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_MS / 1000,
  });
}

export async function marcarSegundoFactor() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (token) await db.sesion.update({ where: { id: hash(token) }, data: { segundoFactor: true } });
}

export async function cerrarSesion() {
  const c = await cookies();
  const token = c.get(COOKIE)?.value;
  if (token) await db.sesion.deleteMany({ where: { id: hash(token) } });
  c.delete(COOKIE);
}

/** Sesión actual, aunque falte el segundo factor. */
export async function sesionActual() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const s = await db.sesion.findUnique({ where: { id: hash(token) }, include: { usuario: true } });
  if (!s || s.expira < new Date() || !s.usuario.activo) return null;
  return s;
}

/** Exige usuario activo, con segundo factor y términos aceptados. Redirige si falta algo. */
export async function requerirUsuario(opciones?: { admin?: boolean }): Promise<Usuario> {
  const s = await sesionActual();
  if (!s) redirect("/login");
  if (!s.usuario.totpActivo) redirect("/seguridad/configurar");
  if (!s.segundoFactor) redirect("/login/codigo");
  if (!s.usuario.aceptoTerminos) redirect("/terminos");
  if (opciones?.admin && s.usuario.rol !== "ADMIN") redirect("/");
  return s.usuario;
}
