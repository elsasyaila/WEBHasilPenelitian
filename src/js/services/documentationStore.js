/**
 * Penyimpanan dokumentasi penelitian.
 *
 * Bila Supabase dikonfigurasi, foto diunggah ke Storage (bucket
 * "documentation") dan metadatanya dicatat di tabel "documentation". Bila
 * belum, dashboard memakai API lokal yang menyimpan berkas dan metadata di
 * folder `data/documentation/` — hanya tersedia saat `npm run dev`.
 */

import {
  supabase,
  isSupabaseConfigured,
  DOCUMENTATION_BUCKET,
  DOCUMENTATION_TABLE,
} from './supabaseClient.js';
import { listLocalPhotos, uploadLocalPhoto, deleteLocalPhoto } from './localDocumentationStore.js';

const SELECT_COLUMNS = 'id,storage_path,file_name,mime_type,file_size,category,caption,uploaded_at';

const CONTENT_TYPES_BY_EXTENSION = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  bmp: 'image/bmp',
  heic: 'image/heic',
  heif: 'image/heif',
};

function contentTypeOf(file) {
  if (file?.type) return file.type;
  const extension = String(file?.name ?? '').split('.').pop().toLowerCase();
  return CONTENT_TYPES_BY_EXTENSION[extension] || 'application/octet-stream';
}

export const storageMode = isSupabaseConfigured ? 'supabase' : 'local';

function requireClient() {
  if (!supabase) {
    throw new Error('Penyimpanan Supabase belum dikonfigurasi.');
  }
  return supabase;
}

function getPublicUrl(path) {
  return supabase.storage.from(DOCUMENTATION_BUCKET).getPublicUrl(path).data.publicUrl;
}

function extensionOf(file) {
  const fromName = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
  if (fromName) return fromName.replace(/[^a-z0-9]/g, '') || 'jpg';
  const fromType = (file.type.split('/')[1] ?? '').toLowerCase();
  return fromType === 'jpeg' ? 'jpg' : fromType || 'jpg';
}

/** Pesan error yang bisa ditampilkan apa adanya ke pengguna. */
export function describeStorageError(error) {
  const message = String(error?.message ?? error ?? '').trim();

  if (error?.code === 'LOCAL_API_UNAVAILABLE' || /failed to fetch|networkerror|load failed/i.test(message)) {
    return storageMode === 'supabase'
      ? 'Tidak dapat menghubungi Supabase. Periksa koneksi internet dan URL proyek.'
      : 'Server penyimpanan lokal tidak aktif. Jalankan dashboard dengan "npm run dev" agar foto dapat disimpan.';
  }
  if (/could not find the table|relation .*documentation.* does not exist|PGRST205/i.test(message)) {
    return 'Tabel documentation belum dibuat. Jalankan migrasi Supabase di supabase/migrations/.';
  }
  if (/bucket not found/i.test(message)) {
    return 'Bucket storage "documentation" belum dibuat. Jalankan migrasi Supabase terlebih dahulu.';
  }
  if (/row-level security|permission denied|not allowed|violates row-level/i.test(message)) {
    return 'Kebijakan akses Supabase menolak operasi ini. Periksa policy pada migrasi dokumentasi.';
  }
  if (/exceeded the maximum allowed size|payload too large|413|melebihi batas 15 mb/i.test(message)) {
    return 'Berkas terlalu besar. Maksimal 15 MB per foto.';
  }
  return message || 'Terjadi kesalahan pada penyimpanan dokumentasi.';
}

/** Daftar foto terbaru lebih dulu, dari backend yang aktif. */
export async function listPhotos() {
  if (storageMode === 'local') return listLocalPhotos();

  const client = requireClient();
  const { data, error } = await client
    .from(DOCUMENTATION_TABLE)
    .select(SELECT_COLUMNS)
    .order('uploaded_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => ({ ...row, url: getPublicUrl(row.storage_path) }));
}

/**
 * Unggah satu foto lalu catat metadatanya.
 * Bila pencatatan metadata Supabase gagal, berkas yang sudah terunggah
 * dibersihkan agar tidak menjadi sampah di storage.
 */
export async function uploadPhoto(file, caption = '', category = 'acak') {
  if (storageMode === 'local') return uploadLocalPhoto(file, caption, category);

  const client = requireClient();

  const now = new Date();
  const folder = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const path = `${folder}/${crypto.randomUUID()}.${extensionOf(file)}`;

  const { error: uploadError } = await client.storage
    .from(DOCUMENTATION_BUCKET)
    .upload(path, file, {
      contentType: contentTypeOf(file),
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data, error } = await client
    .from(DOCUMENTATION_TABLE)
    .insert({
      storage_path: path,
      file_name: file.name,
      mime_type: contentTypeOf(file),
      file_size: file.size,
      category,
      caption: category === 'sampah' ? '' : caption.trim(),
    })
    .select(SELECT_COLUMNS)
    .single();

  if (error) {
    try {
      await client.storage.from(DOCUMENTATION_BUCKET).remove([path]);
    } catch {
      /* pembersihan berkas yatim bersifat best effort */
    }
    throw error;
  }

  return { ...data, url: getPublicUrl(path) };
}

/** Hapus foto dari backend aktif. */
export async function deletePhoto(photo) {
  if (storageMode === 'local') return deleteLocalPhoto(photo);

  const client = requireClient();

  const { error } = await client.from(DOCUMENTATION_TABLE).delete().eq('id', photo.id);
  if (error) throw error;

  const { error: storageError } = await client.storage
    .from(DOCUMENTATION_BUCKET)
    .remove([photo.storage_path]);

  if (storageError) {
    console.warn('[dokumentasi] metadata terhapus, berkas storage gagal dihapus', storageError);
  }
}
