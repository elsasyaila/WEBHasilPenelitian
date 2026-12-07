/**
 * Utilitas tanggal. Waktu disimpan sebagai UTC ISO string, tetapi selalu
 * ditampilkan dalam zona waktu Asia/Jakarta (WIB).
 */

export const DISPLAY_TIMEZONE = 'Asia/Jakarta';
export const DISPLAY_TIMEZONE_LABEL = 'WIB';

const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: DISPLAY_TIMEZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: DISPLAY_TIMEZONE,
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: DISPLAY_TIMEZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

export function nowUtc() {
  return new Date().toISOString();
}

export function formatDateTimeWIB(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return `${dateTimeFormatter.format(date).replace('.', ':')} ${DISPLAY_TIMEZONE_LABEL}`;
}

export function formatDateWIB(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return dateFormatter.format(date);
}

export function formatDateShort(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return shortDateFormatter.format(date);
}

/** "baru saja", "12 menit lalu", "3 hari lalu" — untuk riwayat unggahan. */
export function formatRelative(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  const diffMs = Date.now() - date.getTime();
  const minutes = Math.round(diffMs / 60000);

  if (minutes < 1) return 'baru saja';
  if (minutes < 60) return `${minutes} menit lalu`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;

  const days = Math.round(hours / 24);
  if (days < 30) return `${days} hari lalu`;

  return formatDateShort(date);
}
