import QRCode from "qrcode";
import { confirmarTotp, prepararTotp } from "@/app/acciones/auth";
import { sesionActual, uriTotp } from "@/lib/auth";
import { FormularioSimple } from "@/components/FormularioSimple";
import { redirect } from "next/navigation";

export default async function ConfigurarSegundoFactor() {
  const s = await sesionActual();
  if (!s) redirect("/login");
  const secreto = await prepararTotp();
  const qr = await QRCode.toDataURL(uriTotp(s.usuario.email, secreto), { margin: 1, width: 220 });
  return (
    <div className="tarjeta">
      <h1 className="titulo mb-1">Activá el segundo factor</h1>
      <p className="subtitulo mb-6">Es obligatorio para proteger los datos de salud. Escaneá el código con Google Authenticator, Microsoft Authenticator o similar.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} alt="Código QR para la aplicación de autenticación" className="mx-auto mb-3 rounded-lg border border-slate-200" width={220} height={220} />
      <p className="mb-6 break-all text-center font-mono text-xs text-slate-500">{secreto}</p>
      <FormularioSimple accion={confirmarTotp} boton="Confirmar">
        <input className="campo text-center text-2xl tracking-[0.5em]" name="codigo" inputMode="numeric" maxLength={6} required aria-label="Código" />
      </FormularioSimple>
    </div>
  );
}
