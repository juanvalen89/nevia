"""Lectura del manifiesto de entrada (CSV que arma el consultorio).

Columnas obligatorias: archivo, hc, ojo, fecha, tipo.
Opcionales: equipo, edad.
Cualquier otra columna se ignora a propósito: así nunca pasa al dataset un texto
libre (nombre, observaciones, diagnóstico escrito a mano) por error.
"""

from __future__ import annotations

import csv
import datetime as dt
import unicodedata
from dataclasses import dataclass
from pathlib import Path

OBLIGATORIAS = ("archivo", "hc", "ojo", "fecha", "tipo")
TIPOS = {"retinografia", "autofluorescencia", "oct", "ecografia", "otro"}
OJOS = {"od": "OD", "d": "OD", "derecho": "OD", "re": "OD", "oi": "OI", "i": "OI", "izquierdo": "OI", "le": "OI", "os": "OI"}


@dataclass
class Fila:
    linea: int
    archivo: Path
    hc: str
    ojo: str
    fecha: dt.date
    tipo: str
    equipo: str
    edad: int | None


def _sin_acentos(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def _clave_columna(s: str) -> str:
    return _sin_acentos(s.strip().lower())


def _fecha(s: str) -> dt.date:
    s = s.strip()
    for formato in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y"):
        try:
            return dt.datetime.strptime(s, formato).date()
        except ValueError:
            pass
    raise ValueError("fecha inválida (usar AAAA-MM-DD o DD/MM/AAAA)")


def leer(ruta: Path) -> tuple[list[Fila], list[str]]:
    """Devuelve las filas válidas y los errores (por número de línea, sin datos del paciente)."""
    ruta = Path(ruta)
    base = ruta.parent
    texto = ruta.read_text(encoding="utf-8-sig")
    try:
        dialecto = csv.Sniffer().sniff(texto.splitlines()[0], delimiters=",;\t")
    except csv.Error:
        dialecto = csv.excel
    lector = csv.DictReader(texto.splitlines(), dialect=dialecto)
    if lector.fieldnames is None:
        return [], ["El manifiesto está vacío"]
    columnas = {_clave_columna(c): c for c in lector.fieldnames}
    faltan = [c for c in OBLIGATORIAS if c not in columnas]
    if faltan:
        return [], [f"Faltan columnas: {', '.join(faltan)}"]

    filas: list[Fila] = []
    errores: list[str] = []
    for n, crudo in enumerate(lector, start=2):
        v = {k: (crudo.get(orig) or "").strip() for k, orig in columnas.items()}
        try:
            if not v["archivo"]:
                raise ValueError("falta archivo")
            archivo = Path(v["archivo"])
            if not archivo.is_absolute():
                archivo = base / archivo
            if not v["hc"]:
                raise ValueError("falta hc")
            ojo = OJOS.get(_clave_columna(v["ojo"]))
            if ojo is None:
                raise ValueError("ojo inválido (OD u OI)")
            tipo = _clave_columna(v["tipo"])
            if tipo not in TIPOS:
                raise ValueError(f"tipo inválido (uno de: {', '.join(sorted(TIPOS))})")
            edad = None
            if v.get("edad"):
                edad = int(v["edad"])
                if not 0 <= edad <= 120:
                    raise ValueError("edad fuera de rango")
            filas.append(
                Fila(n, archivo, v["hc"], ojo, _fecha(v["fecha"]), tipo, v.get("equipo", ""), edad)
            )
        except ValueError as e:
            errores.append(f"Línea {n}: {e}")
    return filas, errores
