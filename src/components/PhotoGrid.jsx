import PhotoCard from "./PhotoCard.jsx";

export default function PhotoGrid({ photos, onOpenPhoto, compact = false }) {
  if (photos.length === 0) {
    return <p className="tech-panel rounded-xl p-8 text-center text-sm text-[#91a99a]">No hay fotos que coincidan con los filtros.</p>;
  }

  return (
    <section className={compact ? "grid grid-cols-1 gap-5" : "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"} aria-label="Fotos">
      {photos.map((photo) => <PhotoCard key={photo.id} photo={photo} onOpen={onOpenPhoto} />)}
    </section>
  );
}
