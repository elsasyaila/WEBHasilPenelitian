/**
 * Penanganan galat terpusat. Modul lain cukup memanggil `handleError` agar
 * kegagalan (misalnya dataset rusak) tidak menjatuhkan seluruh halaman.
 */

let notifier = null;

/** Didaftarkan oleh main.js setelah komponen notifikasi siap. */
export function setErrorNotifier(fn) {
  notifier = typeof fn === 'function' ? fn : null;
}

export function handleError(error, context = 'Aplikasi') {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[${context}]`, error);

  if (notifier) {
    notifier({
      variant: 'warn',
      title: `${context} gagal dimuat`,
      text: message,
    });
  }

  return message;
}

/** Bungkus fungsi agar galatnya tertangani dan mengembalikan fallback. */
export function withFallback(fn, fallback, context) {
  try {
    return fn();
  } catch (error) {
    handleError(error, context);
    return fallback;
  }
}
