import csv
import datetime as dt
from pathlib import Path

import numpy as np
import pytest
from PIL import Image, ImageDraw, ImageFont

from nevia_anon import cli, imagen, seudonimo

NOMBRE = "PEREZ JUANA"
HC = "0012345"
TEXTO = f"{NOMBRE}  HC {HC}  12/03/2024"


def _fuente(tam=28):
    return ImageFont.load_default(size=tam)


def retinografia(ruta: Path, con_texto=True, exif=True) -> Path:
    img = Image.new("RGB", (1200, 1000), (0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse((150, 50, 1050, 950), fill=(190, 80, 30))
    d.ellipse((700, 400, 820, 520), fill=(240, 200, 120))  # papila
    d.ellipse((450, 550, 530, 610), fill=(70, 60, 50))  # lesión pigmentada
    if con_texto:
        d.text((10, 10), TEXTO, fill=(255, 255, 255), font=_fuente())
        d.text((10, 950), "OD 12/03/2024 10:31", fill=(255, 255, 255), font=_fuente())
    kwargs = {}
    if exif:
        e = Image.Exif()
        e[0x010E] = NOMBRE  # ImageDescription
        e[0x013B] = NOMBRE  # Artist
        kwargs["exif"] = e.tobytes()
    img.save(ruta, "JPEG", quality=95, **kwargs)
    return ruta


def campo_amplio(ruta: Path) -> Path:
    rng = np.random.default_rng(0)
    arr = rng.integers(40, 140, size=(1000, 1200, 3), dtype=np.uint8)
    img = Image.fromarray(arr)
    d = ImageDraw.Draw(img)
    d.rectangle((300, 470, 900, 520), fill=(0, 0, 0))
    d.text((310, 478), TEXTO, fill=(255, 255, 255), font=_fuente())
    img.save(ruta, "PNG")
    return ruta


@pytest.fixture
def clave(tmp_path):
    ruta = tmp_path / "clave.hex"
    seudonimo.generar_clave(ruta)
    return ruta


def test_seudonimos_estables_y_dependientes_de_la_clave(tmp_path, clave):
    k = seudonimo.cargar_clave(clave)
    assert seudonimo.id_paciente(k, "0012345") == seudonimo.id_paciente(k, "12.345")
    assert seudonimo.id_paciente(k, "12345") != seudonimo.id_paciente(k, "12346")
    otra = tmp_path / "otra.hex"
    seudonimo.generar_clave(otra)
    assert seudonimo.id_paciente(k, HC) != seudonimo.id_paciente(seudonimo.cargar_clave(otra), HC)
    with pytest.raises(FileExistsError):
        seudonimo.generar_clave(clave)


def test_fechas_conservan_intervalos_del_paciente(clave):
    k = seudonimo.cargar_clave(clave)
    a = seudonimo.desplazar_fecha(k, HC, dt.date(2024, 3, 12))
    b = seudonimo.desplazar_fecha(k, HC, dt.date(2024, 9, 12))
    assert (b - a).days == 184
    assert 2120 <= a.year <= 2140


def test_rango_edad():
    assert seudonimo.rango_edad(47) == "40-49"
    assert seudonimo.rango_edad(93) == "90+"
    assert seudonimo.rango_edad(None) == ""


def test_retinografia_sin_metadatos_ni_texto_en_bordes(tmp_path):
    ruta = retinografia(tmp_path / "orig.jpg")
    antes = np.array(Image.open(ruta).convert("L"))
    assert imagen.detectar_texto(antes), "la heurística debería ver el texto original"

    r = imagen.anonimizar(ruta, "retinografia")
    destino = tmp_path / "limpia.png"
    imagen.guardar_png(r.imagen, destino)

    with Image.open(destino) as out:
        assert not out.getexif()
        assert not {k for k in out.info if k not in ("dpi",)}
        arr = np.array(out)
    assert arr[:48, :].max() <= 5, "la franja del texto superior debe quedar negra"
    assert arr[952:, :].max() <= 5, "la franja del texto inferior debe quedar negra"
    assert arr[500, 600].sum() > 100, "el fondo de ojo se conserva"
    assert not r.zonas_texto
    assert NOMBRE.encode() not in destino.read_bytes()


def test_campo_amplio_avisa_texto_que_no_puede_borrar(tmp_path):
    r = imagen.anonimizar(campo_amplio(tmp_path / "optos.png"), "retinografia")
    assert any("No se pudo aislar" in a for a in r.avisos)
    assert r.zonas_texto, "el texto sobre la imagen tiene que quedar marcado para revisión"


def test_plantilla_tapa_rectangulos(tmp_path):
    p = imagen.Plantilla(rectangulos=[(0.2, 0.4, 0.8, 0.6)], mascara_circulo=False)
    r = imagen.anonimizar(campo_amplio(tmp_path / "optos.png"), "retinografia", p)
    arr = np.array(r.imagen)
    assert arr[400:600, 240:960].max() == 0
    assert not r.zonas_texto


def test_dicom_sin_etiquetas(tmp_path):
    pydicom = pytest.importorskip("pydicom")
    from pydicom.dataset import FileDataset, FileMetaDataset
    from pydicom.uid import ExplicitVRLittleEndian, generate_uid

    meta = FileMetaDataset()
    meta.TransferSyntaxUID = ExplicitVRLittleEndian
    meta.MediaStorageSOPClassUID = "1.2.840.10008.5.1.4.1.1.77.1.5.1"
    meta.MediaStorageSOPInstanceUID = generate_uid()
    ds = FileDataset(str(tmp_path / "x.dcm"), {}, file_meta=meta, preamble=b"\0" * 128)
    ds.PatientName = NOMBRE
    ds.PatientID = HC
    ds.BurnedInAnnotation = "YES"
    arr = np.zeros((300, 400), dtype=np.uint16)
    arr[100:200, 100:300] = 3000
    ds.Rows, ds.Columns = arr.shape
    ds.SamplesPerPixel, ds.PhotometricInterpretation = 1, "MONOCHROME2"
    ds.BitsAllocated, ds.BitsStored, ds.HighBit, ds.PixelRepresentation = 16, 12, 11, 0
    ds.PixelData = arr.tobytes()
    ruta = tmp_path / "estudio.dcm"
    ds.save_as(str(ruta), enforce_file_format=True)

    r = imagen.anonimizar(ruta, "oct", imagen.Plantilla())
    assert any("anotaciones quemadas" in a for a in r.avisos)
    destino = tmp_path / "x.png"
    imagen.guardar_png(r.imagen, destino)
    datos = destino.read_bytes()
    assert NOMBRE.encode() not in datos and HC.encode() not in datos
    assert np.array(Image.open(destino))[150, 200] == 255


def _archivos(carpeta: Path):
    return [p for p in carpeta.rglob("*") if p.is_file()]


def test_flujo_completo_no_filtra_datos(tmp_path, clave):
    entrada = tmp_path / "entrada"
    entrada.mkdir()
    retinografia(entrada / f"{NOMBRE} 2024-03-12 OD.jpg")
    retinografia(entrada / "segunda.jpg", con_texto=False)
    retinografia(entrada / "copia.jpg", con_texto=False)  # mismos píxeles: duplicada
    campo_amplio(entrada / "optos.png")
    with open(entrada / "manifiesto.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(["Archivo", "HC", "Ojo", "Fecha", "Tipo", "Equipo", "Edad", "Nombre", "Observaciones"])
        w.writerow([f"{NOMBRE} 2024-03-12 OD.jpg", HC, "OD", "12/03/2024", "Retinografía", "Equipo X", "64", NOMBRE, f"Paciente {NOMBRE}"])
        w.writerow(["segunda.jpg", HC, "derecho", "2024-09-12", "retinografia", "", "64", NOMBRE, ""])
        w.writerow(["copia.jpg", HC, "OD", "2024-09-12", "retinografia", "", "", "", ""])
        w.writerow(["optos.png", "998877", "OI", "2024-05-01", "retinografia", "", "", "", ""])
        w.writerow(["no-existe.jpg", "1", "OI", "2024-05-01", "retinografia", "", "", "", ""])
        w.writerow(["x.jpg", "1", "ambos", "2024-05-01", "retinografia", "", "", "", ""])

    lote = tmp_path / "lote1"
    assert cli.main(["procesar", "--manifiesto", str(entrada / "manifiesto.csv"),
                     "--clave", str(clave), "--salida", str(lote)]) == 0

    with open(lote / "manifiesto.csv", encoding="utf-8") as f:
        filas = list(csv.DictReader(f))
    assert len(filas) == 3
    assert len({r["id_paciente"] for r in filas}) == 2
    assert "Nombre" not in filas[0] and "Observaciones" not in filas[0]
    assert filas[0]["edad_rango"] == "60-69"
    informe = (lote / "informe.txt").read_text()
    assert "Duplicadas omitidas: 1" in informe and "Errores: 2" in informe

    prohibidos = [NOMBRE.encode(), b"PEREZ", HC.lstrip("0").encode(), b"998877", b"2024"]
    for archivo in _archivos(lote):
        datos = archivo.read_bytes()
        for p in prohibidos:
            assert p not in datos, f"{p!r} aparece en {archivo.name}"

    # Revisión: se aprueba solo la primera.
    rev = tmp_path / "revision.csv"
    rev.write_text("id_imagen,aprobada\n" + "".join(
        f"{r['id_imagen']},{'si' if i == 0 else 'no'}\n" for i, r in enumerate(filas)))
    ds = tmp_path / "dataset"
    assert cli.main(["cerrar", "--lote", str(lote), "--revision", str(rev), "--dataset", str(ds)]) == 0
    assert len(list((ds / "imagenes").iterdir())) == 1
    # Cerrar dos veces no duplica.
    cli.main(["cerrar", "--lote", str(lote), "--revision", str(rev), "--dataset", str(ds)])
    with open(ds / "manifiesto.csv", encoding="utf-8") as f:
        assert len(list(csv.DictReader(f))) == 1


def test_no_escribe_dentro_de_un_repo(tmp_path, clave):
    (tmp_path / "repo" / ".git").mkdir(parents=True)
    m = tmp_path / "m.csv"
    m.write_text("archivo,hc,ojo,fecha,tipo\n")
    assert cli.main(["procesar", "--manifiesto", str(m), "--clave", str(clave),
                     "--salida", str(tmp_path / "repo" / "salida")]) == 2


# --- Plantillas de los equipos de Consultores (imágenes sintéticas que imitan el layout) ---

PLANTILLAS = Path(__file__).resolve().parents[1] / "plantillas.consultores.json"


def _fondo_ruido(ancho, alto, semilla=0):
    rng = np.random.default_rng(semilla)
    return Image.fromarray(rng.integers(20, 90, size=(alto, ancho, 3), dtype=np.uint8))


def quantel_compact_touch(ruta: Path) -> Path:
    """1024x768: fecha arriba a la derecha, nombre en el segundo renglón."""
    img = _fondo_ruido(1024, 768)
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, 1023, 62), fill=(0, 0, 0))
    d.text((470, 8), "OD  Compact Touch 12/03/2024", fill=(255, 255, 255), font=_fuente(18))
    d.text((6, 40), f"{NOMBRE}   Gain=80dB", fill=(255, 255, 255), font=_fuente(18))
    img.save(ruta, "PNG")
    return ruta


def heidelberg_ir_oct(ruta: Path) -> Path:
    """1264x596: panel IR cuadrado a la izquierda con nombre, nacimiento y fecha abajo."""
    img = _fondo_ruido(1264, 596, 1)
    d = ImageDraw.Draw(img)
    d.text((10, 508), f"{NOMBRE}, 01/02/1950", fill=(255, 255, 255), font=_fuente(16))
    d.text((10, 540), "12/03/2024, OD", fill=(255, 255, 255), font=_fuente(16))
    img.save(ruta, "PNG")
    return ruta


def test_plantillas_de_consultores_son_validas():
    pl = cli._cargar_plantillas(PLANTILLAS)
    for nombre in ("optos-california", "topcon-trc50", "heidelberg-spectralis", "quantel"):
        assert isinstance(pl[nombre], imagen.Equipo)
        assert pl[nombre].por_defecto is not None, f"{nombre} necesita plantilla por defecto"
    assert pl["optos"] is pl["optos-california"]
    assert pl["spectralis"] is pl["heidelberg-spectralis"]


def test_quantel_tapa_nombre_y_fecha(tmp_path):
    equipo = cli._cargar_plantillas(PLANTILLAS)["quantel"]
    r = imagen.anonimizar(quantel_compact_touch(tmp_path / "eco.png"), "ecografia", equipo)
    arr = np.array(r.imagen)
    assert arr[:65].max() == 0
    assert not r.zonas_texto
    assert not any("no medido" in a for a in r.avisos)


def test_heidelberg_tapa_texto_del_panel_ir_sin_tocar_el_corte(tmp_path):
    equipo = cli._cargar_plantillas(PLANTILLAS)["heidelberg-spectralis"]
    r = imagen.anonimizar(heidelberg_ir_oct(tmp_path / "oct.png"), "oct", equipo)
    arr = np.array(r.imagen)
    assert arr[495:, :596].max() == 0, "texto del panel IR tapado"
    assert arr[300, 900].sum() > 0, "el corte de OCT se conserva"
    assert not r.zonas_texto


def test_formato_no_medido_usa_por_defecto_y_avisa(tmp_path):
    equipo = cli._cargar_plantillas(PLANTILLAS)["quantel"]
    ruta = tmp_path / "eco.png"
    _fondo_ruido(800, 600).save(ruta)
    r = imagen.anonimizar(ruta, "ecografia", equipo)
    assert any("800x600 no medido" in a for a in r.avisos)
    assert np.array(r.imagen)[: int(0.12 * 600)].max() == 0


def test_detector_ve_texto_de_color_y_no_la_retina_roja():
    arr = np.zeros((400, 900, 3), dtype=np.uint8)
    img = Image.fromarray(arr)
    d = ImageDraw.Draw(img)
    d.text((10, 10), TEXTO, fill=(240, 230, 140), font=_fuente(24))  # amarillo pálido, como Optos
    # "letras" rojo saturado, como reflejos o vasos sobre la retina: no son texto
    d.text((10, 300), TEXTO, fill=(255, 60, 20), font=_fuente(24))
    zonas = imagen.detectar_texto(np.array(img))
    assert any(y0 < 60 for _, y0, _, _ in zonas)
    assert not any(y0 > 250 for _, y0, _, _ in zonas)


def test_rectangulo_invalido_se_rechaza(tmp_path):
    ruta = tmp_path / "p.json"
    ruta.write_text('{"x": {"variantes": [{"tamanos": [[10, 10]], "rectangulos": [[0.5, 0, 0.2, 1]]}]}}')
    with pytest.raises(ValueError):
        cli._cargar_plantillas(ruta)
