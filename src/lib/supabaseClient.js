import { createClient } from "@supabase/supabase-js";

const { VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_BUCKET } = import.meta.env;

if (!VITE_SUPABASE_URL || !VITE_SUPABASE_PUBLISHABLE_KEY) {
  throw new Error(
    "Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY en el archivo .env.",
  );
}

export const supabaseClient = createClient(VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY);
export const BUCKET_NAME = VITE_SUPABASE_BUCKET || "patient-photos";
export const storageBucket = BUCKET_NAME;
export const storage = supabaseClient.storage.from(BUCKET_NAME);
