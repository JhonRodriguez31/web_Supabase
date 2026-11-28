import RealtimeBadge from "./RealtimeBadge.jsx";

function HexCoreMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="h-12 w-12 shrink-0 drop-shadow-[0_0_12px_rgba(57,255,20,0.42)]">
      <path d="M24 2.8 42.4 13.4v21.2L24 45.2 5.6 34.6V13.4L24 2.8Z" fill="#09130c" stroke="#39ff14" strokeOpacity=".64" />
      <path d="M24 8.5 37.4 16.2v15.6L24 39.5l-13.4-7.7V16.2L24 8.5Z" fill="none" stroke="#10b981" strokeOpacity=".65" />
      <circle cx="24" cy="24" r="7.5" fill="#00ff66" fillOpacity=".14" stroke="#39ff14" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="3.1" fill="#39ff14" />
      <path d="M24 1v7m0 32v7M4.6 12.8l6 3.5m26.8 15.4 6 3.5M4.6 35.2l6-3.5m26.8-15.4 6-3.5" stroke="#39ff14" strokeOpacity=".5" />
    </svg>
  );
}

export default function Header({ photoCount, isComplete, realtimeStatus, onRefresh, refreshing }) {
  const photoCountLabel = refreshing
    ? photoCount > 0
      ? `${photoCount} registros · actualizando`
      : "Consultando personas..."
    : `${photoCount} ${photoCount === 1 ? "registro" : "registros"}${isComplete ? "" : " cargados"}`;

  return (
    <header className="relative overflow-hidden border-b border-[#1c3826] bg-[#080e0a]/95">
      <div className="tech-grid pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-[#00ff66]/[0.06] blur-3xl" />
      <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-5 py-7 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <HexCoreMark />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#50bb70]">Signal Feed <span className="text-[#52705b]">//</span> Personas</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#e7f7eb] sm:text-3xl">
              Archivo <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#39ff14] via-[#00ff66] to-[#10b981]">visual</span>
            </h1>
            <p className="mt-1 text-sm text-[#819587]">Índice de personas · registros fotográficos en vivo</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="tech-panel min-w-36 rounded-xl px-4 py-2.5" aria-live="polite">
            <p className="text-[9px] font-bold uppercase tracking-[0.23em] text-[#577464]">Personas Index</p>
            <p className="mt-0.5 text-sm font-semibold text-[#d9f4e0]">{photoCountLabel}</p>
          </div>
          <RealtimeBadge status={realtimeStatus} />
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="neon-button inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold disabled:cursor-wait disabled:opacity-50"
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}>
              <path d="M16.4 8A6.7 6.7 0 0 0 4.7 5.2L3.2 6.7M3.3 3.8v2.9h2.9m-2.6 4.5a6.7 6.7 0 0 0 11.7 2.8l1.5-1.5m-.1 2.9v-2.9h-2.9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {refreshing ? "Actualizando..." : "Actualizar ahora"}
          </button>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#39ff14]/35 to-transparent" />
    </header>
  );
}
