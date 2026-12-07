/**
 * Validasi struktur dataset sebelum dipakai visualisasi.
 * Karena `requiredColumns` belum dikonfirmasi, validator hanya memeriksa
 * hal-hal netral: keberadaan baris, kolom periode, dan koordinat valid.
 */

export const KNOWN_PERIOD_CODES = ['J17', 'O17', 'J21', 'O21', 'J26', 'O26'];

export function validateRows(rows, requiredColumns = []) {
  const issues = [];

  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: false, issues: ['Dataset tidak memiliki baris data.'] };
  }

  if (requiredColumns.length > 0) {
    const headers = Object.keys(rows[0] ?? {});
    requiredColumns.forEach((column) => {
      if (!headers.includes(column)) {
        issues.push(`Kolom wajib "${column}" tidak ditemukan.`);
      }
    });
  }

  return { ok: issues.length === 0, issues };
}

export function validatePeriodValues(rows, column = 'period') {
  const invalid = rows
    .map((row) => row[column])
    .filter((value) => value && !KNOWN_PERIOD_CODES.includes(String(value).toUpperCase()));

  return {
    ok: invalid.length === 0,
    issues:
      invalid.length > 0
        ? [`Kode periode tidak dikenal: ${[...new Set(invalid)].join(', ')}`]
        : [],
  };
}

export function validateCoordinates(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}
