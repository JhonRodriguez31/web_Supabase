function FolderCore({ sector }) {
  return (
    <div className="folder-cover tech-grid relative flex aspect-[16/10] items-center justify-center overflow-hidden border-b border-[#1e3a28]">
      <div className="pointer-events-none absolute -left-12 top-1/2 h-36 w-36 -translate-y-1/2 rounded-full bg-[#00ff66]/[0.07] blur-3xl" />
      <div className="pointer-events-none absolute -right-12 bottom-0 h-32 w-32 rounded-full bg-[#10b981]/[0.08] blur-3xl" />
      <span className="absolute left-4 top-4 font-mono text-[9px] font-semibold tracking-[0.22em] text-[#639273]">SECTOR · {sector}</span>
      <span className="absolute right-4 top-4 flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.18em] text-[#52705b]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#39ff14] shadow-[0_0_8px_#39ff14]" />
        Archive Node
      </span>
      <svg viewBox="0 0 280 150" aria-hidden="true" className="relative h-[82%] w-[82%] max-w-80 drop-shadow-[0_0_18px_rgba(0,255,102,0.16)]">
        <path d="M37 50h61l13 13h132v55a9 9 0 0 1-9 9H46a9 9 0 0 1-9-9V50Z" fill="#0b1810" stroke="#28603a" strokeWidth="1.5" />
        <path d="M37 65a8 8 0 0 1 8-8h58l12 12h128a8 8 0 0 1 8 8v39a9 9 0 0 1-9 9H46a9 9 0 0 1-9-9V65Z" fill={`url(#folderSurface-${sector})`} stroke="#39ff14" strokeOpacity=".64" strokeWidth="1.5" />
        <path d="M52 79h42m-42 9h23m109 25h34m-21-9h21" stroke="#4b9c61" strokeOpacity=".5" strokeLinecap="round" />
        <path d="m140 69 26 15v30l-26 15-26-15V84l26-15Z" fill="#07110a" stroke="#39ff14" strokeWidth="1.6" />
        <path d="m140 77 19 11v22l-19 11-19-11V88l19-11Z" fill="#00ff66" fillOpacity=".08" stroke="#10b981" strokeOpacity=".7" />
        <circle cx="140" cy="99" r="10" fill="#00ff66" fillOpacity=".16" stroke="#39ff14" strokeWidth="1.4" />
        <circle cx="140" cy="99" r="4" fill="#39ff14" className="pulse-dot" />
        <path d="M140 57v10m0 63v8M101 99h13m52 0h13" stroke="#39ff14" strokeOpacity=".6" strokeLinecap="round" />
        <defs>
          <linearGradient id={`folderSurface-${sector}`} x1="44" x2="233" y1="66" y2="128" gradientUnits="userSpaceOnUse">
            <stop stopColor="#102317" />
            <stop offset=".55" stopColor="#0b1710" />
            <stop offset="1" stopColor="#09120c" />
          </linearGradient>
        </defs>
      </svg>
      <div className="scan-beam pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#39ff14]/70 to-transparent" />
      <span className="absolute bottom-3 left-4 font-mono text-[8px] tracking-[0.2em] text-[#52705b]">NO IMAGE PREVIEW // LOCAL INDEX</span>
    </div>
  );
}

export default function FolderGrid({ groups, onOpenFolder }) {
  if (groups.length === 0) {
    return (
      <p className="tech-panel rounded-xl p-8 text-center text-sm text-[#91a99a]">
        No hay sectores con imágenes para estos filtros.
      </p>
    );
  }

  return (
    <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label="Carpetas">
      {groups.map(({ folder, photos }, index) => (
        <button
          key={folder}
          type="button"
          onClick={() => onOpenFolder(folder)}
          className="folder-plate group overflow-hidden rounded-xl text-left focus:outline-none"
        >
          <FolderCore sector={(index + 1).toString(16).padStart(2, "0").toUpperCase()} />
          <div className="flex items-center justify-between gap-3 px-4 py-4">
            <div className="min-w-0">
              <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#5b8d68]">Directory</p>
              <p className="mt-1 truncate text-sm font-semibold text-[#e2f1e7]">{folder}</p>
            </div>
            <span className="shrink-0 rounded-lg border border-[#28603a] bg-[#0b1a10] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#75e892]">
              {photos.length.toString().padStart(2, "0")} <span className="text-[#54715c]">IMG</span>
            </span>
          </div>
        </button>
      ))}
    </section>
  );
}
