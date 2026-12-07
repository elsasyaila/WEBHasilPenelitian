/**
 * Empty state profesional. Dipakai ketika dataset belum diunggah, bukan
 * sebagai pengganti angka hasil penelitian.
 */

import { icon } from './icons.js';

export function emptyStateHtml({
  title = 'Dataset belum tersedia',
  text = 'Data untuk tampilan ini belum diunggah ke sistem.',
  hint = '',
  iconName = 'database',
  variant = '',
  centered = false,
} = {}) {
  return `
    <div class="empty${variant ? ` empty--${variant}` : ''}${centered ? ' empty--center' : ''}">
      <span class="empty__icon" aria-hidden="true">${icon(iconName)}</span>
      <p class="empty__title">${title}</p>
      <p class="empty__text">${text}</p>
      ${hint ? `<span class="empty__hint">${hint}</span>` : ''}
    </div>`;
}

export function createEmptyState(options) {
  const wrapper = document.createElement('div');
  wrapper.innerHTML = emptyStateHtml(options).trim();
  return wrapper.firstElementChild;
}

export function mountEmptyState(container, options) {
  if (!container) return null;
  container.innerHTML = emptyStateHtml(options);
  return container.firstElementChild;
}

export const EMPTY_STATE_PRESETS = {
  chart: {
    title: 'Belum ada data untuk divisualisasikan',
    text: 'Grafik akan muncul otomatis setelah berkas dataset periode ini diunggah dan lolos validasi.',
    hint: 'Menunggu unggahan dataset',
    iconName: 'chart',
  },
  map: {
    title: 'Layer peta belum tersedia',
    text: 'Basemap satelit aktif tanpa layer tematik. Layer sebaran FMD akan tampil setelah GeoJSON periode ini diunggah.',
    hint: 'Menunggu layer GeoJSON',
    iconName: 'layers',
  },
  gallery: {
    title: 'Belum ada dokumentasi',
    text: 'Foto kegiatan penelitian akan ditampilkan di sini setelah diunggah.',
    hint: 'Menunggu unggahan foto',
    iconName: 'imageOff',
  },
  table: {
    title: 'Tabel masih kosong',
    text: 'Baris data akan muncul setelah dataset terdaftar pada periode yang dipilih.',
    hint: 'Menunggu dataset',
    iconName: 'grid',
  },
};
