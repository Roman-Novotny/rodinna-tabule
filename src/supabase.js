// Jediné místo, kde se vytváří připojení k Supabase.
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Když chybí nastavení, aplikace ukáže hlášku místo pádu (viz App.jsx)
export const isConfigured = Boolean(url && key);

export const supabase = createClient(url || "http://localhost", key || "chybi-klic");
