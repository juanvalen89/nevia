-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('MEDICO', 'ADMIN');

-- CreateEnum
CREATE TYPE "Ojo" AS ENUM ('OD', 'OI');

-- CreateEnum
CREATE TYPE "EstadoEvaluacion" AS ENUM ('BORRADOR', 'COMPLETA');

-- CreateEnum
CREATE TYPE "NivelRiesgo" AS ENUM ('ALTO', 'INTERMEDIO', 'BAJO', 'INSUFICIENTE');

-- CreateEnum
CREATE TYPE "TipoImagen" AS ENUM ('RETINOGRAFIA', 'ECOGRAFIA', 'OCT', 'AUTOFLUORESCENCIA', 'OTRO');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "matricula" TEXT NOT NULL,
    "rol" "Rol" NOT NULL DEFAULT 'MEDICO',
    "passwordHash" TEXT NOT NULL,
    "totpSecret" TEXT,
    "totpActivo" BOOLEAN NOT NULL DEFAULT false,
    "activo" BOOLEAN NOT NULL DEFAULT false,
    "aceptoTerminos" TIMESTAMP(3),
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sesion" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "segundoFactor" BOOLEAN NOT NULL DEFAULT false,
    "expira" TIMESTAMP(3) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sesion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Paciente" (
    "id" TEXT NOT NULL,
    "historiaClinica" TEXT NOT NULL,
    "edad" INTEGER,
    "sexo" TEXT,
    "medicoId" TEXT NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Paciente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lesion" (
    "id" TEXT NOT NULL,
    "pacienteId" TEXT NOT NULL,
    "ojo" "Ojo" NOT NULL,
    "localizacion" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Lesion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evaluacion" (
    "id" TEXT NOT NULL,
    "lesionId" TEXT NOT NULL,
    "medicoId" TEXT NOT NULL,
    "fechaExamen" TIMESTAMP(3) NOT NULL,
    "estado" "EstadoEvaluacion" NOT NULL DEFAULT 'BORRADOR',
    "consentimiento" BOOLEAN NOT NULL DEFAULT false,
    "agudezaVisual" TEXT,
    "datos" JSONB,
    "resultado" JSONB,
    "nivel" "NivelRiesgo",
    "protocoloVersion" TEXT,
    "conductaConfirmada" BOOLEAN,
    "conductaMedico" TEXT,
    "motivoDiferencia" TEXT,
    "derivadoEn" TIMESTAMP(3),
    "centroDerivacion" TEXT,
    "proximoControl" TIMESTAMP(3),
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Evaluacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Imagen" (
    "id" TEXT NOT NULL,
    "evaluacionId" TEXT NOT NULL,
    "tipo" "TipoImagen" NOT NULL,
    "clave" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "bytes" INTEGER NOT NULL,
    "ancho" INTEGER,
    "alto" INTEGER,
    "calidad" JSONB,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Imagen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Auditoria" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT,
    "accion" TEXT NOT NULL,
    "entidad" TEXT,
    "entidadId" TEXT,
    "detalle" JSONB,
    "ip" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Auditoria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE INDEX "Sesion_usuarioId_idx" ON "Sesion"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "Paciente_medicoId_historiaClinica_key" ON "Paciente"("medicoId", "historiaClinica");

-- CreateIndex
CREATE INDEX "Evaluacion_medicoId_estado_idx" ON "Evaluacion"("medicoId", "estado");

-- CreateIndex
CREATE INDEX "Evaluacion_nivel_idx" ON "Evaluacion"("nivel");

-- CreateIndex
CREATE UNIQUE INDEX "Imagen_clave_key" ON "Imagen"("clave");

-- CreateIndex
CREATE INDEX "Auditoria_entidad_entidadId_idx" ON "Auditoria"("entidad", "entidadId");

-- CreateIndex
CREATE INDEX "Auditoria_creadoEn_idx" ON "Auditoria"("creadoEn");

-- AddForeignKey
ALTER TABLE "Sesion" ADD CONSTRAINT "Sesion_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Paciente" ADD CONSTRAINT "Paciente_medicoId_fkey" FOREIGN KEY ("medicoId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lesion" ADD CONSTRAINT "Lesion_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "Paciente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evaluacion" ADD CONSTRAINT "Evaluacion_lesionId_fkey" FOREIGN KEY ("lesionId") REFERENCES "Lesion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evaluacion" ADD CONSTRAINT "Evaluacion_medicoId_fkey" FOREIGN KEY ("medicoId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Imagen" ADD CONSTRAINT "Imagen_evaluacionId_fkey" FOREIGN KEY ("evaluacionId") REFERENCES "Evaluacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Auditoria" ADD CONSTRAINT "Auditoria_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
