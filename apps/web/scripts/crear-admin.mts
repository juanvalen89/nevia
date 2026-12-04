/**
 * Crea o reactiva el primer administrador.
 * Uso: ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_NOMBRE="..." ADMIN_MATRICULA=... npx tsx scripts/crear-admin.mts
 */
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NOMBRE = "Administrador", ADMIN_MATRICULA = "-" } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  console.error("Definí ADMIN_EMAIL y ADMIN_PASSWORD (mínimo 12 caracteres).");
  process.exit(1);
}
const email = ADMIN_EMAIL.toLowerCase();
const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
await db.usuario.upsert({
  where: { email },
  create: { email, nombre: ADMIN_NOMBRE, matricula: ADMIN_MATRICULA, passwordHash, rol: "ADMIN", activo: true },
  update: { rol: "ADMIN", activo: true },
});
console.log(`Administrador listo: ${email}. Al ingresar se le pedirá configurar el segundo factor.`);
await db.$disconnect();
