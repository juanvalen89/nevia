"""Seudónimos estables y no reversibles.

Se usa HMAC-SHA256 con una clave secreta que queda solo en el consultorio:
- con la clave, la misma HC da siempre el mismo seudónimo (sirve para unir lotes
  y, más adelante, las etiquetas de la app de seguimiento);
- sin la clave, el seudónimo no permite recuperar la HC ni probar HC por fuerza bruta.

Perder la clave no expone a nadie, pero impide sumar casos nuevos a los mismos
seudónimos. Si la clave se filtra, hay que generar otra y rehacer el dataset.
"""

from __future__ import annotations

import base64
import datetime as dt
import hashlib
import hmac
import os
import re
import secrets
from pathlib import Path

LARGO_CLAVE = 32  # bytes

# Las fechas se corren a un futuro claramente ficticio (años ~2126-2136), con un
# desplazamiento distinto por paciente. Los intervalos entre estudios del mismo
# paciente se conservan exactos; el día, el mes y el año reales se pierden.
DESPLAZAMIENTO_BASE_DIAS = 36_525
RANGO_DESPLAZAMIENTO_DIAS = 3_650


def generar_clave(ruta: Path) -> None:
    if ruta.exists():
        raise FileExistsError(f"Ya existe una clave en {ruta}; no se sobrescribe.")
    ruta.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(ruta, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(secrets.token_hex(LARGO_CLAVE) + "\n")


def cargar_clave(ruta: Path) -> bytes:
    texto = Path(ruta).read_text().strip()
    try:
        clave = bytes.fromhex(texto)
    except ValueError as e:
        raise ValueError("La clave no es hexadecimal válida.") from e
    if len(clave) != LARGO_CLAVE:
        raise ValueError(f"La clave debe tener {LARGO_CLAVE} bytes.")
    return clave


def normalizar_hc(hc: str) -> str:
    """Quita espacios, puntos y guiones; si es numérica, quita ceros a la izquierda."""
    limpio = re.sub(r"[\s.\-/]", "", str(hc)).upper()
    if not limpio:
        raise ValueError("HC vacía")
    if limpio.isdigit():
        limpio = limpio.lstrip("0") or "0"
    return limpio


def _digest(clave: bytes, dominio: str, valor: str | bytes) -> bytes:
    datos = valor if isinstance(valor, bytes) else valor.encode("utf-8")
    return hmac.new(clave, dominio.encode("ascii") + b"\x00" + datos, hashlib.sha256).digest()


def _b32(d: bytes, n: int) -> str:
    return base64.b32encode(d).decode("ascii")[:n]


def id_paciente(clave: bytes, hc: str) -> str:
    return "P-" + _b32(_digest(clave, "paciente", normalizar_hc(hc)), 12)


def id_imagen(clave: bytes, huella_pixeles: bytes) -> str:
    return "I-" + _b32(_digest(clave, "imagen", huella_pixeles), 16)


def desplazar_fecha(clave: bytes, hc: str, fecha: dt.date) -> dt.date:
    d = _digest(clave, "fecha", normalizar_hc(hc))
    extra = int.from_bytes(d[:4], "big") % RANGO_DESPLAZAMIENTO_DIAS
    return fecha + dt.timedelta(days=DESPLAZAMIENTO_BASE_DIAS + extra)


def rango_edad(edad: int | None) -> str:
    """Década de edad; 90 o más se agrupan (son pocos y por eso identificables)."""
    if edad is None:
        return ""
    if edad < 0 or edad > 120:
        raise ValueError("edad fuera de rango")
    if edad >= 90:
        return "90+"
    base = (edad // 10) * 10
    return f"{base}-{base + 9}"
