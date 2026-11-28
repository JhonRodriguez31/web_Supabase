import { useCallback, useEffect, useRef, useState } from "react";
import { storage, storageBucket, supabaseClient } from "../lib/supabaseClient.js";

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);
const STORAGE_PAGE_SIZE = 100;
const FOLDER_CONCURRENCY = 10;

function isImage(path) {
  return IMAGE_EXTENSIONS.has(path.split(".").pop()?.toLowerCase());
}

function normalizePhoto(entry, parentFolder) {
  const fullPath = parentFolder ? `${parentFolder}/${entry.name}` : entry.name;
  const metadata = entry.metadata || {};

  return {
    id: entry.id || fullPath,
    name: entry.name,
    fullPath,
    folder: parentFolder || "Raíz",
    publicUrl: storage.getPublicUrl(fullPath).data.publicUrl,
    updatedAt: entry.updated_at || entry.created_at || metadata.lastModified || null,
    size: Number(metadata.size) || null,
    metadata,
  };
}

async function listFolderRecursively(folderPath) {
  const photos = [];
  const subfolders = [];
  let offset = 0;

  while (true) {
    const { data, error } = await storage.list(folderPath, {
      limit: STORAGE_PAGE_SIZE,
      offset,
      sortBy: { column: "name", order: "asc" },
    });

    if (error) {
      throw error;
    }

    for (const entry of data) {
      const fullPath = folderPath ? `${folderPath}/${entry.name}` : entry.name;
      if (entry.id === null) {
        subfolders.push(fullPath);
      } else if (isImage(entry.name)) {
        photos.push(normalizePhoto(entry, folderPath));
      }
    }

    if (data.length < STORAGE_PAGE_SIZE) {
      break;
    }
    offset += STORAGE_PAGE_SIZE;
  }

  const nestedPhotos = [];
  for (let index = 0; index < subfolders.length; index += FOLDER_CONCURRENCY) {
    const folderBatch = subfolders.slice(index, index + FOLDER_CONCURRENCY);
    const results = await Promise.all(folderBatch.map(listFolderRecursively));
    nestedPhotos.push(...results.flat());
  }

  return [...photos, ...nestedPhotos];
}

function summarizeError(error) {
  return {
    name: error?.name,
    message: error?.message,
    status: error?.status,
    statusCode: error?.statusCode,
    code: error?.code,
    details: error?.details,
    hint: error?.hint,
  };
}

export function useStoragePhotos() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState("connecting");
  const photosRef = useRef(new Map());
  const realtimeChangesRef = useRef(new Map());
  const activeRef = useRef(false);
  const initialFetchStartedRef = useRef(false);
  const requestIdRef = useRef(0);

  const syncPhotos = useCallback(() => {
    if (!activeRef.current) {
      return;
    }
    setPhotos([...photosRef.current.values()].sort((a, b) => a.fullPath.localeCompare(b.fullPath)));
  }, []);

  const fetchPhotos = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setIsComplete(false);
    setError(null);

    try {
      const fetchedPhotos = await listFolderRecursively("");
      if (!activeRef.current || requestId !== requestIdRef.current) {
        return;
      }

      const nextPhotos = new Map(fetchedPhotos.map((photo) => [photo.fullPath, photo]));
      for (const [fullPath, photo] of realtimeChangesRef.current) {
        if (photo) {
          nextPhotos.set(fullPath, photo);
        } else {
          nextPhotos.delete(fullPath);
        }
      }

      photosRef.current = nextPhotos;
      realtimeChangesRef.current.clear();
      syncPhotos();
      setIsComplete(true);
    } catch (fetchError) {
      if (activeRef.current && requestId === requestIdRef.current) {
        setError(fetchError);
        setIsComplete(true);
        console.error("Error exacto al listar Supabase Storage:", summarizeError(fetchError));
      }
    } finally {
      if (activeRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [syncPhotos]);

  const applyRealtimeChange = useCallback((payload) => {
    if (!activeRef.current) {
      return;
    }

    const row = payload.eventType === "DELETE" ? payload.old : payload.new;
    const fullPath = row?.name;
    if (!fullPath) {
      if (payload.eventType === "DELETE" && row?.id) {
        for (const [path, photo] of photosRef.current) {
          if (photo.id === row.id) {
            photosRef.current.delete(path);
            realtimeChangesRef.current.set(path, null);
          }
        }
        syncPhotos();
      } else {
        console.warn("Evento Realtime de Storage sin nombre de objeto:", payload);
      }
      return;
    }

    if (payload.eventType === "UPDATE" && payload.old?.name && payload.old.name !== fullPath) {
      photosRef.current.delete(payload.old.name);
      realtimeChangesRef.current.set(payload.old.name, null);
    }

    if (payload.eventType === "DELETE" || !isImage(fullPath)) {
      photosRef.current.delete(fullPath);
      realtimeChangesRef.current.set(fullPath, null);
    } else {
      const separator = fullPath.lastIndexOf("/");
      const parentFolder = separator < 0 ? "" : fullPath.slice(0, separator);
      const entry = {
        ...row,
        id: row.id || fullPath,
        name: separator < 0 ? fullPath : fullPath.slice(separator + 1),
      };
      const photo = normalizePhoto(entry, parentFolder);
      photosRef.current.set(fullPath, photo);
      realtimeChangesRef.current.set(fullPath, photo);
    }

    syncPhotos();
  }, [syncPhotos]);

  useEffect(() => {
    activeRef.current = true;
    const channel = supabaseClient
      .channel(`storage-objects-${storageBucket}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "storage",
          table: "objects",
          filter: `bucket_id=eq.${storageBucket}`,
        },
        applyRealtimeChange,
      )
      .subscribe((status, subscriptionError) => {
        if (!activeRef.current) {
          return;
        }
        const statusMap = {
          SUBSCRIBED: "connected",
          CHANNEL_ERROR: "error",
          TIMED_OUT: "reconnecting",
          CLOSED: "reconnecting",
        };
        setRealtimeStatus(statusMap[status] || "connecting");
        if (subscriptionError) {
          console.error("Error de suscripción Supabase Realtime:", subscriptionError);
        }
      });

    if (!initialFetchStartedRef.current) {
      initialFetchStartedRef.current = true;
      void fetchPhotos();
    }

    return () => {
      activeRef.current = false;
      void supabaseClient.removeChannel(channel);
    };
  }, [applyRealtimeChange, fetchPhotos]);

  return {
    photos,
    loading,
    isComplete,
    error,
    realtimeStatus,
    refresh: fetchPhotos,
  };
}
