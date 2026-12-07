/**
 * Utilitas berkas: ekstraksi ekstensi, validasi terhadap kategori dataset,
 * dan pembacaan teks untuk pratinjau. Tidak ada proses unggah jaringan.
 */

export const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

export function getExtension(filename = '') {
  const index = filename.lastIndexOf('.');
  return index === -1 ? '' : filename.slice(index).toLowerCase();
}

export function getBaseName(filename = '') {
  return filename.replace(/\.[^.]+$/, '');
}

/**
 * Validasi berkas terhadap definisi kategori katalog.
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateFile(file, category) {
  if (!file) {
    return { valid: false, message: 'Tidak ada berkas yang dipilih.' };
  }

  if (file.size === 0) {
    return { valid: false, message: 'Berkas kosong (0 byte).' };
  }

  if (file.size > MAX_FILE_BYTES) {
    return { valid: false, message: 'Ukuran berkas melebihi batas 25 MB.' };
  }

  if (category?.extensions?.length) {
    const extension = getExtension(file.name);
    if (!category.extensions.includes(extension)) {
      return {
        valid: false,
        message: `Format ${extension || 'tidak dikenal'} tidak sesuai. Kategori ini menerima ${category.extensions.join(', ')}.`,
      };
    }
  }

  return { valid: true };
}

/** Baca potongan awal berkas teks untuk pratinjau tabel (maks. 64 KB). */
export function readTextPreview(file, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    const slice = file.slice(0, maxBytes);
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca berkas.'));
    reader.readAsText(slice);
  });
}

export function isTabularFile(filename = '') {
  return ['.csv', '.geojson', '.json'].includes(getExtension(filename));
}
