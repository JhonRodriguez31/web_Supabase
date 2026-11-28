export function filterPhotos(photos, { query = "", folder = "" } = {}) {
  const normalizedQuery = query.trim().toLocaleLowerCase();

  return photos.filter((photo) => {
    const matchesFolder = !folder || normalizePersonName(photo.nombre_o_alias) === folder;
    const matchesSearch = !normalizedQuery
      || photo.nombre_o_alias.toLocaleLowerCase().includes(normalizedQuery)
      || photo.persona_id.toLocaleLowerCase().includes(normalizedQuery);
    return matchesFolder && matchesSearch;
  });
}

export function normalizePersonName(name) {
  return (name || "Sin nombre").trim().replace(/\s+/g, " ").toLocaleUpperCase("es");
}

export function groupPhotosByFolder(photos) {
  const groups = new Map();

  for (const photo of photos) {
    const key = normalizePersonName(photo.nombre_o_alias);
    if (!groups.has(key)) {
      groups.set(key, { key, folder: photo.nombre_o_alias || "Sin nombre", photos: [] });
    }
    groups.get(key).photos.push(photo);
  }

  return [...groups.values()]
    .map((group) => ({
      ...group,
      photos: [...group.photos].sort((a, b) => {
        const dateA = new Date(a.fecha_subida || a.fecha_registro || 0).getTime();
        const dateB = new Date(b.fecha_subida || b.fecha_registro || 0).getTime();
        return dateB - dateA;
      }),
    }))
    .sort((a, b) => a.folder.localeCompare(b.folder));
}

export function getPhotoFolders(photos) {
  return groupPhotosByFolder(photos).map(({ key, folder }) => ({ key, folder }));
}
