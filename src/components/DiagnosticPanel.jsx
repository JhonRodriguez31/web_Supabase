import { storageBucket } from "../lib/supabaseClient.js";

function describeError(error) {
  return JSON.stringify({
    name: error.name,
    message: error.message,
    status: error.status,
    statusCode: error.statusCode,
    code: error.code,
    details: error.details,
    hint: error.hint,
  }, null, 2);
}

export default function DiagnosticPanel({ error, photoCount, isComplete, realtimeStatus }) {
  let title = "";
  let message = "";
  let details = "";

  if (error) {
    title = `Error al listar el bucket "${storageBucket}"`;
    message = "Supabase Storage devolvió un error en list(). Revisa las Policies con SELECT en storage.objects y los permisos del rol que usa la publishable key.";
    details = describeError(error);
  } else if (photoCount === 0 && isComplete) {
    title = "No se encontraron archivos de imagen";
    message = "list() terminó sin error, pero no encontró .jpg, .jpeg, .png o .webp. Revisa el nombre del bucket, sus Policies de SELECT y la ubicación de los archivos.";
  } else if (realtimeStatus === "error") {
    title = "Realtime no está conectado";
    message = "La galería sigue disponible al actualizar manualmente, pero no recibirá cambios en vivo. Revisa la configuración de Realtime para storage.objects y sus permisos.";
  }

  if (!title) {
    return null;
  }

  return (
    <section className={`mb-6 rounded-xl border p-5 text-sm ${
      error
        ? "border-[#713b36] bg-[#180d0c] text-[#ffd4ca]"
        : "border-[#725923] bg-[#171307] text-[#eedda8]"
    }`} role="status">
      <p className="mb-2 font-mono text-[9px] font-bold uppercase tracking-[0.24em] opacity-70">Diagnostics // Storage Link</p>
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 opacity-85">{message}</p>
      {details && <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-[#ffffff]/[0.08] bg-[#070a08] p-3 font-mono text-xs text-[#d9c5b7]">{details}</pre>}
      <p className="mt-3 text-xs opacity-70">
        Revisa las Policies (SELECT en <code>storage.objects</code>) y habilita Realtime para la tabla <code>storage.objects</code> si no llegan eventos.
      </p>
    </section>
  );
}
