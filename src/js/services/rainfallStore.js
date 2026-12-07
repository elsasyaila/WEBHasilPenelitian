/**
 * Penyimpanan versi CSV curah hujan ERA5-Land.
 *
 * Bila Supabase dikonfigurasi, versi disimpan di tabel `rainfall_data`.
 * Bila belum, dashboard memakai API lokal yang menyimpan berkas dan metadata
 * di folder `data/rainfall/` — hanya tersedia saat `npm run dev`.
 */

import { supabase, isSupabaseConfigured } from './supabaseClient.js';

export const RAINFALL_TABLE = 'rainfall_data';
export const storageMode = isSupabaseConfigured ? 'supabase' : 'local';

const API_URL = '/api/rainfall';

function requireClient() {
  if (!supabase) {
    throw new Error('Penyimpanan Supabase belum dikonfigurasi.');
  }
  return supabase;
}

export function describeStorageError(error) {
  const message = String(error?.message ?? error ?? '').trim();

  if (error?.code === 'LOCAL_API_UNAVAILABLE' || /failed to fetch|networkerror|load failed/i.test(message)) {
    return storageMode === 'supabase'
      ? 'Tidak dapat menghubungi Supabase. Periksa koneksi internet dan URL proyek.'
      : 'Server penyimpanan lokal tidak aktif. Jalankan dashboard dengan "npm run dev" agar data dapat disimpan.';
  }
  if (/could not find the table|relation .*rainfall_data.* does not exist|PGRST205/i.test(message)) {
    return 'Tabel rainfall_data belum dibuat. Jalankan migrasi Supabase di supabase/migrations/.';
  }
  if (/row-level security|permission denied|not allowed|violates row-level/i.test(message)) {
    return 'Kebijakan akses Supabase menolak operasi ini. Periksa policy pada migrasi curah hujan.';
  }
  return message || 'Terjadi kesalahan pada penyimpanan curah hujan.';
}

async function readLocalError(response) {
  try {
    const body = await response.json();
    if (body?.error) return body.error;
  } catch {
    /* respons bukan JSON */
  }
  return `Penyimpanan lokal menolak permintaan (HTTP ${response.status}).`;
}

function unavailableError() {
  const error = new Error(
    'Server penyimpanan lokal tidak aktif. Jalankan dashboard dengan "npm run dev" agar data dapat disimpan.',
  );
  error.code = 'LOCAL_API_UNAVAILABLE';
  return error;
}

/** Daftar versi, terbaru lebih dulu. */
export async function listVersions(kind = null) {
  if (storageMode === 'local') {
    let response;
    try {
      response = await fetch(API_URL, { headers: { Accept: 'application/json' } });
    } catch {
      throw unavailableError();
    }
    if (!response.ok) throw new Error(await readLocalError(response));
    const data = await response.json();
    return kind ? data.filter((row) => row.kind === kind) : data;
  }

  const client = requireClient();
  let query = client.from(RAINFALL_TABLE).select('id,kind,file_name,file_size,uploaded_at,content').order('uploaded_at', { ascending: false });
  if (kind) query = query.eq('kind', kind);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

/** Simpan satu versi baru. */
export async function uploadVersion({ kind, file_name, content }) {
  if (storageMode === 'local') {
    let response;
    try {
      response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, file_name, content }),
      });
    } catch {
      throw unavailableError();
    }
    if (!response.ok) throw new Error(await readLocalError(response));
    return response.json();
  }

  const client = requireClient();
  const { data, error } = await client
    .from(RAINFALL_TABLE)
    .insert({ kind, file_name, content, file_size: new Blob([content]).size })
    .select('id,kind,file_name,file_size,uploaded_at,content')
    .single();
  if (error) throw error;
  return data;
}