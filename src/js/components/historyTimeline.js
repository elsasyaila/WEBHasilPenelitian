/**
 * Linimasa riwayat unggahan. Kosong sampai ada entri nyata dari sesi
 * berjalan atau registry dataset.
 */

import { emptyStateHtml } from './emptyState.js';
import { formatDateTimeWIB } from '../utils/dateUtils.js';

export function renderTimeline(container, entries = []) {
  if (!container) return;

  if (!entries.length) {
    container.innerHTML = emptyStateHtml({
      title: 'Belum ada riwayat unggahan',
      text: 'Setiap berkas yang dicatat akan muncul di sini beserta waktu pencatatan dalam WIB.',
      hint: 'Riwayat kosong',
      iconName: 'clock',
    });
    return;
  }

  container.innerHTML = `
    <ol class="timeline">
      ${entries
        .map(
          (entry) => `
        <li class="timeline__item timeline__item--done">
          <p class="timeline__date">${formatDateTimeWIB(entry.recordedAt)}</p>
          <p class="timeline__title">${entry.name}</p>
          <p class="timeline__text">${entry.categoryLabel}${entry.period ? ` · periode ${entry.period}` : ''} · menunggu penyimpanan</p>
        </li>`,
        )
        .join('')}
    </ol>`;
}
