"""Línea de comandos: nevia-anon {clave,procesar,cerrar,seudonimo}."""

from __future__ import annotations

import argparse
import csv
import json
import re
import shutil
import sys
from collections import Counter
from pathlib import Path

from . import imagen, manifiesto, revision, seudonimo

COLUMNAS_SALIDA = [
    "id_imagen", "id_paciente", "ojo", "fecha_desplazada", "tipo",
    "equipo", "edad_rango", "ancho", "alto", "avisos",
]

LEEME_DATASET = """Dataset anonimizado de Nevia (uso en investigación; módulo experimental).

- Las imágenes son solo píxeles: sin EXIF, DICOM ni otros metadatos.
- id_paciente e id_imagen son seudónimos HMAC; sin la clave del consultorio no se
  puede volver a la historia clínica.
- fecha_desplazada: fecha corrida a un año ficticio (2126-2136) con un desplazamiento
  propio de cada paciente. Sirve para medir intervalos entre estudios del mismo
  paciente; no compara fechas entre pacientes distintos.
- edad_rango: década de edad; 90 o más agrupados.
- Cada imagen fue aprobada por una persona en la hoja de revisión.
- Este dataset todavía no tiene diagnósticos: las etiquetas se suman después,
  uniendo por id_paciente, ojo y fecha_desplazada.
"""


def _dentro_de_repo(ruta: Path) -> bool:
    ruta = ruta.resolve()
    return any((p / ".git").exists() for p in [ruta, *ruta.parents])


def _limpiar_equipo(s: str) -> str:
    return re.sub(r"[^A-Za-z0-9 _.\-]", "", s)[:40].strip()


def _rects(nombre: str, lista, clave: str) -> list[tuple[float, float, float, float]]:
    rects = [tuple(float(x) for x in r) for r in lista or []]
    tope = 10.0 if clave == "rectangulos_alto" else 1.0  # x en múltiplos del alto
    for r in rects:
        if (
            len(r) != 4
            or not (0 <= r[0] < r[2] <= tope)
            or not (0 <= r[1] < r[3] <= 1)
        ):
            raise ValueError(f"Plantilla {nombre}: rectángulo inválido {r} en {clave} (x0, y0, x1, y1)")
    return rects


def _plantilla(nombre: str, p: dict) -> imagen.Plantilla:
    return imagen.Plantilla(
        _rects(nombre, p.get("rectangulos"), "rectangulos"),
        p.get("mascara_circulo"),
        _rects(nombre, p.get("rectangulos_alto"), "rectangulos_alto"),
    )


def _cargar_plantillas(ruta: Path | None) -> dict[str, imagen.Plantilla | imagen.Equipo]:
    """Lee el JSON de plantillas.

    Una entrada puede ser una plantilla sola (`rectangulos`, `mascara_circulo`) o un
    equipo con `variantes` por tamaño de imagen y una plantilla `por_defecto`.
    """
    if ruta is None:
        return {}
    datos = json.loads(Path(ruta).read_text(encoding="utf-8"))
    plantillas: dict[str, imagen.Plantilla | imagen.Equipo] = {}
    for nombre, p in datos.items():
        if nombre.startswith("_"):
            continue
        clave = nombre.strip().lower()
        if "variantes" not in p and "por_defecto" not in p:
            plantillas[clave] = _plantilla(nombre, p)
            continue
        equipo = imagen.Equipo(nombre=clave)
        for v in p.get("variantes", []):
            pl = _plantilla(nombre, v)
            for t in v.get("tamanos", []):
                if len(t) != 2:
                    raise ValueError(f"Plantilla {nombre}: tamaño inválido {t} (ancho, alto)")
                equipo.variantes[(int(t[0]), int(t[1]))] = pl
        if "por_defecto" in p:
            equipo.por_defecto = _plantilla(nombre, p["por_defecto"])
        for alias in p.get("alias", []):
            plantillas[alias.strip().lower()] = equipo
        plantillas[clave] = equipo
    return plantillas


def cmd_clave(a: argparse.Namespace) -> int:
    seudonimo.generar_clave(Path(a.salida))
    print(f"Clave creada en {a.salida}. Guardala fuera del repositorio y con copia de resguardo.")
    return 0


def cmd_procesar(a: argparse.Namespace) -> int:
    salida = Path(a.salida)
    if _dentro_de_repo(salida) and not a.permitir_en_repo:
        print("La salida está dentro de un repositorio git. Elegí otra carpeta.", file=sys.stderr)
        return 2
    if salida.exists() and any(salida.iterdir()):
        print("La carpeta de salida no está vacía; usá una nueva para cada lote.", file=sys.stderr)
        return 2
    clave = seudonimo.cargar_clave(Path(a.clave))
    plantillas = _cargar_plantillas(Path(a.plantillas) if a.plantillas else None)
    filas, errores = manifiesto.leer(Path(a.manifiesto))

    (salida / "imagenes").mkdir(parents=True, exist_ok=True)
    registros: list[dict] = []
    vistos: set[str] = set()
    conteo: Counter[str] = Counter()
    for f in filas:
        plantilla = plantillas.get(f.equipo.strip().lower()) if f.equipo else None
        try:
            r = imagen.anonimizar(f.archivo, f.tipo, plantilla)
        except FileNotFoundError:
            errores.append(f"Línea {f.linea}: no se encontró el archivo")
            continue
        except imagen.ImagenNoSoportada as e:
            errores.append(f"Línea {f.linea}: {e}")
            continue
        id_img = seudonimo.id_imagen(clave, r.huella)
        if id_img in vistos:
            conteo["duplicadas"] += 1
            continue
        vistos.add(id_img)
        imagen.guardar_png(r.imagen, salida / "imagenes" / f"{id_img}.png")
        conteo["con_avisos" if r.avisos else "sin_avisos"] += 1
        registros.append({
            "id_imagen": id_img,
            "id_paciente": seudonimo.id_paciente(clave, f.hc),
            "ojo": f.ojo,
            "fecha_desplazada": seudonimo.desplazar_fecha(clave, f.hc, f.fecha).isoformat(),
            "tipo": f.tipo,
            "equipo": _limpiar_equipo(f.equipo),
            "edad_rango": seudonimo.rango_edad(f.edad),
            "ancho": r.imagen.width,
            "alto": r.imagen.height,
            "avisos": r.avisos,
            "zonas": [list(map(int, z)) for z in r.zonas_texto],
        })

    with open(salida / "manifiesto.csv", "w", newline="", encoding="utf-8") as out:
        w = csv.DictWriter(out, fieldnames=COLUMNAS_SALIDA, extrasaction="ignore")
        w.writeheader()
        for reg in registros:
            w.writerow({**reg, "avisos": " | ".join(reg["avisos"])})
    revision.escribir(salida / "revision.html", registros)

    informe = [
        f"Filas en el manifiesto con datos válidos: {len(filas)}",
        f"Imágenes anonimizadas: {len(registros)} ({conteo['con_avisos']} con avisos)",
        f"Duplicadas omitidas: {conteo['duplicadas']}",
        f"Errores: {len(errores)}",
        *errores,
    ]
    (salida / "informe.txt").write_text("\n".join(informe) + "\n", encoding="utf-8")
    print("\n".join(informe))
    print(f"\nAbrí {salida / 'revision.html'} y aprobá imagen por imagen.")
    return 0 if registros else 1


def cmd_cerrar(a: argparse.Namespace) -> int:
    lote, destino = Path(a.lote), Path(a.dataset)
    if _dentro_de_repo(destino) and not a.permitir_en_repo:
        print("El dataset está dentro de un repositorio git. Elegí otra carpeta.", file=sys.stderr)
        return 2
    with open(a.revision, encoding="utf-8-sig") as f:
        aprobadas = {
            r["id_imagen"].strip()
            for r in csv.DictReader(f)
            if r.get("aprobada", "").strip().lower() in {"si", "sí", "1", "true"}
        }
    with open(lote / "manifiesto.csv", encoding="utf-8") as f:
        filas = [r for r in csv.DictReader(f)]

    (destino / "imagenes").mkdir(parents=True, exist_ok=True)
    ruta_man = destino / "manifiesto.csv"
    existentes: set[str] = set()
    if ruta_man.exists():
        with open(ruta_man, encoding="utf-8") as f:
            existentes = {r["id_imagen"] for r in csv.DictReader(f)}
    nuevas = [r for r in filas if r["id_imagen"] in aprobadas and r["id_imagen"] not in existentes]
    columnas = [c for c in COLUMNAS_SALIDA if c != "avisos"]
    with open(ruta_man, "a", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=columnas, extrasaction="ignore")
        if not existentes:
            w.writeheader()
        for r in nuevas:
            shutil.copyfile(lote / "imagenes" / f"{r['id_imagen']}.png", destino / "imagenes" / f"{r['id_imagen']}.png")
            w.writerow(r)
    leeme = destino / "LEEME.txt"
    if not leeme.exists():
        leeme.write_text(LEEME_DATASET, encoding="utf-8")
    rechazadas = len([r for r in filas if r["id_imagen"] not in aprobadas])
    print(f"Agregadas al dataset: {len(nuevas)} · no aprobadas: {rechazadas} · ya estaban: {len(filas) - len(nuevas) - rechazadas}")
    return 0


def cmd_seudonimo(a: argparse.Namespace) -> int:
    clave = seudonimo.cargar_clave(Path(a.clave))
    for hc in a.hc:
        print(f"{hc}\t{seudonimo.id_paciente(clave, hc)}")
    return 0


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="nevia-anon", description="Anonimización de imágenes oculares (experimental).")
    sub = p.add_subparsers(dest="comando", required=True)

    s = sub.add_parser("clave", help="Genera la clave secreta del consultorio (una sola vez).")
    s.add_argument("--salida", required=True)
    s.set_defaults(fn=cmd_clave)

    s = sub.add_parser("procesar", help="Anonimiza un lote y arma la hoja de revisión.")
    s.add_argument("--manifiesto", required=True)
    s.add_argument("--clave", required=True)
    s.add_argument("--salida", required=True)
    s.add_argument("--plantillas")
    s.add_argument("--permitir-en-repo", action="store_true", help=argparse.SUPPRESS)
    s.set_defaults(fn=cmd_procesar)

    s = sub.add_parser("cerrar", help="Pasa al dataset solo las imágenes aprobadas.")
    s.add_argument("--lote", required=True)
    s.add_argument("--revision", required=True)
    s.add_argument("--dataset", required=True)
    s.add_argument("--permitir-en-repo", action="store_true", help=argparse.SUPPRESS)
    s.set_defaults(fn=cmd_cerrar)

    s = sub.add_parser("seudonimo", help="Muestra el seudónimo de una o más HC (para unir etiquetas).")
    s.add_argument("--clave", required=True)
    s.add_argument("hc", nargs="+")
    s.set_defaults(fn=cmd_seudonimo)

    a = p.parse_args(argv)
    return a.fn(a)


if __name__ == "__main__":
    sys.exit(main())
