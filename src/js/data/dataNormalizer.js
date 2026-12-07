/**
 * Normalisasi baris CSV: kunci kolom dirapikan, kode periode diseragamkan,
 * dan kolom numerik dikonversi tanpa mengubah nilai aslinya.
 */

import { toNumber } from '../utils/formatters.js';
import { getPeriod } from '../config/periods.js';

const NUMERIC_HINTS = ['area', 'luas', 'pixel', 'piksel', 'count', 'jumlah', 'rainfall', 'curah', 'index', 'indeks'];

function isNumericColumn(column) {
  const lower = column.toLowerCase();
  return NUMERIC_HINTS.some((hint) => lower.includes(hint));
}

export function normalizeRows(rows) {
  if (!Array.isArray(rows)) return [];

  return rows
    .filter((row) => row && Object.keys(row).length > 0)
    .map((row) => {
      const normalized = {};

      Object.entries(row).forEach(([key, value]) => {
        const cleanKey = key.trim();
        if (value === '' || value === null || value === undefined) return;

        if (cleanKey.toLowerCase() === 'period') {
          const period = getPeriod(String(value).trim().toUpperCase());
          normalized.period = period ? period.code : String(value).trim().toUpperCase();
          return;
        }

        normalized[cleanKey] = isNumericColumn(cleanKey) ? toNumber(value) : String(value).trim();
      });

      return normalized;
    });
}

/** Urutkan baris mengikuti urutan enam periode penelitian. */
export function sortByPeriod(rows) {
  const order = ['J17', 'O17', 'J21', 'O21', 'J26', 'O26'];
  return [...rows].sort(
    (a, b) => order.indexOf(a.period) - order.indexOf(b.period),
  );
}

export function groupRowsByPeriod(rows) {
  return rows.reduce((acc, row) => {
    const key = row.period ?? 'unknown';
    acc[key] = acc[key] ?? [];
    acc[key].push(row);
    return acc;
  }, {});
}
