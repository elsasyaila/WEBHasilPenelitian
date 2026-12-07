/**
 * Klien Supabase untuk penyimpanan persisten (Postgres + Storage).
 *
 * Kredensial dibaca dari environment Vite. Tanpa kredensial, dashboard tetap
 * berjalan namun fitur unggah dinonaktifkan — tidak ada penyimpanan lokal
 * yang berpura-pura permanen.
 */

import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const DOCUMENTATION_BUCKET = 'documentation';
export const DOCUMENTATION_TABLE = 'documentation';

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, { auth: { persistSession: false } })
  : null;
