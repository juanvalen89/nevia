# Anonimización de imágenes (experimental)

Prepara imágenes de fondo de ojo, autofluorescencia, OCT y ecografía para investigación o para
entrenar un modelo, sin datos que identifiquen al paciente. Corre en una computadora del consultorio;
las imágenes no salen de ahí hasta que una persona las aprueba.

## Qué hace con cada imagen

1. **Se queda solo con los píxeles.** Lee JPG, PNG, TIFF, WebP, BMP o DICOM de un cuadro y lo vuelve a
   guardar como PNG nuevo. Se pierden EXIF, XMP, ICC, comentarios y todas las etiquetas DICOM
   (nombre, ID, fecha de nacimiento, institución, etc.).
2. **Tapa las zonas fijas del equipo.** Con una plantilla por equipo (`plantillas.ejemplo.json`) se
   ponen en negro los rectángulos donde ese equipo imprime nombre, fecha o HC.
3. **Borra todo lo que está afuera del círculo** en retinografías y autofluorescencias. Ahí suelen
   estar los textos. En campo amplio (el fondo ocupa todo el cuadro) no se puede, y lo avisa.
4. **Busca texto que haya quedado** con una heurística (renglones de manchas con forma de letra) y lo
   marca en rojo en la hoja de revisión.
5. **Renombra** cada archivo con un seudónimo; el nombre original nunca se copia.

Los datos de la planilla también se reducen:

| Entrada | Salida |
| --- | --- |
| HC | `id_paciente`: seudónimo HMAC (`P-…`). Misma HC, mismo seudónimo; sin la clave no se puede revertir. |
| Fecha del estudio | `fecha_desplazada`: corrida a un año ficticio (2126-2136) con un desplazamiento propio de cada paciente. Los intervalos entre estudios del mismo paciente quedan exactos. |
| Edad | `edad_rango`: década (`60-69`); 90 o más agrupados. |
| Ojo, tipo, equipo | Igual. |
| Cualquier otra columna | Se descarta (nombre, observaciones, diagnóstico escrito a mano…). |

**Toda imagen pasa por una persona.** Las comprobaciones automáticas ordenan la revisión, no la
reemplazan: un texto chico sobre la retina, un tatuaje de fecha con poco contraste o un formato
raro pueden pasar sin aviso.

## Cómo se usa

```bash
cd ia/anonimizacion
python -m venv .venv && . .venv/bin/activate
pip install '.[dicom]'

# 1. Una sola vez: la clave del consultorio. Guardala FUERA del repo y con copia de resguardo.
nevia-anon clave --salida ~/nevia-privado/clave.hex

# 2. Por cada lote: una planilla CSV (coma o punto y coma) con
#    archivo, hc, ojo, fecha, tipo  [, equipo, edad]
nevia-anon procesar --manifiesto ~/exportacion/manifiesto.csv \
  --clave ~/nevia-privado/clave.hex --plantillas plantillas.json \
  --salida ~/nevia-privado/lote-2026-12

# 3. Abrir lote-2026-12/revision.html, revisar cada imagen, marcar las limpias
#    y descargar revision.csv.

# 4. Pasar al dataset solo las aprobadas (se puede repetir con lotes nuevos).
nevia-anon cerrar --lote ~/nevia-privado/lote-2026-12 \
  --revision ~/Descargas/revision.csv --dataset ~/nevia-dataset
```

`tipo` es uno de `retinografia`, `autofluorescencia`, `oct`, `ecografia`, `otro` (acepta tildes).
`ojo` acepta `OD`/`OI`, `derecho`/`izquierdo`. `fecha` acepta `AAAA-MM-DD` o `DD/MM/AAAA`.
El programa se niega a escribir lotes o datasets dentro de un repositorio git.

## La clave

- Con la misma clave, la misma HC da el mismo `id_paciente` en todos los lotes. Así se suman casos
  y, más adelante, los diagnósticos de la app de seguimiento.
- `nevia-anon seudonimo --clave … 12345` muestra el seudónimo de una HC, para unir etiquetas.
- Si se pierde, los lotes nuevos no van a coincidir con los viejos. Si se filtra, hay que generar
  otra y rehacer el dataset.

## Cómo se suman los diagnósticos después

El dataset sale sin etiquetas. Cuando la app de seguimiento esté lista, se exporta de ahí
`hc, ojo, fecha, …` con el diagnóstico o la evolución, se pasa por los mismos seudónimos y fechas
desplazadas, y se une por `id_paciente` + `ojo` + `fecha_desplazada`. Ese paso todavía no está
programado: depende de qué campos guarde la otra app.

## Pendiente antes de usarlo con pacientes reales

- **Plantillas de cada equipo del consultorio.** Las de `plantillas.ejemplo.json` son inventadas;
  hay que medirlas con una imagen real de cada equipo y modo de exportación.
- **Calibrar la detección de texto** con imágenes reales: los umbrales actuales salieron de imágenes
  sintéticas.
- DICOM de varios cuadros (volúmenes OCT, videos) todavía no está soportado: los rechaza.
- Fotos externas o de cara: fuera de alcance, no usar.
- Confirmar que el consentimiento cubre uso en investigación / entrenamiento de IA, y el aval del
  comité de ética si se va a publicar.

## Pruebas

```bash
pip install '.[test]' && python -m pytest -q tests
```

Las pruebas usan imágenes sintéticas con nombre, HC y fecha impresos y en EXIF/DICOM, y verifican
que ninguno de esos datos aparezca en ningún archivo de salida.
