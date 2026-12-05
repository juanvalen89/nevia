# Anonimización de imágenes (experimental)

Prepara imágenes de fondo de ojo, autofluorescencia, OCT y ecografía para investigación o para
entrenar un modelo, sin datos que identifiquen al paciente. Corre en una computadora del consultorio;
las imágenes no salen de ahí hasta que una persona las aprueba.

## Qué hace con cada imagen

1. **Se queda solo con los píxeles.** Lee JPG, PNG, TIFF, WebP, BMP o DICOM de un cuadro y lo vuelve a
   guardar como PNG nuevo. Se pierden EXIF, XMP, ICC, comentarios y todas las etiquetas DICOM
   (nombre, ID, fecha de nacimiento, institución, etc.).
2. **Tapa las zonas fijas del equipo.** Con la plantilla del equipo (`plantillas.consultores.json`) se
   ponen en negro los rectángulos donde ese equipo imprime nombre, fecha o HC. Cada equipo tiene una
   variante por tamaño de exportación; si llega un tamaño que no se midió, se aplica una plantilla
   general y la imagen sale con aviso.
3. **Borra todo lo que está afuera del círculo** en retinografías y autofluorescencias. Ahí suelen
   estar los textos. En campo amplio (el fondo ocupa todo el cuadro) no se puede, y lo avisa.
4. **Busca texto que haya quedado** con una heurística (renglones de 5 o más manchas con forma de
   letra, claras en los tres canales u oscuras) y lo marca en rojo en la hoja de revisión.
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
  --clave ~/nevia-privado/clave.hex --plantillas plantillas.consultores.json \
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

## Equipos de Consultores

`plantillas.consultores.json` se midió en diciembre de 2026 sobre imágenes reales del consultorio
(con OCR local en la computadora del consultorio; ninguna imagen salió de ahí ni está en este
repositorio). En la columna `equipo` del manifiesto va el nombre o un alias:

| Equipo | `equipo` | Dónde imprime datos | Qué se hace |
| --- | --- | --- | --- |
| Optos California | `optos-california`, `optos` | Exportación color con recuadro (3997x3989): apellido, nombre, fecha de nacimiento, modo, fecha y hora arriba a la izquierda; modelo y fecha arriba a la derecha; datos de captura en las esquinas de abajo. El texto es de color, no blanco. Las exportaciones en gris (3900x3072, 3600x2700) no traen texto. | Se tapan las 4 esquinas. No se usa el círculo: el campo amplio llena el cuadro. |
| Topcon TRC-50 (RX50) | `topcon-trc50`, `topcon` | No se encontró texto impreso en 2576x1934, 2588x1958, 1616x1216, 1392x1040, 1388x1038 ni 1320x1032. | Todo lo de afuera del círculo queda en negro. |
| Heidelberg Spectralis | `heidelberg-spectralis`, `spectralis`, `oct` | IR + cortes (alto 596, 1242 o 2275): apellido, nombre, fecha de nacimiento o N.º de paciente, fecha y ojo abajo a la izquierda del panel IR. Captura de Heyex 2 (1596x1030, 1596x990): nombre y ojo en la barra de arriba. Hoja de informe (948x937, 948x933): paciente, nacimiento, sexo, fecha, operador, diagnóstico. | Franja de abajo del panel IR (se mide en función del alto, porque el ancho cambia con la cantidad de cortes); barras de arriba y abajo en capturas e informes. |
| Quantel Medical | `quantel`, `ecografo` | Compact Touch (1024x768) y Aviso (1280x959): fecha en el primer renglón y nombre del paciente con las ganancias en el segundo. | Se tapan los dos renglones de arriba y los datos de sonda de abajo a la izquierda. |

Además, los **nombres de archivo** de las carpetas traen apellido, nombre y HC: el programa nunca los
copia (cada imagen sale con un seudónimo).

Lo que se sabe que la plantilla no cubre y queda para la revisión humana:

- **Heyex 2, vista de evolución**: imprime la fecha de cada estudio sobre las miniaturas, en una
  posición que cambia. El detector la marca; esas imágenes conviene descartarlas.
- En los JPG de 1024x768 conviven ecografías Quantel y capturas de OCT: el tamaño no alcanza para
  saber el equipo, por eso la columna `equipo` del manifiesto es obligatoria en la práctica.
- Retinografías oscuras (angiografía, ICG) de Topcon: el círculo se calcula por brillo y en
  imágenes muy oscuras puede recortar algo de periferia. No deja texto, pero se pierde imagen.
- El detector todavía da falsas alarmas en el moteado del OCT y en algún cruce de vasos: ordena la
  revisión, no la reemplaza.

## Pendiente antes de usarlo con pacientes reales

- **Formatos que no estaban en las carpetas revisadas** (otros modos de exportación, DICOM directo
  de los equipos): salen con aviso de "formato no medido"; si se vuelven frecuentes, medirlos y
  agregarlos a `plantillas.consultores.json`.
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
