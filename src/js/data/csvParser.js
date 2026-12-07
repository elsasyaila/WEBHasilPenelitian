/**
 * Pembungkus PapaParse untuk membaca CSV penelitian.
 * Mengembalikan baris apa adanya; pembersihan tipe dilakukan normalizer.
 */

import Papa from 'papaparse';

export function parseCsvText(text, options = {}) {
  const result = Papa.parse(text.trim(), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
    dynamicTyping: false,
    ...options,
  });

  return {
    rows: result.data ?? [],
    headers: result.meta?.fields ?? [],
    errors: result.errors ?? [],
    delimiter: result.meta?.delimiter ?? ',',
  };
}

export function parseCsvFile(file, options) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (header) => header.trim(),
      complete: (result) =>
        resolve({
          rows: result.data ?? [],
          headers: result.meta?.fields ?? [],
          errors: result.errors ?? [],
        }),
      error: (error) => reject(error),
      ...options,
    });
  });
}
