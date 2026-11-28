import { useEffect, useState } from "react";
import { storage } from "../lib/supabaseClient.js";
import { downloadPhoto as downloadStoragePhoto } from "../utils/downloadPhoto.js";

function formatDate(value) {
  if (!value) {
    return "No disponible";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("es");
}

function ConsentBadge({ label, allowed }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
      allowed
        ? "border-[#28603a] bg-[#0b1a10] text-[#75e892]"
        : "border-[#713b36] bg-[#180d0c] text-[#ffaaa0]"
    }`}>
      <span className={`h-2 w-2 rounded-full ${allowed ? "bg-[#39ff14] shadow-[0_0_8px_#39ff14]" : "bg-[#fb5252]"}`} />
      {label}: {allowed ? "Sí" : "No"}
    </span>
  );
}

export default function PhotoLightbox({ photo, onClose }) {
  const [downloadError, setDownloadError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [imageError, setImageError] = useState("");

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.body.classList.add("overflow-hidden");
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("overflow-hidden");
    };
  }, [onClose]);

  async function downloadPhoto() {
    if (!photo.fullPath) {
      setDownloadError("Este registro no tiene una ruta de foto.");
      return;
    }
    setDownloading(true);
    setDownloadError("");
    try {
      const filename = photo.fullPath.split("/").pop() || `${photo.persona_id}.jpg`;
      await downloadStoragePhoto(photo.fullPath, filename);
    } catch (error) {
      console.error("Error de Supabase al descargar la imagen:", error);
      setDownloadError(error.message || "No fue posible descargar la imagen.");
    } finally {
      setDownloading(false);
    }
  }

  async function diagnoseImageFailure() {
    if (!photo.fullPath) {
      setImageError("Este registro no tiene una ruta de foto.");
      return;
    }
    const { error } = await storage.download(photo.fullPath);
    const details = error?.message
      || "Supabase Storage no devolvió error al descargar; la URL pública falló en el navegador. Comprueba el acceso público y CORS.";
    setImageError(details);
    console.error("Error exacto al cargar imagen del modal:", {
      path: photo.fullPath,
      publicUrl: photo.publicUrl,
      supabaseError: error || null,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020403]/90 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="tech-panel flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-[#315b3b] shadow-[0_0_48px_rgba(0,255,102,0.12)]">
        <div className="flex items-center justify-between gap-4 border-b border-[#1c3826] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.23em] text-[#5b8d68]">Signal Detail // Object</p>
            <h2 id="lightbox-title" className="mt-1 truncate font-semibold text-[#e2f1e7]">{photo.nombre_o_alias}</h2>
            <p className="mt-0.5 truncate font-mono text-xs text-[#819587]">{photo.persona_id}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={downloadPhoto} disabled={downloading || !photo.fullPath} className="neon-button rounded-lg px-4 py-2 text-sm font-bold disabled:opacity-60">
              {downloading ? "Preparando..." : "Descargar"}
            </button>
            <button type="button" onClick={onClose} className="tech-outline-button rounded-lg px-3 py-2 text-sm font-medium">
              Cerrar
            </button>
          </div>
        </div>
        <div className="tech-grid relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[#050806] p-3 sm:p-6">
          <div className="flex flex-col items-center gap-3">
            <img src={photo.publicUrl} alt={`Foto de ${photo.nombre_o_alias}`} onError={diagnoseImageFailure} className="max-h-[65vh] max-w-full rounded-lg object-contain" />
            {imageError && (
              <p className="max-w-3xl break-all text-center text-sm text-[#ff8585]" role="alert">
                URL: {photo.publicUrl}<br />Error de Supabase: {imageError}
              </p>
            )}
          </div>
        </div>
        <div className="grid gap-3 border-t border-[#1c3826] px-5 py-4 text-sm text-[#b8cdbd] sm:grid-cols-2">
          <p><span className="font-medium text-[#66a979]">Persona ID:</span> <span className="font-mono">{photo.persona_id}</span></p>
          <p><span className="font-medium text-[#66a979]">Edad:</span> {photo.edad ?? "No disponible"}</p>
          <p><span className="font-medium text-[#66a979]">Fecha de registro:</span> {formatDate(photo.fecha_registro)}</p>
          <p><span className="font-medium text-[#66a979]">Fecha de subida:</span> {formatDate(photo.fecha_subida)}</p>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <ConsentBadge label="Consentimiento de fotografía" allowed={photo.consentimiento_fotografia} />
            <ConsentBadge label="Consentimiento de nube" allowed={photo.consentimiento_nube} />
          </div>
          {downloadError && <p className="break-all text-[#ff8585] sm:col-span-2" role="alert">Error de Supabase: {downloadError}</p>}
        </div>
      </div>
    </div>
  );
}
