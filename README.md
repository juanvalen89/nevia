# Nevia

Plataforma de triage de lesiones pigmentadas del fondo de ojo para el oftalmólogo general.
**Herramienta de apoyo: no emite diagnósticos ni reemplaza el juicio clínico.**

## Estructura

- `packages/motor`: motor clínico determinístico y versionado (TFSOM-DIM de Shields 2019 + MOLES de Damato). Sin dependencias, con pruebas.
- `apps/web`: aplicación Next.js (login con segundo factor, casos, imágenes, formulario clínico con fichas didácticas, resultado, informe PDF, hoja para el paciente, administración y auditoría).

## Desarrollo local

Requisitos: Node 22 y PostgreSQL 16.

```bash
npm install
cp apps/web/.env.example apps/web/.env   # completar DATABASE_URL
cd apps/web
npx prisma migrate dev
ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_NOMBRE="..." ADMIN_MATRICULA=... npx tsx scripts/crear-admin.mts
npm run dev
```

Pruebas del motor: `npm test -w @nevia/motor`.

## Principios

- Un dato no evaluado nunca se toma como ausente ni baja el riesgo.
- Cada evaluación guarda los datos, la versión del protocolo y la explicación del resultado.
- No se guardan nombre, DNI ni datos de contacto del paciente; las imágenes se guardan sin metadatos.
- El análisis automático de imágenes (Fase 2) quedará como módulo experimental separado del motor.
