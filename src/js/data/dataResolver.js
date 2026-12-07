/**
 * Resolver dataset: satu pintu untuk mengambil data berdasarkan kategori
 * dan periode. Selama registry kosong, semua pemanggil menerima
 * `{ status: 'empty' }` sehingga UI menampilkan empty state — bukan data
 * contoh yang menyerupai hasil penelitian.
 */

import { datasetRegistry } from '../config/dataCatalog.js';

export const DATA_STATUS = {
  READY: 'ready',
  EMPTY: 'empty',
  ERROR: 'error',
};

function matchesPeriod(dataset, periodCode) {
  if (!periodCode) return true;
  if (Array.isArray(dataset.periods)) return dataset.periods.includes(periodCode);
  return dataset.period === periodCode;
}

/**
 * @param {string} categoryId - id kategori dari dataCatalog
 * @param {{ period?: string, version?: string }} [options]
 */
export function resolveDataset(categoryId, options = {}) {
  const candidates = datasetRegistry.filter(
    (dataset) => dataset.category === categoryId && matchesPeriod(dataset, options.period),
  );

  if (candidates.length === 0) {
    return {
      status: DATA_STATUS.EMPTY,
      category: categoryId,
      period: options.period ?? null,
      rows: [],
      geojson: null,
      meta: null,
    };
  }

  const dataset = options.version
    ? candidates.find((item) => item.version === options.version) ?? candidates[0]
    : candidates[candidates.length - 1];

  return {
    status: DATA_STATUS.READY,
    category: categoryId,
    period: options.period ?? null,
    rows: dataset.rows ?? [],
    geojson: dataset.geojson ?? null,
    meta: dataset,
  };
}

export function hasRows(result) {
  return result?.status === DATA_STATUS.READY && Array.isArray(result.rows) && result.rows.length > 0;
}

export function hasGeometry(result) {
  return Boolean(result?.geojson?.features?.length);
}

/** Grafik hanya dirender jika ada baris data nyata. */
export function hasChartData(rows) {
  return Array.isArray(rows) && rows.length > 0;
}

export function registerDataset(dataset) {
  if (!dataset?.id || !dataset?.category) {
    throw new Error('Dataset harus memiliki id dan category.');
  }
  datasetRegistry.push(dataset);
  return dataset;
}
