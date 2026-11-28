export function filterPhotos(photos, { query = "", folder = "" } = {}) {
  const normalizedQuery = query.trim().toLocaleLowerCase();

  return photos.filter((photo) => {
    const matchesFolder = !folder || photo.folder === folder;
    const matchesName = !normalizedQuery || photo.name.toLocaleLowerCase().includes(normalizedQuery);
    return matchesFolder && matchesName;
  });
}

export function groupPhotosByFolder(photos) {
  const groups = new Map();

  for (const photo of photos) {
    if (!groups.has(photo.folder)) {
      groups.set(photo.folder, []);
    }
    groups.get(photo.folder).push(photo);
  }

  return [...groups.entries()]
    .map(([folder, folderPhotos]) => ({
      folder,
      photos: [...folderPhotos].sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .sort((a, b) => a.folder.localeCompare(b.folder));
}

export function getPhotoFolders(photos) {
  return [...new Set(photos.map((photo) => photo.folder))].sort((a, b) => a.localeCompare(b));
}
