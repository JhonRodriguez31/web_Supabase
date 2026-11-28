import { useState } from "react";
import { storage } from "../lib/supabaseClient.js";

function formatDate(value) {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("es");
}

function formatSize(bytes) {
  if (!bytes) {
    return null;
  }
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

export default function PhotoCard({ photo, onOpen }) {
  const [imageFailure, setImageFailure] = useState(null);

  async function diagnoseImageFailure() {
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

  return (
    <article className="tech-panel overflow-hidden rounded-xl transition hover:-translate-y-0.5 hover:border-[#39ff14]/35 hover:shadow-[0_0_24px_rgba(0,255,102,0.08)]">
      <button
        type="button"
        onClick={() => onOpen(photo)}
        aria-label={`Ver ${photo.name}`}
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
            alt={photo.name}
            loading="lazy"
            onError={diagnoseImageFailure}
            className="h-full w-full object-cover"
          />
        )}
      </button>
      <div className="space-y-1.5 border-t border-[#1c3826] px-4 py-3.5">
        <p className="truncate text-sm font-semibold text-[#e2f1e7]">{photo.name}</p>
        <p className="truncate text-[10px] font-semibold uppercase tracking-[0.17em] text-[#65a779]">Sector: {photo.folder}</p>
        <p className="flex flex-wrap gap-x-3 font-mono text-[10px] text-[#718879]">
          {formatDate(photo.updatedAt) && <span>{formatDate(photo.updatedAt)}</span>}
          {formatSize(photo.size) && <span>{formatSize(photo.size)}</span>}
        </p>
      </div>
    </article>
  );
}
