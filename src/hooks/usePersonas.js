import { useCallback, useEffect, useRef, useState } from "react";
import { BUCKET_NAME, storage, supabaseClient } from "../lib/supabaseClient.js";

const PERSONAS_TABLE = "personas";
const PERSONAS_COLUMNS = [
  "persona_id",
  "nombre_o_alias",
  "edad",
  "fecha_registro",
  "foto_path",
  "consentimiento_fotografia",
  "consentimiento_nube",
  "fecha_subida",
].join(",");
const PERSONAS_PAGE_SIZE = 1000;
const PLACEHOLDER_IMAGE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#102317"/><stop offset="1" stop-color="#050806"/></linearGradient></defs><rect width="640" height="480" fill="url(#g)"/><path d="M0 80h640M0 160h640M0 240h640M0 320h640M0 400h640M80 0v480M160 0v480M240 0v480M320 0v480M400 0v480M480 0v480M560 0v480" stroke="#39ff14" stroke-opacity=".08"/><circle cx="320" cy="210" r="58" fill="#00ff66" fill-opacity=".08" stroke="#39ff14" stroke-opacity=".65" stroke-width="3"/><path d="M230 360c12-62 45-94 90-94s78 32 90 94" fill="none" stroke="#39ff14" stroke-opacity=".65" stroke-width="4"/><text x="320" y="425" fill="#75e892" font-family="monospace" font-size="16" text-anchor="middle" letter-spacing="4">NO IMAGE SIGNAL</text></svg>',
)}`;

function normalizePersona(row) {
  const photoPath = typeof row.foto_path === "string" ? row.foto_path.trim() : "";
  const name = row.nombre_o_alias?.trim() || "Sin nombre";

  return {
    ...row,
    nombre_o_alias: name,
    id: row.persona_id,
    name: row.persona_id,
    fullPath: photoPath,
    folder: name,
    publicUrl: photoPath
      ? supabaseClient.storage.from(BUCKET_NAME).getPublicUrl(photoPath).data.publicUrl
      : PLACEHOLDER_IMAGE,
  };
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

export function usePersonas() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState("connecting");
  const photosRef = useRef(new Map());
  const realtimeChangesRef = useRef(new Map());
  const fetchInProgressRef = useRef(false);
  const activeRef = useRef(false);
  const requestIdRef = useRef(0);

  const syncPhotos = useCallback(() => {
    if (!activeRef.current) {
      return;
    }
    setPhotos([...photosRef.current.values()].sort((a, b) => {
      const dateA = new Date(a.fecha_subida || a.fecha_registro || 0).getTime();
      const dateB = new Date(b.fecha_subida || b.fecha_registro || 0).getTime();
      return dateB - dateA;
    }));
  }, []);

  const fetchPhotos = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    realtimeChangesRef.current.clear();
    fetchInProgressRef.current = true;
    setLoading(true);
    setIsComplete(false);
    setError(null);

    try {
      const rows = [];
      let offset = 0;
      while (true) {
        const { data, error: queryError } = await supabaseClient
          .from(PERSONAS_TABLE)
          .select(PERSONAS_COLUMNS)
          .order("fecha_subida", { ascending: false })
          .range(offset, offset + PERSONAS_PAGE_SIZE - 1);

        if (queryError) {
          throw queryError;
        }
        rows.push(...(data || []));
        if (!data || data.length < PERSONAS_PAGE_SIZE) {
          break;
        }
        offset += PERSONAS_PAGE_SIZE;
      }
      if (!activeRef.current || requestId !== requestIdRef.current) {
        return;
      }

      const nextPhotos = new Map(rows.map((row) => {
        const persona = normalizePersona(row);
        return [persona.persona_id, persona];
      }));
      for (const [personaId, persona] of realtimeChangesRef.current) {
        if (persona) {
          nextPhotos.set(personaId, normalizePersona(persona));
        } else {
          nextPhotos.delete(personaId);
        }
      }

      photosRef.current = nextPhotos;
      realtimeChangesRef.current.clear();
      syncPhotos();
      setIsComplete(true);
    } catch (fetchError) {
      if (activeRef.current && requestId === requestIdRef.current) {
        fetchInProgressRef.current = false;
        realtimeChangesRef.current.clear();
        setError(fetchError);
        setIsComplete(true);
        console.error("Error exacto al consultar public.personas:", summarizeError(fetchError));
      }
    } finally {
      if (activeRef.current && requestId === requestIdRef.current) {
        fetchInProgressRef.current = false;
        setLoading(false);
      }
    }
  }, [syncPhotos]);

  const applyRealtimeChange = useCallback((payload) => {
    if (!activeRef.current) {
      return;
    }

    const row = payload.eventType === "DELETE" ? payload.old : payload.new;
    const personaId = row?.persona_id;
    if (!personaId) {
      console.warn("Evento Realtime de public.personas sin persona_id:", payload);
      return;
    }

    if (payload.eventType === "DELETE") {
      photosRef.current.delete(personaId);
      if (fetchInProgressRef.current) {
        realtimeChangesRef.current.set(personaId, null);
      }
    } else {
      const persona = normalizePersona(row);
      photosRef.current.set(personaId, persona);
      if (fetchInProgressRef.current) {
        realtimeChangesRef.current.set(personaId, row);
      }
    }

    syncPhotos();
  }, [syncPhotos]);

  useEffect(() => {
    activeRef.current = true;
    const channel = supabaseClient
      .channel("personas-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: PERSONAS_TABLE,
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

    void fetchPhotos();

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
