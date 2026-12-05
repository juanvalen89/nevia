"""Limpieza de una imagen: solo píxeles, sin metadatos, sin textos en los bordes.

Pasos:
1. Se decodifican los píxeles (JPG, PNG, TIFF, WebP, BMP o DICOM de un cuadro).
   Todo lo demás (EXIF, XMP, IPTC, ICC, comentarios, etiquetas DICOM) se descarta.
2. Se tapan en negro los rectángulos de la plantilla del equipo, si hay.
3. En retinografías y autofluorescencias se detecta el círculo del fondo de ojo y se
   pone en negro todo lo de afuera, que es donde los equipos suelen imprimir nombre,
   fecha y HC.
4. Sobre el resultado se busca texto que haya quedado (heurística) para avisar al
   revisor. El aviso ordena la revisión; no la reemplaza: toda imagen se revisa.
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

TIPOS_CON_CIRCULO = {"retinografia", "autofluorescencia"}

# Parámetros técnicos de procesamiento de imagen (no clínicos).
UMBRAL_FONDO = 18  # nivel de gris (0-255) por debajo del cual un píxel es borde negro
LADO_TRABAJO = 512  # se calcula la máscara sobre una copia reducida
COBERTURA_MAX = 0.92  # si el "círculo" ocupa más que esto, es campo amplio sin borde
COBERTURA_MIN = 0.15  # si ocupa menos, no se encontró el fondo de ojo

# Detector de texto. Calibrado en diciembre de 2026 con imágenes reales de Optos
# California, Topcon, Heidelberg Spectralis y Quantel (Compact Touch y Aviso).
TEXTO_CLARO = 200  # el canal más brillante de una letra clara
TEXTO_CLARO_MIN_CANAL = 120  # y el más oscuro: Optos imprime en color, la retina es roja
TEXTO_OSCURO = 40
TEXTO_MIN_CARACTERES = 5  # con 4, el moteado del OCT y los cruces de vasos daban falsas alarmas
TEXTO_SEPARACION = 1.0  # espacio máximo entre letras, en alturas de letra


class ImagenNoSoportada(Exception):
    pass


@dataclass
class Plantilla:
    """Zonas fijas donde un equipo imprime datos.

    `rectangulos`: (x0, y0, x1, y1) en fracción del ancho y del alto (0-1).
    `rectangulos_alto`: igual, pero x se mide en múltiplos del ALTO desde el borde
    izquierdo. Sirve para exportaciones de Heidelberg cuyo ancho cambia según
    cuántos cortes de OCT trae, mientras el panel infrarrojo (cuadrado, a la
    izquierda) y su texto quedan siempre en el mismo lugar.
    """

    rectangulos: list[tuple[float, float, float, float]] = field(default_factory=list)
    mascara_circulo: bool | None = None  # None = según el tipo de imagen
    rectangulos_alto: list[tuple[float, float, float, float]] = field(default_factory=list)

    def tapar(self, arr: np.ndarray) -> None:
        alto, ancho = arr.shape[:2]
        for fx0, fy0, fx1, fy1 in self.rectangulos:
            x0, x1 = int(fx0 * ancho), int(np.ceil(fx1 * ancho))
            y0, y1 = int(fy0 * alto), int(np.ceil(fy1 * alto))
            arr[y0:y1, x0:x1] = 0
        for hx0, fy0, hx1, fy1 in self.rectangulos_alto:
            x0, x1 = int(hx0 * alto), int(np.ceil(hx1 * alto))
            y0, y1 = int(fy0 * alto), int(np.ceil(fy1 * alto))
            arr[y0:y1, x0:x1] = 0


@dataclass
class Equipo:
    """Un equipo con una plantilla por tamaño de exportación (medidas con imágenes reales).

    Si la imagen tiene un tamaño que no está medido se usa `por_defecto` y se avisa
    al revisor, porque el texto puede estar en otro lugar.
    """

    nombre: str
    variantes: dict[tuple[int, int], Plantilla] = field(default_factory=dict)
    por_defecto: Plantilla | None = None

    def elegir(self, ancho: int, alto: int) -> tuple[Plantilla | None, str | None]:
        p = self.variantes.get((ancho, alto))
        if p is not None:
            return p, None
        aviso = f"Formato {ancho}x{alto} no medido para {self.nombre}: revisar bordes y esquinas"
        return self.por_defecto, aviso


@dataclass
class Resultado:
    imagen: Image.Image
    huella: bytes
    avisos: list[str]
    zonas_texto: list[tuple[int, int, int, int]]


def _es_dicom(ruta: Path) -> bool:
    if ruta.suffix.lower() in {".dcm", ".dicom"}:
        return True
    try:
        with open(ruta, "rb") as f:
            f.seek(128)
            return f.read(4) == b"DICM"
    except OSError:
        return False


def _cargar_dicom(ruta: Path, avisos: list[str]) -> Image.Image:
    try:
        import pydicom
    except ImportError as e:  # pragma: no cover
        raise ImagenNoSoportada("Para DICOM instalá el extra: pip install '.[dicom]'") from e
    ds = pydicom.dcmread(str(ruta))
    if str(getattr(ds, "BurnedInAnnotation", "")).upper() == "YES":
        avisos.append("El DICOM declara anotaciones quemadas en la imagen")
    if int(getattr(ds, "NumberOfFrames", 1) or 1) > 1:
        raise ImagenNoSoportada("DICOM de varios cuadros (volumen OCT o video): todavía no soportado")
    arr = ds.pixel_array
    foto = str(getattr(ds, "PhotometricInterpretation", "")).upper()
    if arr.ndim == 2:
        arr = arr.astype(np.float64)
        lo, hi = float(arr.min()), float(arr.max())
        arr = (arr - lo) / (hi - lo) * 255 if hi > lo else np.zeros_like(arr)
        if foto == "MONOCHROME1":
            arr = 255 - arr
        return Image.fromarray(arr.astype(np.uint8), "L")
    if arr.ndim == 3 and arr.shape[2] == 3:
        if foto.startswith("YBR"):
            from pydicom.pixels import convert_color_space

            arr = convert_color_space(arr, foto, "RGB")
        return Image.fromarray(arr.astype(np.uint8), "RGB")
    raise ImagenNoSoportada(f"DICOM con forma de píxeles no soportada: {arr.shape}")


def _a_8bits(img: Image.Image) -> Image.Image:
    if img.mode in ("I;16", "I;16B", "I;16L", "I", "F"):
        arr = np.asarray(img, dtype=np.float64)
        hi = float(arr.max())
        arr = arr / hi * 255 if hi > 0 else arr
        return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "L")
    if img.mode in ("L", "RGB"):
        return img
    if img.mode in ("1", "LA"):
        return img.convert("L")
    return img.convert("RGB")


def cargar_pixeles(ruta: Path, avisos: list[str]) -> Image.Image:
    """Devuelve una imagen nueva que contiene solo píxeles (ningún metadato)."""
    ruta = Path(ruta)
    if _es_dicom(ruta):
        img = _cargar_dicom(ruta, avisos)
    else:
        try:
            with Image.open(ruta) as original:
                n = getattr(original, "n_frames", 1)
                if n > 1:
                    avisos.append(f"El archivo tiene {n} cuadros; se usó solo el primero")
                original.seek(0)
                from PIL import ImageOps

                original = ImageOps.exif_transpose(original)  # respeta la orientación antes de borrar EXIF
                img = _a_8bits(original)
                img.load()
        except (OSError, SyntaxError) as e:
            raise ImagenNoSoportada(f"No se pudo leer la imagen: {e}") from e
    # Copia limpia: un Image nuevo construido desde el arreglo no arrastra .info
    arr = np.array(img)
    return Image.fromarray(arr, img.mode)


def _gris(arr: np.ndarray) -> np.ndarray:
    if arr.ndim == 2:
        return arr
    return arr.max(axis=2)  # el canal más brillante: el fondo de ojo rojo no queda oscuro


def mascara_circulo(gris: np.ndarray) -> tuple[np.ndarray | None, float]:
    """Máscara booleana del área del fondo de ojo y la fracción del cuadro que cubre."""
    alto, ancho = gris.shape
    escala = LADO_TRABAJO / max(alto, ancho)
    chica = np.asarray(
        Image.fromarray(gris).resize(
            (max(1, round(ancho * escala)), max(1, round(alto * escala))), Image.BILINEAR
        )
    )
    claro = chica > UMBRAL_FONDO
    # La apertura borra trazos finos (letras) pegados o separados del círculo.
    claro = ndimage.binary_opening(claro, structure=np.ones((5, 5)), iterations=1)
    etiquetas, n = ndimage.label(claro)
    if n == 0:
        return None, 0.0
    tamanos = ndimage.sum(claro, etiquetas, index=range(1, n + 1))
    mayor = etiquetas == (int(np.argmax(tamanos)) + 1)
    mayor = ndimage.binary_fill_holes(mayor)
    cobertura = float(mayor.mean())
    if cobertura < COBERTURA_MIN or cobertura > COBERTURA_MAX:
        return None, cobertura
    # Se erosiona un poco: mejor perder 1-2 píxeles de borde que dejar texto pegado.
    mayor = ndimage.binary_erosion(mayor, iterations=1)
    grande = Image.fromarray(mayor.astype(np.uint8) * 255).resize((ancho, alto), Image.NEAREST)
    return np.asarray(grande) > 127, cobertura


def detectar_texto(arr: np.ndarray) -> list[tuple[int, int, int, int]]:
    """Heurística: renglones de 5 o más manchas con forma de carácter, alineadas.

    Busca caracteres claros sobre fondo oscuro y oscuros sobre fondo claro.
    "Claro" es claro en los tres canales (blanco, amarillo pálido, celeste: los
    colores que usan Optos, Quantel y Heidelberg), no solo en el rojo: así los
    vasos y reflejos de la retina no cuentan como letras.
    Acepta gris (2D) o RGB. Devuelve las cajas (x0, y0, x1, y1) de cada renglón
    sospechoso.
    """
    if arr.ndim == 3:
        maximo, minimo = arr.max(axis=2), arr.min(axis=2)
    else:
        maximo = minimo = arr
    alto, ancho = maximo.shape
    h_min = max(5, int(alto * 0.005))
    h_max = max(h_min + 1, int(alto * 0.06))
    renglones: list[tuple[int, int, int, int]] = []
    claro = (maximo >= TEXTO_CLARO) & (minimo >= TEXTO_CLARO_MIN_CANAL)
    for binaria in (claro, maximo <= TEXTO_OSCURO):
        if binaria.mean() > 0.6:  # es el fondo, no el texto
            continue
        etiquetas, n = ndimage.label(binaria)
        if n == 0 or n > 50_000:
            continue
        cajas = []
        for i, sl in enumerate(ndimage.find_objects(etiquetas), start=1):
            if sl is None:
                continue
            h = sl[0].stop - sl[0].start
            w = sl[1].stop - sl[1].start
            if not (h_min <= h <= h_max and w <= 1.5 * h):
                continue
            relleno = float((etiquetas[sl] == i).sum()) / (h * w)
            if 0.12 <= relleno <= 0.9:
                cajas.append((sl[1].start, sl[0].start, sl[1].stop, sl[0].stop))
        cajas.sort(key=lambda c: (c[1], c[0]))
        usadas = [False] * len(cajas)
        for a in range(len(cajas)):
            if usadas[a]:
                continue
            cadena = [a]
            x0, y0, x1, y1 = cajas[a]
            for b in range(a + 1, len(cajas)):
                if usadas[b]:
                    continue
                bx0, by0, bx1, by1 = cajas[b]
                h = max(y1 - y0, by1 - by0)
                mismo_renglon = abs((by0 + by1) / 2 - (y0 + y1) / 2) <= h / 2
                cerca = bx0 - x1 <= TEXTO_SEPARACION * h and bx1 >= x0
                if mismo_renglon and cerca:
                    cadena.append(b)
                    x0, y0, x1, y1 = min(x0, bx0), min(y0, by0), max(x1, bx1), max(y1, by1)
            if len(cadena) >= TEXTO_MIN_CARACTERES:
                for c in cadena:
                    usadas[c] = True
                renglones.append((x0, y0, x1, y1))
    return renglones


def anonimizar(ruta: Path, tipo: str, plantilla: Plantilla | Equipo | None = None) -> Resultado:
    avisos: list[str] = []
    img = cargar_pixeles(ruta, avisos)
    arr = np.array(img)
    alto, ancho = arr.shape[:2]

    if isinstance(plantilla, Equipo):
        plantilla, aviso = plantilla.elegir(ancho, alto)
        if aviso:
            avisos.append(aviso)

    # La huella se calcula sobre los píxeles originales: identifica la imagen
    # (y detecta duplicados) sin depender del nombre de archivo.
    huella = hashlib.sha256(arr.tobytes() + f"{arr.shape}".encode()).digest()

    if plantilla is not None:
        plantilla.tapar(arr)
    else:
        avisos.append("Equipo sin plantilla: revisar bordes y esquinas con cuidado")

    usar_circulo = tipo in TIPOS_CON_CIRCULO
    if plantilla is not None and plantilla.mascara_circulo is not None:
        usar_circulo = plantilla.mascara_circulo
    if usar_circulo:
        mascara, cobertura = mascara_circulo(_gris(arr))
        if mascara is None:
            avisos.append(
                "No se pudo aislar el fondo de ojo "
                f"(cubre {cobertura:.0%} del cuadro): bordes sin enmascarar"
            )
        else:
            arr[~mascara] = 0

    zonas = detectar_texto(arr)
    if zonas:
        avisos.append(f"Posible texto en {len(zonas)} zona(s)")

    return Resultado(Image.fromarray(arr, img.mode), huella, avisos, zonas)


def guardar_png(img: Image.Image, destino: Path) -> None:
    """PNG sin bloques de texto, EXIF ni perfil ICC."""
    limpia = Image.fromarray(np.array(img), img.mode)
    limpia.save(destino, format="PNG", optimize=True)
