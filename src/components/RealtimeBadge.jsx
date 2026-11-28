const STATUS_STYLES = {
  connected: {
    label: "Conectado",
    color: "text-[#8affaa]",
    dot: "bg-[#39ff14] pulse-dot shadow-[0_0_10px_#39ff14]",
    border: "border-[#2a7541]/70",
  },
  connecting: {
    label: "Conectando",
    color: "text-[#c0d0c4]",
    dot: "bg-[#a3b8a8] animate-pulse",
    border: "border-[#34463a]",
  },
  reconnecting: {
    label: "Reconectando",
    color: "text-[#f6c875]",
    dot: "bg-[#f5b942] animate-pulse",
    border: "border-[#795b25]/70",
  },
  error: {
    label: "Error",
    color: "text-[#ff8585]",
    dot: "bg-[#fb5252] shadow-[0_0_10px_#fb5252]",
    border: "border-[#7b2c2c]/70",
  },
};

export default function RealtimeBadge({ status }) {
  const state = STATUS_STYLES[status] || STATUS_STYLES.connecting;

  return (
    <span className={`inline-flex items-center gap-2.5 rounded-xl border bg-[#09100c]/90 px-3.5 py-2 ${state.border}`} role="status" aria-live="polite">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${state.dot}`} />
      <span className="flex flex-col leading-tight">
        <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#52705b]">Live Sync</span>
        <span className={`text-xs font-semibold ${state.color}`}>Realtime · {state.label}</span>
      </span>
    </span>
  );
}
