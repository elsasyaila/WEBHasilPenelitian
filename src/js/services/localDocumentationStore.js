/**
 * Klien penyimpanan dokumentasi lokal (mode development).
 *
 * Server Vite menyimpan berkas di folder `data/documentation/`. Klien ini
 * dipakai hanya ketika Supabase belum dikonfigurasi.
 */

const API_URL = '/api/documentation';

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

function contentTypeFromName(name) {
  const extension = String(name ?? '').split('.').pop().toLowerCase();
  return CONTENT_TYPES_BY_EXTENSION[extension] || 'application/octet-stream';
}

function isJson(response) {
  return (response.headers.get('content-type') ?? '').includes('application/json');
}

async function readError(response) {
  if (isJson(response)) {
    try {
      const body = await response.json();
      if (body?.error) return body.error;
    } catch {
      /* respons JSON tidak valid */
    }
  }
  return `Penyimpanan lokal menolak permintaan (HTTP ${response.status}).`;
}

function unavailableError() {
  const error = new Error(
    'Server penyimpanan lokal tidak aktif. Jalankan dashboard dengan "npm run dev" agar foto dapat disimpan.',
  );
  error.code = 'LOCAL_API_UNAVAILABLE';
  return error;
}

export async function listLocalPhotos() {
  let response;
  try {
    response = await fetch(API_URL, { headers: { Accept: 'application/json' } });
  } catch {
    throw unavailableError();
  }
  if (!response.ok) throw new Error(await readError(response));
  if (!isJson(response)) throw unavailableError();
  return response.json();
}

export async function uploadLocalPhoto(file, caption = '', category = 'acak') {
  let response;
  try {
    response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': file.type || contentTypeFromName(file.name),
        'X-File-Name': encodeURIComponent(file.name),
        'X-Category': encodeURIComponent(category),
        'X-Caption': encodeURIComponent(caption.trim()),
      },
      body: file,
    });
  } catch {
    throw unavailableError();
  }
  if (!response.ok) throw new Error(await readError(response));
  if (!isJson(response)) throw unavailableError();
  return response.json();
}

export async function deleteLocalPhoto(photo) {
  let response;
  try {
    response = await fetch(`${API_URL}/${encodeURIComponent(photo.id)}`, { method: 'DELETE' });
  } catch {
    throw unavailableError();
  }
  if (!response.ok && response.status !== 204) throw new Error(await readError(response));
}
