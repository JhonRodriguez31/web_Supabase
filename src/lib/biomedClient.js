
// Un unico cliente Supabase en todo React: galeria, registro e historial.
// Usa solo la clave publicable de Vite (nunca service_role/device tokens).
import { supabaseClient } from './supabaseClient.js';

export const biomedSupabase = supabaseClient;
export const biomedConfigError = '';
