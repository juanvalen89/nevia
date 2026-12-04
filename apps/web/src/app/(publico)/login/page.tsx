import Link from "next/link";
import { iniciarSesion } from "@/app/acciones/auth";
import { FormularioSimple } from "@/components/FormularioSimple";

export default function Login() {
  return (
    <div className="tarjeta">
      <h1 className="titulo mb-1">Ingresar</h1>
      <p className="subtitulo mb-6">Acceso exclusivo para médicos con matrícula verificada.</p>
      <FormularioSimple accion={iniciarSesion} boton="Ingresar">
        <div><label className="etiqueta" htmlFor="email">Email</label><input className="campo" id="email" name="email" type="email" autoComplete="email" required /></div>
        <div><label className="etiqueta" htmlFor="password">Contraseña</label><input className="campo" id="password" name="password" type="password" autoComplete="current-password" required /></div>
      </FormularioSimple>
      <p className="mt-6 text-center text-sm text-slate-500">¿No tenés cuenta? <Link className="font-medium text-petroleo-600 hover:underline" href="/registro">Registrate</Link></p>
    </div>
  );
}
