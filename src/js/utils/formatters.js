/**
 * Formatter angka dan satuan. Semua fungsi aman terhadap nilai kosong:
 * data yang belum tersedia ditampilkan sebagai "—", bukan angka rekaan.
 */

export const EMPTY_VALUE = '—';

const numberFormatter = new Intl.NumberFormat('id-ID');
const decimalFormatter = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const compactFormatter = new Intl.NumberFormat('id-ID', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

function isBlank(value) {
  return value === null || value === undefined || value === '' || Number.isNaN(value);
}

export function formatNumber(value) {
  if (isBlank(value)) return EMPTY_VALUE;
  return numberFormatter.format(Number(value));
}

export function formatDecimal(value, digits = 1) {
  if (isBlank(value)) return EMPTY_VALUE;
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(Number(value));
}

export function formatCompact(value) {
  if (isBlank(value)) return EMPTY_VALUE;
  return compactFormatter.format(Number(value));
}

export function formatPercent(value, digits = 1) {
  if (isBlank(value)) return EMPTY_VALUE;
  return `${formatDecimal(value, digits)}%`;
}

/** Luas dalam m², dikonversi ke ha bila nilainya besar. */
export function formatArea(squareMeters) {
  if (isBlank(squareMeters)) return EMPTY_VALUE;
  const value = Number(squareMeters);
  if (value >= 10000) {
    return `${formatDecimal(value / 10000, 2)} ha`;
  }
  return `${formatNumber(value)} m²`;
}

export function formatBytes(bytes) {
  if (isBlank(bytes)) return EMPTY_VALUE;
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = Number(bytes);
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${formatDecimal(value, value >= 10 ? 0 : 1)} ${units[unit]}`;
}

export function formatCoordinate(value) {
  if (isBlank(value)) return EMPTY_VALUE;
  return Number(value).toFixed(5);
}

/** Ganti nilai kosong dengan penanda standar. */
export function orEmpty(value) {
  return isBlank(value) ? EMPTY_VALUE : value;
}

export function toNumber(value) {
  if (isBlank(value)) return null;
  const parsed = Number(String(value).replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
}
