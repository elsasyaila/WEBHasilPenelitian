/**
 * Pemrosesan data curah hujan ERA5-Land.
 *
 * Modul ini hanya membaca dan menormalisasi data dari CSV; tidak membuat
 * angka baru. Validasi kolom mengembalikan pesan yang menyebut kolom
 * yang ditemukan dan yang dibutuhkan bila tidak cocok.
 */

import { parseCsvText } from './csvParser.js';

export const DAILY_REQUIRED = ['Tanggal', 'Curah_Hujan_mm'];
export const ACCUM_REQUIRED = ['Periode', 'Tanggal_Citra', 'Hujan_7hari_mm', 'Hujan_30hari_mm'];

export function parseDailyCsv(text) {
  const parsed = parseCsvText(text.replace(/^\uFEFF/, ''));
  const headers = parsed.headers ?? [];
  const missing = DAILY_REQUIRED.filter((column) => !headers.includes(column));
  if (missing.length) {
    throw new Error(
      `Kolom wajib tidak ditemukan: ${missing.join(', ')}. Kolom terdeteksi: ${headers.join(', ') || '(kosong)'}.`,
    );
  }
  if (!parsed.rows.length) throw new Error('CSV tidak berisi baris data.');

  const rows = parsed.rows
    .map((row) => {
      const tanggal = String(row.Tanggal ?? '').trim();
      const value = Number(String(row.Curah_Hujan_mm ?? '').replace(',', '.'));
      if (!tanggal || !Number.isFinite(value)) return null;
      return { tanggal, value };
    })
    .filter(Boolean);

  if (!rows.length) throw new Error('Tidak ada baris data valid (tanggal/nilai).');
  return rows;
}

export function parseAccumulationCsv(text) {
  const parsed = parseCsvText(text.replace(/^\uFEFF/, ''));
  const headers = parsed.headers ?? [];
  const missing = ACCUM_REQUIRED.filter((column) => !headers.includes(column));
  if (missing.length) {
    throw new Error(
      `Kolom wajib tidak ditemukan: ${missing.join(', ')}. Kolom terdeteksi: ${headers.join(', ') || '(kosong)'}.`,
    );
  }
  if (!parsed.rows.length) throw new Error('CSV tidak berisi baris data.');

  const rows = parsed.rows
    .map((row) => {
      const periode = String(row.Periode ?? '').trim();
      const tanggalCitra = String(row.Tanggal_Citra ?? '').trim();
      const h7 = Number(String(row.Hujan_7hari_mm ?? '').replace(',', '.'));
      const h30 = Number(String(row.Hujan_30hari_mm ?? '').replace(',', '.'));
      if (!periode || !Number.isFinite(h7) || !Number.isFinite(h30)) return null;
      return { periode, tanggalCitra, h7, h30 };
    })
    .filter(Boolean);

  if (!rows.length) throw new Error('Tidak ada baris data valid (periode/nilai).');
  return rows;
}

export function computeDailyStats(rows) {
  if (!rows?.length) return null;
  const values = rows.map((row) => row.value);
  const sum = values.reduce((acc, value) => acc + value, 0);
  return {
    average: sum / values.length,
    max: Math.max(...values),
    min: Math.min(...values),
    count: values.length,
    maxDate: rows[values.indexOf(Math.max(...values))]?.tanggal ?? null,
  };
}

export function topAccumulationPeriod(rows) {
  if (!rows?.length) return null;
  let top = rows[0];
  for (const row of rows) {
    if (row.h30 > top.h30) top = row;
  }
  return top;
}