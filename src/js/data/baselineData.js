/**
 * Akses data baseline (GeoJSON per periode) yang tersimpan di
 * `public/data/baseline/geojson`.
 *
 * Ringkasan turunan (jumlah fitur, luas poligon, statistik nilai, sampel
 * warna legenda) dibaca dari `baselineSummary.json` yang dihasilkan
 * `scripts/build-baseline-summary.mjs` — bukan angka yang ditulis manual.
 * Geometri lengkap tetap diambil sesuai kebutuhan halaman (lazy + cache).
 */

import summary from './baselineSummary.json';
import { periods } from '../config/periods.js';

const PERIOD_ORDER = periods.map((period) => period.code);
const ENTRIES = summary.entries;

export const BASELINE_SOURCE = summary.source;
export const BASELINE_CATEGORIES = ['fmd_classification', 'fdi'];

/** Alias kategori agar GeoJSON RGB/FMD dapat dipanggil dengan nama umum. */
const CATEGORY_ALIASES = {
  rgb: 'rgb',
  RGB: 'rgb',
  'RGB': 'rgb',
  fmd: 'fmd_classification',
  FMD: 'fmd_classification',
  fmd_classification: 'fmd_classification',
};

function normalizeCategory(category) {
  return CATEGORY_ALIASES[category] ?? category;
}

function sortByPeriod(entries) {
  return [...entries].sort(
    (a, b) => PERIOD_ORDER.indexOf(a.period) - PERIOD_ORDER.indexOf(b.period),
  );
}

export function getBaselineEntries(category) {
  const normalized = normalizeCategory(category);
  return sortByPeriod(ENTRIES.filter((entry) => entry.category === normalized));
}

export function getBaselineEntry(category, period) {
  const normalized = normalizeCategory(category);
  return ENTRIES.find((entry) => entry.category === normalized && entry.period === period) ?? null;
}

export function getBaselinePeriods(category) {
  return getBaselineEntries(normalizeCategory(category)).map((entry) => entry.period);
}

export function getLatestBaselineEntry(category) {
  const entries = getBaselineEntries(normalizeCategory(category));
  return entries[entries.length - 1] ?? null;
}

/** Baris luas sebaran FMD per periode (dihitung dari geometri poligon). */
export function getFmdAreaRows() {
  return getBaselineEntries('fmd_classification').map((entry) => ({
    period: entry.period,
    area_m2: entry.area_m2,
    nominal_area_m2: entry.nominal_area_m2 ?? null,
  }));
}

/** Baris jumlah poligon sebaran FMD per periode. */
export function getFmdPolygonRows() {
  return getBaselineEntries('fmd_classification').map((entry) => ({
    period: entry.period,
    polygons: entry.features,
    area_m2: entry.area_m2,
  }));
}

/** Baris rata-rata nilai indeks per periode: `{ period, ndvi: 0.12 }`. */
export function getIndexRows(category) {
  const normalized = normalizeCategory(category);
  return getBaselineEntries(normalized).map((entry) => ({
    period: entry.period,
    [normalized]: entry.value?.mean ?? null,
  }));
}

const geometryCache = new Map();

/**
 * Muat GeoJSON satu periode. Hasil (termasuk kegagalan) di-cache agar
 * perpindahan periode tidak memicu unduhan berulang.
 *
 * @returns {Promise<{ status: 'ready'|'empty'|'error', entry: object|null, geojson: object|null, error?: Error }>}
 */
export async function loadBaselineGeoJson(category, period) {
  const normalized = normalizeCategory(category);
  const entry = getBaselineEntry(normalized, period);

  if (!entry) {
    return { status: 'empty', entry: null, geojson: null };
  }

  const fileUrl = (import.meta.env.BASE_URL || '/') + String(entry.file).replace(/^\/+/, '');

  if (!geometryCache.has(fileUrl)) {
    const request = fetch(fileUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((geojson) => ({
        status: geojson?.features?.length ? 'ready' : 'empty',
        entry,
        geojson: geojson?.features?.length ? geojson : null,
      }))
      .catch((error) => {
        geometryCache.delete(fileUrl);
        return { status: 'error', entry, geojson: null, error };
      });

    geometryCache.set(fileUrl, request);
  }

  return geometryCache.get(entry.file);
}
