import { useCallback, useEffect, useRef, useState } from 'react';
import { biomedSupabase, biomedConfigError } from '../lib/biomedClient.js';

const sb = biomedSupabase;
const inputClass = 'mt-1 block w-full rounded-lg border border-emerald-800/70 bg-[#07120d] px-3 py-2.5 text-sm text-[#dceee1] outline-none focus:border-[#39ff14] focus:ring-1 focus:ring-[#39ff14]/40';
const buttonClass = 'rounded-lg bg-[#39ff14] px-4 py-2.5 text-sm font-semibold text-[#07120d] disabled:cursor-not-allowed disabled:opacity-40';
const outlineClass = 'rounded-lg border border-emerald-700 px-4 py-2.5 text-sm font-semibold text-[#dceee1] hover:border-[#39ff14] disabled:opacity-40';
const CAMERA_DEFAULT = import.meta.env.VITE_CAMERA_TUNNEL_URL || '';

function normalizeCamera(input) {
  const clean = input.trim().replace(/\/+$/, '');
  if (!clean) return '';
  try {
    const u = new URL(clean);
    if (u.protocol !== 'https:' || u.username || u.password) return '';
    return u.origin;
  } catch { return ''; }
}

export default function RegistroBiomedico({ onClose, onSaved }) {
  const [session, setSession] = useState(null);
  const [nombre, setNombre] = useState('');
  const [edad, setEdad] = useState('');
  const [consentFoto, setConsentFoto] = useState(false);
  const [consentMedicion, setConsentMedicion] = useState(false);
  const [tutor, setTutor] = useState(false);
  const [foto, setFoto] = useState(null);
  const [persona, setPersona] = useState(null);
  const [medicion, setMedicion] = useState(null);
  const [segundos, setSegundos] = useState(30);
  const [cameraInput, setCameraInput] = useState(() => localStorage.getItem('biomed_camera_url') || CAMERA_DEFAULT);
  const [cameraError, setCameraError] = useState(false);
  const [trabajo, setTrabajo] = useState(null);
  const [estado, setEstado] = useState('');
  const [error, setError] = useState('');
  const guardadoRef = useRef(onSaved);
  guardadoRef.current = onSaved;

  const cameraUrl = normalizeCamera(cameraInput);
  const trabajando = Boolean(trabajo);
  const menor = edad !== '' && Number(edad) < 18;

  // Demo sin correo: cada navegador recibe una sesión anónima de Supabase.
  // Esto permite RLS por visitante sin exponer tokens privados en React.
  useEffect(() => {
    if (!sb) return;
    let activo = true;
    const { data: listener } = sb.auth.onAuthStateChange((_evento, siguiente) => {
      if (activo) setSession(siguiente);
    });

    async function conectarDemo() {
      try {
        const { data, error: errorSesion } = await sb.auth.getSession();
        if (errorSesion) throw errorSesion;
        if (data.session) {
          if (activo) setSession(data.session);
          return;
        }
        const { data: anon, error: errorAnon } = await sb.auth.signInAnonymously();
        if (errorAnon) throw errorAnon;
        if (activo) setSession(anon.session);
      } catch (e) {
        if (activo) setError(`No se pudo iniciar el modo demo: ${e.message}. Activa "Allow anonymous sign-ins" en Supabase.`);
      }
    }
    conectarDemo();
    return () => { activo = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!trabajo || !sb) return;
    let activo = true;
    let ocupado = false;
    async function comprobar() {
      if (ocupado || !activo) return;
      ocupado = true;
      try {
        const { data, error: e } = await sb.from('trabajos_biomed')
          .select('id,estado,resultado,error_mensaje').eq('id', trabajo.id).single();
        if (e) throw e;
        if (!activo) return;
        if (data.estado === 'PROCESANDO') {
          const progreso = data.resultado?.progreso;
          setEstado(trabajo.tipo === 'MEDICION'
            ? `Midiendo... ${progreso || 0}/${segundos} segundos`
            : 'Procesando en Raspberry Pi...');
          if (trabajo.tipo === 'MEDICION' && progreso) setMedicion(data.resultado);
        } else if (data.estado === 'COMPLETADO') {
          if (trabajo.tipo === 'FOTO') {
            setFoto({ id: data.resultado.foto_id, url: data.resultado.foto_url });
            setEstado('Fotografía capturada. Revísala antes de guardar.');
          }
          if (trabajo.tipo === 'REGISTRO') {
            setPersona(data.resultado);
            setEstado('Persona y fotografía guardadas en Supabase.');
            guardadoRef.current?.();
          }
          if (trabajo.tipo === 'MEDICION') {
            setMedicion(data.resultado);
            setEstado('Sesión biomédica guardada en Supabase.');
            guardadoRef.current?.(); // Actualiza el historial de la persona en App.
          }
          setTrabajo(null);
        } else if (data.estado === 'ERROR') {
          setError(data.error_mensaje || 'El dispositivo no pudo completar la solicitud.');
          setTrabajo(null);
          setEstado('');
        } else setEstado('Esperando a que la Raspberry Pi tome el trabajo...');
      } catch (e) {
        if (activo) setError(`No se pudo consultar el trabajo: ${e.message}`);
      } finally { ocupado = false; }
    }
    comprobar();
    const timer = setInterval(comprobar, 1800);
    return () => { activo = false; clearInterval(timer); };
  }, [trabajo, segundos]);

  const pedirTrabajo = useCallback(async (params, tipo) => {
    if (!sb || !session) { setError('Esperando a que se inicie el modo demostración.'); return; }
    setError('');
    setEstado('Enviando solicitud a Supabase...');
    const { data, error: e } = await sb.from('trabajos_biomed')
      .insert(params).select('id').single();
    if (e) {
      setEstado('');
      setError(`No se pudo crear el trabajo: ${e.message}. Revisa las políticas de trabajos_biomed.`);
      return;
    }
    setTrabajo({ id: data.id, tipo });
  }, [session]);

  async function fotoNueva() {
    if (!consentFoto) { setError('Necesitas autorización para capturar y subir la foto.'); return; }
    setFoto(null);
    setMedicion(null);
    await pedirTrabajo({ tipo: 'FOTO', consentimiento_foto: true }, 'FOTO');
  }

  async function registrar(e) {
    e.preventDefault();
    if (!foto || !consentFoto) return setError('Captura y autoriza una foto primero.');
    if (!nombre.trim() || nombre.trim().length > 100) return setError('Ingresa un nombre o alias válido.');
    const edadNumero = edad === '' ? null : Number(edad);
    if (edadNumero !== null && (!Number.isInteger(edadNumero) || edadNumero < 1 || edadNumero > 120)) {
      return setError('Edad inválida.');
    }
    if (menor && !tutor) return setError('Para menores se requiere autorización del representante.');
    await pedirTrabajo({
      tipo: 'REGISTRO', foto_id: foto.id, nombre_o_alias: nombre.trim(),
      edad: edadNumero, autoriza_tutor: Boolean(tutor), consentimiento_foto: true,
    }, 'REGISTRO');
  }

  async function medir() {
    if (!persona?.persona_id) return setError('Primero registra la persona.');
    if (!consentMedicion) return setError('Confirma la autorización de mediciones.');
    setMedicion(null);
    await pedirTrabajo({
      tipo: 'MEDICION', persona_id: persona.persona_id, segundos: Number(segundos),
      consentimiento_medicion: true,
    }, 'MEDICION');
  }

  function otroRegistro() {
    setFoto(null); setPersona(null); setMedicion(null); setEstado(''); setError('');
    setNombre(''); setEdad(''); setTutor(false); setConsentFoto(false); setConsentMedicion(false);
  }

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/85 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="Registro biomédico">
      <div className="mx-auto max-w-6xl rounded-2xl border border-emerald-900 bg-[#0a1510] p-4 text-[#dceee1] shadow-2xl sm:p-6">
        <header className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#39ff14]">BIOMED / RASPBERRY PI</p>
            <h2 className="mt-1 text-2xl font-bold">Registrar persona y medir sensores</h2>
            <p className="mt-1 text-sm text-[#96bda4]">Foto USB, pulso MAX30102 y movimiento MPU6050</p>
          </div>
          <button type="button" onClick={onClose} className={outlineClass} aria-label="Cerrar formulario">Cerrar</button>
        </header>

        {biomedConfigError && <p role="alert" className="mb-4 rounded-lg border border-red-700 p-3 text-sm text-red-300">{biomedConfigError}</p>}
        {!session && !biomedConfigError && (
          <p className="mb-4 rounded-lg border border-emerald-800 p-3 text-sm text-[#96bda4]" role="status">
            Iniciando sesión de demostración automáticamente...
          </p>
        )}
        {session && (
          <p className="mb-3 text-xs text-[#96bda4]">
            Modo demostración activo · identificación de navegador: {session.user.id.slice(0, 8)}
          </p>
        )}

        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-xl border border-emerald-900 bg-[#0d1d15] p-3 sm:p-4">
            <h3 className="mb-3 text-lg font-semibold">1. Cámara y fotografía</h3>
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-black">
              {foto ? (
                <img src={foto.url} alt="Fotografía para confirmar el registro" className="h-full w-full object-contain" />
              ) : cameraUrl ? (
                <>
                  <img key={cameraUrl} src={`${cameraUrl}/stream`} alt="Cámara USB remota en vivo" className="h-full w-full object-contain" onError={() => setCameraError(true)} onLoad={() => setCameraError(false)} />
                  <div aria-hidden className="pointer-events-none absolute inset-[12%_23%] rounded-[50%] border-2 border-dashed border-[#39ff14]/70" />
                  {cameraError && <div className="absolute inset-x-2 bottom-2 rounded bg-black/80 p-2 text-center text-xs text-amber-200">Vista previa bloqueada por Access/cookies. Ábrela en otra pestaña; la captura desde React seguirá funcionando.</div>}
                </>
              ) : <div className="flex h-full items-center justify-center p-4 text-center text-sm text-[#96bda4]">Pega el enlace HTTPS de tu túnel Cloudflare para ver la cámara.</div>}
            </div>
            <label className="mt-3 block text-xs text-[#96bda4]" htmlFor="biomed-camera-url">URL de Cloudflare (no es una clave secreta)</label>
            <input id="biomed-camera-url" type="url" placeholder="https://nombre.trycloudflare.com" value={cameraInput} className={inputClass} onChange={e => { setCameraInput(e.target.value); setCameraError(false); localStorage.setItem('biomed_camera_url', e.target.value); }} />
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={buttonClass} onClick={fotoNueva} disabled={!session || trabajando || !!persona || !consentFoto}>{foto ? 'Repetir foto' : 'Tomar foto'}</button>
              {cameraUrl && <a target="_blank" rel="noopener noreferrer" className={outlineClass} href={`${cameraUrl}/stream`}>Ver cámara en pestaña</a>}
            </div>
            <p className="mt-2 text-xs text-[#769180]">La captura usa el worker Python de la Pi y se muestra con un enlace privado temporal; no depende de CORS.</p>
          </section>

          <section className="rounded-xl border border-emerald-900 bg-[#0d1d15] p-3 sm:p-4">
            <h3 className="mb-3 text-lg font-semibold">2. Datos y registro</h3>
            <form onSubmit={registrar} className="space-y-3">
              <label className="block text-sm">Nombre o alias
                <input className={inputClass} maxLength={100} value={nombre} onChange={e => setNombre(e.target.value)} disabled={Boolean(persona)} placeholder="Paciente de prueba" required />
              </label>
              <label className="block text-sm">Edad (opcional)
                <input className={inputClass} type="number" min="1" max="120" value={edad} onChange={e => setEdad(e.target.value)} disabled={Boolean(persona)} />
              </label>
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 accent-[#39ff14]" checked={consentFoto} onChange={e => setConsentFoto(e.target.checked)} disabled={Boolean(persona)} />La persona autoriza la foto y el almacenamiento privado de sus datos en Supabase.</label>
              {menor && <label className="flex items-start gap-2 text-sm text-amber-100"><input type="checkbox" className="mt-1 accent-[#39ff14]" checked={tutor} onChange={e => setTutor(e.target.checked)} disabled={Boolean(persona)} />Confirmo la autorización del padre, madre o representante legal.</label>}
              {!persona ? (
                <button type="submit" className={buttonClass + ' w-full'} disabled={!session || trabajando || !foto || !consentFoto}>Guardar persona y foto</button>
              ) : (
                <div className="rounded-lg border border-emerald-700 bg-emerald-950/40 p-3 text-sm">
                  Persona guardada: <strong className="block break-all text-[#39ff14]">{persona.persona_id}</strong>
                  <button type="button" className={outlineClass + ' mt-3'} disabled={trabajando} onClick={otroRegistro}>Registrar otra persona</button>
                </div>
              )}
            </form>
          </section>
        </div>

        {persona && (
          <section className="mt-5 rounded-xl border border-emerald-900 bg-[#0d1d15] p-4">
            <h3 className="text-lg font-semibold">3. Medición de sensores</h3>
            <p className="mt-1 text-sm text-[#96bda4]">Coloca el dedo en el MAX30102. No conectes electrodos ECG a personas con el montaje actual.</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="text-sm">Duración
                <select className={inputClass} value={segundos} onChange={e => setSegundos(Number(e.target.value))} disabled={trabajando}>
                  <option value={15}>15 segundos</option><option value={30}>30 segundos</option><option value={60}>60 segundos</option>
                </select>
              </label>
              <label className="flex max-w-lg items-start gap-2 text-sm"><input type="checkbox" className="mt-1 accent-[#39ff14]" checked={consentMedicion} onChange={e => setConsentMedicion(e.target.checked)} />La persona o su representante autoriza guardar las mediciones de los sensores.</label>
              <button type="button" className={buttonClass} disabled={!consentMedicion || trabajando} onClick={medir}>Iniciar medición</button>
            </div>
            {medicion && (
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-[#07120d] p-4"><p className="text-xs text-[#96bda4]">BPM estimados</p><p className="text-2xl font-bold">{medicion.bpm_promedio ?? medicion.bpm ?? '--'}</p></div>
                <div className="rounded-lg bg-[#07120d] p-4"><p className="text-xs text-[#96bda4]">Calidad</p><p className="text-lg font-semibold">{medicion.calidad_ultima || medicion.calidad || '--'}</p></div>
                <div className="rounded-lg bg-[#07120d] p-4"><p className="text-xs text-[#96bda4]">Aceleración X/Y/Z (g)</p><p className="text-sm font-semibold">{[medicion.ax_g, medicion.ay_g, medicion.az_g].map(v => v == null ? '--' : Number(v).toFixed(2)).join(' / ')}</p></div>
              </div>
            )}
            {medicion?.sesion_id && <p className="mt-2 break-all text-xs text-[#96bda4]">Sesión guardada: {medicion.sesion_id} · Muestras: {medicion.mediciones_guardadas}</p>}
          </section>
        )}

        {(estado || trabajando) && <p className="mt-4 rounded-lg border border-emerald-800 bg-emerald-950/30 p-3 text-sm" role="status">{estado || 'Procesando...'}</p>}
        {error && <p className="mt-3 rounded-lg border border-red-700 bg-red-950/30 p-3 text-sm text-red-300" role="alert">{error}</p>}
        <p className="mt-3 text-xs text-[#769180]">Prototipo académico. BPM experimental. Cada visitante solo puede consultar sus solicitudes; fotos y mediciones permanecen privadas.</p>
      </div>
    </div>
  );
}
