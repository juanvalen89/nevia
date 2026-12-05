# ia/ — módulos experimentales de Nevia

Todo lo que está en esta carpeta es **experimental y de investigación**. Está separado del motor
clínico (`packages/motor`) y de la app web: no lo importan, no cambia ningún resultado del triage y
nada de lo que produce se presenta como diagnóstico.

| Módulo | Qué hace |
| --- | --- |
| [`anonimizacion/`](anonimizacion/) | Anonimiza imágenes oculares para armar un dataset de investigación o entrenamiento. |

**Nunca** se suben imágenes de pacientes, claves ni datasets a este repositorio (ver `.gitignore`).
