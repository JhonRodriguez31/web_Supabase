import { useCallback, useEffect, useMemo, useState } from "react";
import DiagnosticPanel from "./components/DiagnosticPanel.jsx";
import FolderGrid from "./components/FolderGrid.jsx";
import Header from "./components/Header.jsx";
import PhotoGrid from "./components/PhotoGrid.jsx";
import PhotoLightbox from "./components/PhotoLightbox.jsx";
import PhotoToolbar from "./components/PhotoToolbar.jsx";
import { useStoragePhotos } from "./hooks/useStoragePhotos.js";
import { filterPhotos, getPhotoFolders, groupPhotosByFolder } from "./utils/photoFilters.js";

const DISPLAY_PAGE_SIZE = 48;

export default function App() {
  const { photos, loading, isComplete, error, realtimeStatus, refresh } = useStoragePhotos();
  const [viewMode, setViewMode] = useState("folders");
  const [selectedFolder, setSelectedFolder] = useState("");
  const [activeFolder, setActiveFolder] = useState("");
  const [query, setQuery] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [displayCount, setDisplayCount] = useState(DISPLAY_PAGE_SIZE);
  const closeLightbox = useCallback(() => setSelectedPhoto(null), []);

  const visiblePhotos = useMemo(
    () => filterPhotos(photos, { query, folder: selectedFolder }),
    [photos, query, selectedFolder],
  );
  const folders = useMemo(() => getPhotoFolders(photos), [photos]);
  const folderGroups = useMemo(() => groupPhotosByFolder(visiblePhotos), [visiblePhotos]);
  const folderPhotos = activeFolder
    ? visiblePhotos.filter((photo) => photo.folder === activeFolder)
    : [];
  const showingFolder = viewMode === "folders" && Boolean(activeFolder);

  useEffect(() => {
    if (!selectedPhoto) {
      return;
    }
    const updatedPhoto = photos.find((photo) => photo.fullPath === selectedPhoto.fullPath);
    setSelectedPhoto(updatedPhoto || null);
  }, [photos, selectedPhoto]);

  function changeViewMode(mode) {
    setViewMode(mode);
    setActiveFolder("");
    setDisplayCount(DISPLAY_PAGE_SIZE);
  }

  function changeFolder(folder) {
    setSelectedFolder(folder);
    setActiveFolder("");
    setDisplayCount(DISPLAY_PAGE_SIZE);
  }

  function changeQuery(value) {
    setQuery(value);
    setDisplayCount(DISPLAY_PAGE_SIZE);
  }

  const currentViewPhotos = showingFolder ? folderPhotos : visiblePhotos;
  const displayedPhotos = currentViewPhotos.slice(0, displayCount);

  return (
    <div className="min-h-screen text-[#dceee1] antialiased">
      <Header
        photoCount={photos.length}
        isComplete={isComplete}
        realtimeStatus={realtimeStatus}
        onRefresh={refresh}
        refreshing={loading}
      />
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <PhotoToolbar
          viewMode={viewMode}
          onViewModeChange={changeViewMode}
          folders={folders}
          selectedFolder={selectedFolder}
          onFolderChange={changeFolder}
          query={query}
          onQueryChange={changeQuery}
        />
        <DiagnosticPanel
          error={error}
          photoCount={photos.length}
          isComplete={isComplete}
          realtimeStatus={realtimeStatus}
        />

        {loading && photos.length === 0 ? (
          <div className="tech-panel relative mb-5 overflow-hidden rounded-xl px-5 py-5 text-sm text-[#b8d7c0]" role="status">
            <div className="scan-beam pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#39ff14] to-transparent" />
            <span className="mr-3 inline-block h-2 w-2 animate-pulse rounded-full bg-[#39ff14] shadow-[0_0_12px_#39ff14]" />
            Cargando fotos de Supabase Storage...
          </div>
        ) : (
          viewMode === "folders" && !showingFolder ? (
            <FolderGrid groups={folderGroups} onOpenFolder={setActiveFolder} />
          ) : (
            <>
              {viewMode === "folders" && (
                <div className="tech-panel mb-5 flex items-center justify-between gap-4 rounded-xl px-4 py-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#50bb70]">Sector activo</p>
                    <h2 className="mt-1 text-lg font-semibold text-[#e2f1e7]">{activeFolder}</h2>
                  </div>
                  <button type="button" onClick={() => setActiveFolder("")} className="tech-outline-button rounded-lg px-3 py-2 text-sm font-medium">
                    Volver a carpetas
                  </button>
                </div>
              )}
              <PhotoGrid
                photos={displayedPhotos}
                onOpenPhoto={setSelectedPhoto}
              />
              {displayedPhotos.length < currentViewPhotos.length && (
                <div className="mt-8 flex flex-col items-center gap-2">
                  <p className="text-sm text-[#769180]">
                    Mostrando {displayedPhotos.length} de {currentViewPhotos.length} fotos.
                  </p>
                  <button
                    type="button"
                    onClick={() => setDisplayCount((current) => current + DISPLAY_PAGE_SIZE)}
                    className="neon-button rounded-lg px-5 py-2.5 text-sm font-bold focus:outline-none"
                  >
                    Cargar más
                  </button>
                </div>
              )}
            </>
          )
        )}
      </main>
      {selectedPhoto && <PhotoLightbox photo={selectedPhoto} onClose={closeLightbox} />}
    </div>
  );
}
