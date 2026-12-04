import Link from "next/link";
import { registrar } from "@/app/acciones/auth";
import { FormularioSimple } from "@/components/FormularioSimple";

export default function Registro() {
  return (
    <div className="tarjeta">
      <h1 className="titulo mb-1">Crear cuenta</h1>
      <p className="subtitulo mb-6">Un administrador verifica la matrícula antes de activar el acceso.</p>
      <FormularioSimple accion={registrar} boton="Crear cuenta">
        <div><label className="etiqueta" htmlFor="nombre">Nombre y apellido</label><input className="campo" id="nombre" name="nombre" required /></div>
        <div><label className="etiqueta" htmlFor="matricula">Matrícula</label><input className="campo" id="matricula" name="matricula" required /></div>
        <div><label className="etiqueta" htmlFor="email">Email profesional</label><input className="campo" id="email" name="email" type="email" required /></div>
        <div><label className="etiqueta" htmlFor="password">Contraseña (mínimo 12 caracteres)</label><input className="campo" id="password" name="password" type="password" minLength={12} autoComplete="new-password" required /></div>
      </FormularioSimple>
      <p className="mt-6 text-center text-sm text-slate-500">¿Ya tenés cuenta? <Link className="font-medium text-petroleo-600 hover:underline" href="/login">Ingresá</Link></p>
    </div>
  );
}
