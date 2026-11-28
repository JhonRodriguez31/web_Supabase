import { storage } from "../lib/supabaseClient.js";

export async function downloadPhoto(path, filename) {
  const { data, error } = await storage.download(path);
  if (error) {
    throw error;
  }

  const url = URL.createObjectURL(data);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
