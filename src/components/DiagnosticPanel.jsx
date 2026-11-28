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
    title = 'Error al consultar "public.personas"';
    message = "Supabase devolvió un error al leer la tabla. Revisa la policy RLS de SELECT en public.personas y los permisos del rol de la publishable key.";
    details = describeError(error);
  } else if (photoCount === 0 && isComplete) {
    title = "La tabla personas no contiene registros visibles";
    message = "La consulta terminó sin error, pero devolvió 0 filas. Revisa que existan registros y que la policy RLS de SELECT permita leer public.personas.";
  } else if (realtimeStatus === "error") {
    title = "Realtime no está conectado";
    message = "El dashboard sigue disponible al actualizar manualmente, pero no recibirá cambios en vivo. Revisa que public.personas esté en la publicación Realtime.";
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
      <p className="mb-2 font-mono text-[9px] font-bold uppercase tracking-[0.24em] opacity-70">Diagnostics // Personas Link</p>
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 opacity-85">{message}</p>
      {details && <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-[#ffffff]/[0.08] bg-[#070a08] p-3 font-mono text-xs text-[#d9c5b7]">{details}</pre>}
      <p className="mt-3 text-xs opacity-70">
        Revisa la policy RLS de <code>SELECT</code> sobre <code>public.personas</code> y la publicación Realtime de esa tabla.
      </p>
    </section>
  );
}
