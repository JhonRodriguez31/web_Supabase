import { useEffect, useMemo, useState } from "react";
import { biomedSupabase as sb, biomedConfigError } from "../lib/biomedClient.js";

// Solo consulta las tablas existentes. La base de datos DEBE restringir sus
// filas mediante RLS: una sesion anonima no implica permiso para ver pacientes.
const SESSION_FIELDS = [
  "sesion_id", "persona_id", "device_id", "iniciada_en", "finalizada_en",
  "consentimiento_mediciones", "origen",
].join(",");
const SAMPLE_FIELDS = [
  "sesion_id", "indice", "capturada_en", "bpm", "calidad", "rojo", "ir",
  "ac_dc_pct", "correlacion", "ax_g", "ay_g", "az_g",
  "gx_dps", "gy_dps", "gz_dps",
].join(",");
const GOOD_QUALITY = new Set(["BUENA", "REGULAR"]);
const QUALITY_CLASSES = {
  BUENA: "text-[#75e892] border-[#28603a] bg-[#0b1a10]",
  REGULAR: "text-amber-200 border-amber-800/70 bg-amber-950/30",
  BAJA: "text-[#ffaaa0] border-[#713b36] bg-[#180d0c]",
};

// Acceso administrativo con Supabase Auth. Una cuenta permanente puede iniciar
// sesion desde cualquier navegador; el permiso real lo comprueban las policies RLS.
// Nunca guardar contrasenas en .env VITE_*, localStorage ni en el codigo fuente.
function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function signIn(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { error: authError } = await sb.auth.signInWithPassword({
        email: email.trim(), password,
      });
      if (authError) throw authError;
      setPassword("");
      // onAuthStateChange del historial detecta la sesion y carga los datos.
    } catch (e) {
      setError(e?.message || "No se pudo iniciar sesion.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-[#315b3b] bg-[#09160e] p-4">
      <h4 className="font-semibold text-[#d7eadb]">Acceso al historial: administrador</h4>
      <p className="mt-1 text-xs text-[#a9c6b1]">
        Solo la cuenta administradora autorizada en Supabase puede consultar
        el historial de todas las personas. La sesion queda guardada en este navegador.
      </p>
      <form onSubmit={signIn} className="mt-4 grid gap-3">
        <label className="text-xs text-[#b6d6bf]">
          Correo del administrador
          <input type="email" autoComplete="username" required value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="tech-input mt-1 block w-full rounded-lg px-3 py-2.5 text-sm"
            placeholder="administrador@ejemplo.com" />
        </label>
        <label className="text-xs text-[#b6d6bf]">
          Contrasena
          <input type="password" autoComplete="current-password" required value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="tech-input mt-1 block w-full rounded-lg px-3 py-2.5 text-sm" />
        </label>
        <button type="submit" disabled={loading}
          className="rounded-lg bg-[#39ff14] px-4 py-2.5 text-sm font-semibold text-[#061008] disabled:opacity-50">
          {loading ? "Validando acceso..." : "Ingresar y ver mediciones"}
        </button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-[#ffaaaa]">{error}</p>}
    </div>
  );
}

function numberOrNull(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function pretty(value, decimals = 2) {
  const n = numberOrNull(value);
  return n === null ? "—" : n.toFixed(decimals);
}
function average(numbers) {
  const valid = numbers.map(numberOrNull).filter((n) => n !== null);
  return valid.length ? valid.reduce((sum, n) => sum + n, 0) / valid.length : null;
}
function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.valueOf()) ? "—" : d.toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });
}
function formatTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.valueOf()) ? "—" : d.toLocaleTimeString("es-PE", { hour12: false });
}
function duration(session, sampleCount) {
  const start = new Date(session.iniciada_en).getTime();
  const end = new Date(session.finalizada_en).getTime();
  return Number.isFinite(start) && Number.isFinite(end) && end >= start
    ? `${Math.round((end - start) / 1000)} s`
    : `${sampleCount} muestras`;
}
function qualityBadge(quality) {
  return QUALITY_CLASSES[quality] || "text-[#a2bda8] border-[#315b3b] bg-[#0b1510]";
}
function Stat({ label, value, description }) {
  return (
    <div className="rounded-xl border border-[#1d3a28] bg-[#07120d] p-3 sm:p-4">
      <p className="text-xs text-[#82ac91]">{label}</p>
      <p className="mt-1 text-xl font-semibold text-[#e2f1e7] sm:text-2xl">{value}</p>
      {description && <p className="mt-1 text-[11px] text-[#7d9683]">{description}</p>}
    </div>
  );
}

// Dibuja segmentos separados para no inventar un BPM cuando no fue valido.
function PulseChart({ samples }) {
  const values = samples.map((s) => (GOOD_QUALITY.has(s.calidad) && numberOrNull(s.bpm) !== null ? s.bpm : null));
  const valid = values.filter((n) => n !== null);
  if (!valid.length) {
    return (
      <div className="flex min-h-44 items-center justify-center rounded-lg border border-[#23432d] bg-[#07120d] p-5 text-center text-sm text-[#94ae9b]">
        No hay BPM validos en esta sesion. Se conservan las lecturas crudas y los datos de movimiento.
      </div>
    );
  }
  const width = 760;
  const height = 220;
  const left = 44;
  const right = 16;
  const top = 18;
  const bottom = 34;
  const min = Math.max(0, Math.floor((Math.min(...valid) - 8) / 10) * 10);
  const max = Math.max(min + 20, Math.ceil((Math.max(...valid) + 8) / 10) * 10);
  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;
  const x = (index) => left + (index / Math.max(1, samples.length - 1)) * chartWidth;
  const y = (value) => top + ((max - value) / (max - min)) * chartHeight;
  const paths = [];
  let segment = [];
  values.forEach((bpm, index) => {
    if (bpm === null) {
      if (segment.length) paths.push(segment.join(" "));
      segment = [];
    } else {
      segment.push(`${segment.length ? "L" : "M"}${x(index).toFixed(1)},${y(bpm).toFixed(1)}`);
    }
  });
  if (segment.length) paths.push(segment.join(" "));

  return (
    <div className="overflow-hidden rounded-lg border border-[#23432d] bg-[#07120d] p-2">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Grafico de BPM: ${valid.length} lecturas validas de ${samples.length} segundos`} className="w-full">
        {[0, 1, 2, 3, 4].map((i) => {
          const bpm = min + ((max - min) * (4 - i)) / 4;
          const lineY = top + (i * chartHeight) / 4;
          return (
            <g key={i}>
              <line x1={left} y1={lineY} x2={width - right} y2={lineY} stroke="#22432c" strokeDasharray="4 5" />
              <text x={left - 9} y={lineY + 4} textAnchor="end" fontSize="12" fill="#93ad9a">{Math.round(bpm)}</text>
            </g>
          );
        })}
        {paths.map((path, i) => <path key={i} d={path} stroke="#39ff14" strokeWidth="2.7" fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        {values.map((bpm, i) => bpm === null ? null : <circle key={i} cx={x(i)} cy={y(bpm)} r="3" fill="#b1ff8a" />)}
        <text x={left} y={height - 10} fontSize="12" fill="#93ad9a">1 s</text>
        <text x={width - right} y={height - 10} textAnchor="end" fontSize="12" fill="#93ad9a">{samples.length} s</text>
      </svg>
      <p className="px-2 pb-2 text-xs text-[#91ab96]">Solo se grafican BPM con calidad BUENA o REGULAR. Los huecos indican lecturas no validas.</p>
    </div>
  );
}

function MotionSummary({ samples }) {
  const averageAxis = (key) => average(samples.map((s) => s[key]));
  const last = samples.at(-1);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-[#23432d] bg-[#07120d] p-4">
        <p className="font-medium text-[#c8e2cf]">MPU6050 · Aceleracion promedio</p>
        <p className="mt-2 font-mono text-sm text-[#78e594]">X: {pretty(averageAxis("ax_g"), 3)} g</p>
        <p className="font-mono text-sm text-[#78e594]">Y: {pretty(averageAxis("ay_g"), 3)} g</p>
        <p className="font-mono text-sm text-[#78e594]">Z: {pretty(averageAxis("az_g"), 3)} g</p>
      </div>
      <div className="rounded-xl border border-[#23432d] bg-[#07120d] p-4">
        <p className="font-medium text-[#c8e2cf]">MPU6050 · Giroscopio promedio</p>
        <p className="mt-2 font-mono text-sm text-[#78e594]">X: {pretty(averageAxis("gx_dps"), 2)} °/s</p>
        <p className="font-mono text-sm text-[#78e594]">Y: {pretty(averageAxis("gy_dps"), 2)} °/s</p>
        <p className="font-mono text-sm text-[#78e594]">Z: {pretty(averageAxis("gz_dps"), 2)} °/s</p>
      </div>
      {last && <p className="text-xs text-[#86a38e] sm:col-span-2">Ultima lectura de aceleracion: {pretty(last.ax_g)} / {pretty(last.ay_g)} / {pretty(last.az_g)} g.</p>}
    </div>
  );
}

function SamplesTable({ samples }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[#244730]">
      <table className="w-full min-w-[1000px] text-left text-xs">
        <thead className="bg-[#102218] text-[#b6dac1]">
          <tr>
            {["Segundo", "Hora", "BPM", "Calidad", "IR", "Rojo", "AC/DC %", "Correl.", "Aceleracion X / Y / Z (g)", "Giroscopio X / Y / Z (°/s)"].map((col) => (
              <th key={col} className="whitespace-nowrap px-3 py-3 font-semibold">{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {samples.map((s) => (
            <tr key={s.indice} className="border-t border-[#1a3423] text-[#d3e2d7] hover:bg-[#102218]/50">
              <td className="px-3 py-2 font-mono">{s.indice}</td>
              <td className="whitespace-nowrap px-3 py-2">{formatTime(s.capturada_en)}</td>
              <td className="px-3 py-2 font-semibold">{GOOD_QUALITY.has(s.calidad) && numberOrNull(s.bpm) !== null ? s.bpm : "—"}</td>
              <td className="px-3 py-2"><span className={`inline-flex rounded-md border px-2 py-1 text-[10px] ${qualityBadge(s.calidad)}`}>{s.calidad || "—"}</span></td>
              <td className="px-3 py-2 font-mono">{s.ir ?? "—"}</td>
              <td className="px-3 py-2 font-mono">{s.rojo ?? "—"}</td>
              <td className="px-3 py-2 font-mono">{pretty(s.ac_dc_pct, 3)}</td>
              <td className="px-3 py-2 font-mono">{pretty(s.correlacion, 3)}</td>
              <td className="whitespace-nowrap px-3 py-2 font-mono">{[s.ax_g, s.ay_g, s.az_g].map((v) => pretty(v, 3)).join(" / ")}</td>
              <td className="whitespace-nowrap px-3 py-2 font-mono">{[s.gx_dps, s.gy_dps, s.gz_dps].map((v) => pretty(v, 2)).join(" / ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function downloadCsv(samples, personaId, sessionId) {
  const columns = SAMPLE_FIELDS.split(",");
  const csvCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const csv = [columns.join(","), ...samples.map((row) => columns.map((c) => csvCell(row[c])).join(","))].join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${personaId}-${sessionId}-mediciones.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function PersonMeasurements({ personaId, refreshKey = 0 }) {
  const [reload, setReload] = useState(0);
  const [sessions, setSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [samples, setSamples] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [loadingSamples, setLoadingSamples] = useState(false);
  const [sessionsError, setSessionsError] = useState("");
  const [samplesError, setSamplesError] = useState("");
  const [authSession, setAuthSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const canReadHistory = Boolean(authSession?.user && authSession.user.is_anonymous !== true);

  useEffect(() => {
    if (!sb) {
      setAuthError(biomedConfigError || "Falta configurar Supabase.");
      setAuthReady(true);
      return;
    }
    let active = true;
    const { data } = sb.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setAuthSession(nextSession);
      setAuthReady(true);
    });
    sb.auth.getSession().then(({ data: current, error }) => {
      if (!active) return;
      if (error) setAuthError(error.message);
      setAuthSession(current?.session || null);
      setAuthReady(true);
    }).catch((error) => {
      if (!active) return;
      setAuthError(error?.message || "No se pudo consultar la sesion.");
      setAuthReady(true);
    });
    return () => {
      active = false;
      data?.subscription?.unsubscribe();
    };
  }, []);

  async function signOut() {
    setSigningOut(true);
    setAuthError("");
    try {
      const { error } = await sb.auth.signOut();
      if (error) throw error;
    } catch (error) {
      setAuthError(error.message || "No se pudo cerrar sesion.");
    } finally {
      setSigningOut(false);
    }
  }

  useEffect(() => {
    let active = true;
    setLoadingSessions(Boolean(personaId && canReadHistory));
    setSessionsError("");
    setSessions([]);
    setSelectedSessionId(null);
    setSamples([]);
    async function load() {
      try {
        const { data, error } = await sb.from("sesiones_biomedicas")
          .select(SESSION_FIELDS)
          .eq("persona_id", personaId)
          .order("iniciada_en", { ascending: false })
          .limit(50);
        if (error) throw error;
        if (!active) return;
        setSessions(data || []);
        setSelectedSessionId(data?.[0]?.sesion_id || null);
      } catch (e) {
        if (active) setSessionsError(e.message || "No se pudieron consultar las sesiones.");
      } finally {
        if (active) setLoadingSessions(false);
      }
    }
    if (personaId && canReadHistory) void load();
    return () => { active = false; };
  }, [personaId, reload, refreshKey, canReadHistory, authSession?.access_token]);

  const selectedSession = sessions.find((s) => s.sesion_id === selectedSessionId);

  useEffect(() => {
    let active = true;
    setSamples([]);
    setSamplesError("");
    setLoadingSamples(Boolean(selectedSession));
    async function load() {
      try {
        const { data, error } = await sb.from("mediciones_biomedicas")
          .select(SAMPLE_FIELDS)
          .eq("sesion_id", selectedSession.sesion_id)
          .order("indice", { ascending: true })
          .limit(120);
        if (error) throw error;
        if (active) setSamples(data || []);
      } catch (e) {
        if (active) setSamplesError(e.message || "No se pudieron consultar las muestras.");
      } finally {
        if (active) setLoadingSamples(false);
      }
    }
    if (selectedSession) void load();
    return () => { active = false; };
  }, [selectedSession?.sesion_id, reload, refreshKey]);

  const stats = useMemo(() => {
    const valid = samples.filter((s) => GOOD_QUALITY.has(s.calidad) && numberOrNull(s.bpm) !== null).map((s) => s.bpm);
    return {
      avg: average(valid),
      min: valid.length ? Math.min(...valid) : null,
      max: valid.length ? Math.max(...valid) : null,
      validCount: valid.length,
      good: samples.filter((s) => s.calidad === "BUENA").length,
      regular: samples.filter((s) => s.calidad === "REGULAR").length,
      other: samples.filter((s) => !GOOD_QUALITY.has(s.calidad)).length,
    };
  }, [samples]);

  return (
    <section className="tech-panel min-w-0 rounded-xl p-4 sm:p-5" aria-label={`Historial biometrico de ${personaId}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#50bb70]">MAX30102 + MPU6050</p>
          <h3 className="mt-1 text-lg font-semibold text-[#e2f1e7]">Historial biometrico</h3>
          <p className="mt-1 break-all font-mono text-[10px] text-[#86a28e]">{personaId}</p>
        </div>
        <button type="button" onClick={() => setReload((n) => n + 1)} className="tech-outline-button rounded-lg px-3 py-2 text-xs font-semibold">
          Actualizar mediciones
        </button>
      </div>

      {biomedConfigError && <p className="mt-4 rounded-lg border border-red-700 p-3 text-sm text-red-300" role="alert">{biomedConfigError}</p>}
      {authError && <p className="mt-4 rounded-lg border border-red-700 p-3 text-sm text-red-300" role="alert">{authError}</p>}
      {!authReady && <p className="mt-4 text-sm text-[#a9c6b1]">Comprobando sesion...</p>}
      {authReady && !canReadHistory && <AdminLogin />}
      {canReadHistory && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9db9a5]">
          <span>
            Cuenta: <strong className="text-[#d7eadb]">{authSession?.user?.email || "autenticada"}</strong>
          </span>
          <button type="button" disabled={signingOut} onClick={signOut}
            className="tech-outline-button rounded-lg px-3 py-1.5 font-semibold disabled:opacity-50">
            {signingOut ? "Cerrando..." : "Cerrar sesion"}
          </button>
        </div>
      )}
      {canReadHistory && loadingSessions ? <p className="mt-5 text-sm text-[#94ae9b]" role="status">Consultando sesiones en Supabase...</p> : null}
      {canReadHistory && sessionsError && <p className="mt-4 rounded-lg border border-red-700 bg-red-950/20 p-3 text-sm text-red-300" role="alert">No se pudieron leer las sesiones: {sessionsError}. Comprueba los permisos de la cuenta administradora.</p>}
      {canReadHistory && !loadingSessions && !sessionsError && sessions.length === 0 && (
        <p className="mt-5 rounded-lg border border-[#315b3b] p-4 text-sm text-[#a9c6b1]">
          No hay sesiones visibles para esta persona. Si en Supabase ya hay mediciones,
          verifica que este usuario sea el administrador autorizado por la politica RLS.
          No hagas publicas las mediciones para solucionar este caso.
        </p>
      )}
      {selectedSession && (
        <>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className="min-w-0 flex-1 text-xs text-[#a9c6b1]">
              Seleccionar sesion ({sessions.length})
              <select value={selectedSessionId || ""} onChange={(e) => setSelectedSessionId(e.target.value)} className="tech-input mt-1 w-full rounded-lg px-3 py-2.5 text-sm text-[#e2f1e7]">
                {sessions.map((s) => <option key={s.sesion_id} value={s.sesion_id}>{formatDate(s.iniciada_en)} · {s.sesion_id.slice(0, 8)}</option>)}
              </select>
            </label>
            {samples.length > 0 && <button type="button" className="tech-outline-button rounded-lg px-3 py-2.5 text-xs font-semibold" onClick={() => downloadCsv(samples, personaId, selectedSessionId)}>Exportar CSV</button>}
          </div>
          <p className="mt-3 text-xs text-[#88a791]">
            {formatDate(selectedSession.iniciada_en)} · {duration(selectedSession, samples.length)} · {selectedSession.device_id || "Dispositivo no identificado"}
          </p>
          {loadingSamples ? <p className="mt-5 text-sm text-[#94ae9b]" role="status">Cargando lecturas por segundo...</p> : null}
          {samplesError && <p className="mt-4 rounded-lg border border-red-700 p-3 text-sm text-red-300" role="alert">No se pudieron leer las muestras: {samplesError}. Revisa permisos de mediciones_biomedicas.</p>}
          {!loadingSamples && !samplesError && samples.length === 0 && (
            <p className="mt-4 rounded-lg border border-[#315b3b] p-4 text-sm text-[#a9c6b1]">La sesion esta registrada, pero no hay muestras visibles. Comprueba las filas y las politicas RLS de mediciones_biomedicas.</p>
          )}
          {samples.length > 0 && !loadingSamples && !samplesError && (
            <>
              <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
                <Stat label="BPM promedio" value={stats.avg === null ? "—" : Math.round(stats.avg)} description="Solo lecturas validas" />
                <Stat label="Rango BPM" value={stats.min === null ? "—" : `${stats.min}–${stats.max}`} description="Minimo y maximo validos" />
                <Stat label="Muestras" value={samples.length} description={`${stats.validCount} BPM validos`} />
                <Stat label="Calidad de senal" value={`${stats.good} / ${stats.regular}`} description={`Buena / Regular · ${stats.other} otras`} />
              </div>
              <div className="mt-5">
                <h4 className="mb-3 font-semibold text-[#d2e9d8]">Evolucion del pulso</h4>
                <PulseChart samples={samples} />
              </div>
              <div className="mt-5">
                <h4 className="mb-3 font-semibold text-[#d2e9d8]">Lecturas de movimiento</h4>
                <MotionSummary samples={samples} />
              </div>
              <details className="mt-5 rounded-xl border border-[#25452f] bg-[#09140d] p-3 sm:p-4">
                <summary className="cursor-pointer font-semibold text-[#c9e7d1]">Ver las {samples.length} muestras por segundo</summary>
                <div className="mt-4"><SamplesTable samples={samples} /></div>
              </details>
            </>
          )}
        </>
      )}
      <p className="mt-4 text-[11px] text-[#799483]">Datos experimentales del prototipo. El BPM estimado no sustituye una medicion clinica ni constituye diagnostico.</p>
    </section>
  );
}
