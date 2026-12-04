import { verificarCodigo } from "@/app/acciones/auth";
import { FormularioSimple } from "@/components/FormularioSimple";

export default function Codigo() {
  return (
    <div className="tarjeta">
      <h1 className="titulo mb-1">Código de verificación</h1>
      <p className="subtitulo mb-6">Ingresá el código de 6 dígitos de tu aplicación de autenticación.</p>
      <FormularioSimple accion={verificarCodigo} boton="Verificar">
        <input className="campo text-center text-2xl tracking-[0.5em]" name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus aria-label="Código" />
      </FormularioSimple>
    </div>
  );
}
