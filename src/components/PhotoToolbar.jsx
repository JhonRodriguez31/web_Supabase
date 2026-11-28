export default function PhotoToolbar({
  viewMode,
  onViewModeChange,
  folders,
  selectedFolder,
  onFolderChange,
  query,
  onQueryChange,
}) {
  return (
    <section className="tech-panel mb-7 grid gap-4 rounded-2xl p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
      <label className="block">
        <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.23em] text-[#68a77a]">Modo de vista</span>
        <select
          value={viewMode}
          onChange={(event) => onViewModeChange(event.target.value)}
          className="tech-input w-full rounded-lg px-3 py-2.5 text-sm"
        >
          <option value="folders">Personas</option>
          <option value="all">Vista general / Todos los registros</option>
        </select>
      </label>
      <label className="block">
        <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.23em] text-[#68a77a]">Filtrar persona</span>
        <select
          value={selectedFolder}
          onChange={(event) => onFolderChange(event.target.value)}
          className="tech-input w-full rounded-lg px-3 py-2.5 text-sm"
        >
          <option value="">Todas las personas</option>
          {folders.map(({ key, folder }) => <option key={key} value={key}>{folder}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.23em] text-[#68a77a]">Buscar por persona o ID</span>
        <span className="relative block">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5b8d68]">
            <circle cx="8.7" cy="8.7" r="5.6" stroke="currentColor" strokeWidth="1.5" />
            <path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Alias o BIO-..."
            autoComplete="off"
            className="tech-input w-full rounded-lg py-2.5 pl-10 pr-3 text-sm placeholder:text-[#516458]"
          />
        </span>
      </label>
    </section>
  );
}
