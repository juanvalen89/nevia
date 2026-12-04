import { aceptarTerminos } from "@/app/acciones/auth";

export default function Terminos() {
  return (
    <div className="tarjeta">
      <h1 className="titulo mb-4">Términos de uso</h1>
      <ul className="mb-6 list-disc space-y-2 pl-5 text-sm text-slate-700">
        <li>Nevia es una herramienta de apoyo educativo y de estructuración del riesgo de lesiones pigmentadas coroideas, basada en criterios clínicos publicados (TFSOM-DIM y MOLES).</li>
        <li>El resultado <strong>no es un diagnóstico</strong> y no reemplaza el juicio clínico ni la evaluación presencial por un especialista en oncología ocular.</li>
        <li>El protocolo está en etapa de validación clínica. Los plazos sugeridos son orientativos.</li>
        <li>Solo cargue datos de pacientes que hayan dado su consentimiento. No cargue nombre, DNI ni otros datos identificatorios: el paciente se identifica por el número de historia clínica de su consultorio.</li>
        <li>Nevia es desarrollada por Consultores Oftalmológicos, que figura como centro de referencia sugerido. Usted puede derivar al centro que considere adecuado.</li>
        <li>Todos los accesos y modificaciones quedan registrados.</li>
      </ul>
      <form action={aceptarTerminos}><button className="btn-primario w-full">Acepto los términos</button></form>
    </div>
  );
}
