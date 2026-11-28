import { useState } from "react";
import { storage } from "../lib/supabaseClient.js";
import { downloadPhoto } from "../utils/downloadPhoto.js";

function formatDate(value) {
  if (!value) {
    return "No disponible";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("es");
}

function ConsentBadge({ label, allowed }) {
  return (
    <span className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${
      allowed
        ? "border-[#28603a] bg-[#0b1a10] text-[#75e892]"
        : "border-[#713b36] bg-[#180d0c] text-[#ffaaa0]"
    }`}>
      {label}: {allowed ? "Sí" : "No"}
    </span>
  );
}

export default function PhotoCard({ photo, onOpen }) {
  const [imageFailure, setImageFailure] = useState(null);
  const [downloadError, setDownloadError] = useState("");
  const [downloading, setDownloading] = useState(false);

  async function diagnoseImageFailure() {
    if (!photo.fullPath) {
      return;
    }
    const { error } = await storage.download(photo.fullPath);
    const details = error
      ? JSON.stringify({
        name: error.name,
        message: error.message,
        status: error.status,
        statusCode: error.statusCode,
        code: error.code,
        details: error.details,
        hint: error.hint,
      }, null, 2)
      : "Supabase Storage no devolvió error al descargar; la URL pública falló en el navegador. Comprueba el acceso público y CORS.";
    setImageFailure({ url: photo.publicUrl, details });
    console.error("Error exacto al cargar imagen de Supabase Storage:", {
      path: photo.fullPath,
      publicUrl: photo.publicUrl,
      supabaseError: error || null,
      diagnostic: details,
    });
  }

  async function handleDownload() {
    setDownloading(true);
    setDownloadError("");
    try {
      const filename = photo.fullPath.split("/").pop() || `${photo.persona_id}.jpg`;
      await downloadPhoto(photo.fullPath, filename);
    } catch (error) {
      console.error("Error de Supabase al descargar la imagen:", error);
      setDownloadError(error.message || "No fue posible descargar la imagen.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <article className="tech-panel overflow-hidden rounded-xl transition hover:-translate-y-0.5 hover:border-[#39ff14]/35 hover:shadow-[0_0_24px_rgba(0,255,102,0.08)]">
      <button
        type="button"
        onClick={() => onOpen(photo)}
        aria-label={`Ver registro de ${photo.nombre_o_alias}`}
        className="photo-open-button block aspect-[4/3] w-full overflow-hidden bg-[#050806] text-left focus:outline-none"
      >
        {imageFailure ? (
          <span className="flex h-full flex-col justify-center gap-2 overflow-auto p-4 text-xs text-[#ff9090]">
            <strong>PUBLIC SIGNAL LOST</strong>
            <span className="break-all font-mono">{imageFailure.url}</span>
            <pre className="whitespace-pre-wrap break-words text-[#c88989]">{imageFailure.details}</pre>
          </span>
        ) : (
          <img
            src={photo.publicUrl}
            alt={`Foto de ${photo.nombre_o_alias}`}
            loading="lazy"
            onError={diagnoseImageFailure}
            className="h-full w-full object-cover"
          />
        )}
      </button>
      <div className="space-y-3 border-t border-[#1c3826] px-4 py-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#e2f1e7]">{photo.nombre_o_alias}</p>
            <p className="mt-1 truncate font-mono text-[10px] text-[#718879]">{photo.persona_id}</p>
          </div>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!photo.fullPath || downloading}
            className="tech-outline-button shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40"
          >
            {downloading ? "..." : "Descargar"}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-[#b8cdbd]">
          <p><span className="text-[#66a979]">Edad:</span> {photo.edad ?? "No disponible"}</p>
          <p><span className="text-[#66a979]">Registro:</span> {formatDate(photo.fecha_registro)}</p>
          <p className="col-span-2"><span className="text-[#66a979]">Subida:</span> {formatDate(photo.fecha_subida)}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <ConsentBadge label="Fotografía" allowed={photo.consentimiento_fotografia} />
          <ConsentBadge label="Nube" allowed={photo.consentimiento_nube} />
        </div>
        {downloadError && <p className="break-all text-xs text-[#ff8585]" role="alert">{downloadError}</p>}
      </div>
    </article>
  );
}
