"""Hoja de revisión: una página local para aprobar imagen por imagen."""

from __future__ import annotations

import html
import json
from pathlib import Path

PLANTILLA = """<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<title>Nevia · revisión de anonimización</title>
<style>
 body{font-family:system-ui,sans-serif;margin:24px;color:#1a1a1a;background:#fafafa}
 h1{font-size:20px;margin:0 0 4px} p{margin:4px 0 16px;color:#444;max-width:70ch}
 .barra{position:sticky;top:0;background:#fafafa;padding:8px 0;border-bottom:1px solid #ddd;margin-bottom:16px;display:flex;gap:12px;align-items:center}
 button{font:inherit;padding:6px 12px;border:1px solid #888;border-radius:6px;background:#fff;cursor:pointer}
 button.principal{background:#1d4ed8;color:#fff;border-color:#1d4ed8}
 .grilla{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px}
 .tarjeta{background:#fff;border:1px solid #ddd;border-radius:8px;padding:8px}
 .tarjeta.aviso{border-color:#d97706;border-width:2px}
 .marco{position:relative;background:#000}
 .marco img{display:block;width:100%;height:auto}
 .zona{position:absolute;border:2px solid #f43f5e}
 .meta{font-size:12px;color:#555;margin:6px 0}
 ul{margin:4px 0;padding-left:18px;font-size:12px;color:#92400e}
 label{display:flex;gap:6px;align-items:center;font-size:14px}
</style></head><body>
<h1>Revisión de anonimización</h1>
<p>Abrí cada imagen en tamaño completo (clic) y buscá nombre, HC, fecha, DNI o cualquier dato del
paciente, también dentro de la imagen. Marcá como aprobada solo la que esté limpia. Las que tienen
borde naranja tienen avisos automáticos, pero <b>todas</b> se revisan: la detección automática puede fallar.
Al terminar, descargá <code>revision.csv</code> y pasalo al comando <code>cerrar</code>.</p>
<div class="barra"><span id="contador"></span>
<button class="principal" onclick="descargar()">Descargar revision.csv</button></div>
<div class="grilla" id="grilla"></div>
<script>
const ITEMS = __ITEMS__;
const grilla = document.getElementById('grilla');
function contar(){const n=document.querySelectorAll('input[type=checkbox]:checked').length;
 document.getElementById('contador').textContent = n + ' de ' + ITEMS.length + ' aprobadas';}
for (const it of ITEMS){
 const t=document.createElement('div'); t.className='tarjeta'+(it.avisos.length?' aviso':'');
 const zonas=it.zonas.map(z=>`<div class="zona" style="left:${z[0]/it.ancho*100}%;top:${z[1]/it.alto*100}%;width:${(z[2]-z[0])/it.ancho*100}%;height:${(z[3]-z[1])/it.alto*100}%"></div>`).join('');
 t.innerHTML=`<a class="marco" href="imagenes/${it.id}.png" target="_blank" style="display:block"><img loading="lazy" src="imagenes/${it.id}.png" alt="">${zonas}</a>
 <div class="meta">${it.id} · ${it.tipo} · ${it.ojo}</div>
 ${it.avisos.length?'<ul>'+it.avisos.map(a=>'<li>'+a+'</li>').join('')+'</ul>':''}
 <label><input type="checkbox" data-id="${it.id}" onchange="contar()"> Aprobada, sin datos del paciente</label>`;
 grilla.appendChild(t);}
contar();
function descargar(){
 const filas=['id_imagen,aprobada'];
 document.querySelectorAll('input[type=checkbox]').forEach(c=>filas.push(c.dataset.id+','+(c.checked?'si':'no')));
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([filas.join('\\n')+'\\n'],{type:'text/csv'}));
 a.download='revision.csv'; a.click();}
</script></body></html>
"""


def escribir(destino: Path, items: list[dict]) -> None:
    seguros = [
        {
            "id": it["id_imagen"],
            "tipo": html.escape(it["tipo"]),
            "ojo": it["ojo"],
            "ancho": it["ancho"],
            "alto": it["alto"],
            "avisos": [html.escape(a) for a in it["avisos"]],
            "zonas": it["zonas"],
        }
        for it in items
    ]
    datos = json.dumps(seguros, ensure_ascii=False).replace("</", "<\\/")
    destino.write_text(PLANTILLA.replace("__ITEMS__", datos), encoding="utf-8")
