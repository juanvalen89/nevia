import "server-only";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";

/**
 * Almacenamiento de imágenes. En desarrollo, carpeta local fuera de /public.
 * En producción se reemplaza por almacenamiento de objetos privado y cifrado (misma interfaz).
 */
const BASE = path.resolve(process.env.STORAGE_DIR ?? "./.almacenamiento");

export const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp", "image/tiff", "application/pdf"];
export const TAMANO_MAXIMO = 20 * 1024 * 1024;

// Umbrales técnicos de calidad (no clínicos). Ajustables tras el piloto.
const LADO_MINIMO_PX = 640;
const BRILLO_MIN = 20;
const BRILLO_MAX = 235;
const NITIDEZ_MIN = 15;

export interface Calidad {
  aceptable: boolean;
  avisos: string[];
  ladoMenorPx?: number;
  brilloMedio?: number;
  nitidez?: number;
}

async function evaluarCalidad(img: sharp.Sharp): Promise<Calidad> {
  const avisos: string[] = [];
  const meta = await img.metadata();
  const ladoMenor = Math.min(meta.width ?? 0, meta.height ?? 0);
  if (ladoMenor < LADO_MINIMO_PX) avisos.push(`Resolución baja (${ladoMenor} px en el lado menor)`);

  const gris = img.clone().greyscale().resize({ width: 512, withoutEnlargement: true });
  const stats = await gris.clone().stats();
  const brillo = stats.channels[0]?.mean ?? 0;
  if (brillo < BRILLO_MIN) avisos.push("Imagen muy oscura");
  if (brillo > BRILLO_MAX) avisos.push("Imagen sobreexpuesta");

  // Nitidez: desvío estándar de la respuesta a un filtro laplaciano.
  const lap = await gris
    .clone()
    .convolve({ width: 3, height: 3, kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0], offset: 128 })
    .stats();
  const nitidez = lap.channels[0]?.stdev ?? 0;
  if (nitidez < NITIDEZ_MIN) avisos.push("Imagen posiblemente desenfocada");

  return {
    aceptable: avisos.length === 0,
    avisos,
    ladoMenorPx: ladoMenor,
    brilloMedio: Math.round(brillo),
    nitidez: Math.round(nitidez * 10) / 10,
  };
}

export interface ArchivoGuardado {
  clave: string;
  mime: string;
  bytes: number;
  ancho?: number;
  alto?: number;
  calidad: Calidad;
}

/** Guarda el archivo eliminando metadatos (EXIF, GPS, datos del equipo) en las imágenes. */
export async function guardarArchivo(buffer: Buffer, mime: string): Promise<ArchivoGuardado> {
  if (!TIPOS_PERMITIDOS.includes(mime)) throw new Error("Tipo de archivo no permitido");
  if (buffer.byteLength > TAMANO_MAXIMO) throw new Error("El archivo supera los 20 MB");
  await mkdir(BASE, { recursive: true });

  if (mime === "application/pdf") {
    const clave = `${randomUUID()}.pdf`;
    await writeFile(path.join(BASE, clave), buffer);
    return {
      clave,
      mime,
      bytes: buffer.byteLength,
      calidad: { aceptable: true, avisos: ["PDF: revisar que no tenga datos identificatorios del paciente"] },
    };
  }

  // Re-codificar sin metadatos; rotate() aplica la orientación EXIF antes de descartarla.
  const limpia = sharp(buffer, { failOn: "error" }).rotate();
  const calidad = await evaluarCalidad(limpia);
  const salida = await limpia.clone().jpeg({ quality: 92 }).toBuffer({ resolveWithObject: true });
  const clave = `${randomUUID()}.jpg`;
  await writeFile(path.join(BASE, clave), salida.data);
  return {
    clave,
    mime: "image/jpeg",
    bytes: salida.data.byteLength,
    ancho: salida.info.width,
    alto: salida.info.height,
    calidad,
  };
}

function rutaSegura(clave: string) {
  if (!/^[0-9a-f-]{36}\.(jpg|pdf)$/.test(clave)) throw new Error("Clave inválida");
  return path.join(BASE, clave);
}

export const leerArchivo = (clave: string) => readFile(rutaSegura(clave));
export const borrarArchivo = (clave: string) => unlink(rutaSegura(clave)).catch(() => undefined);
