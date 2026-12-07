/**
 * Tabel antrean berkas pada sesi berjalan. Data hanya hidup di memori
 * peramban; tidak ada pengiriman ke server pada fase ini.
 */

import { emptyStateHtml, EMPTY_STATE_PRESETS } from './emptyState.js';
import { formatBytes } from '../utils/formatters.js';
import { formatDateTimeWIB } from '../utils/dateUtils.js';

export function renderUploadTable(container, entries = []) {
  if (!container) return;

  if (!entries.length) {
    container.innerHTML = emptyStateHtml({
      ...EMPTY_STATE_PRESETS.table,
      title: 'Belum ada berkas di antrean',
      text: 'Berkas yang lolos validasi akan tercatat di sini selama sesi berjalan.',
      hint: 'Antrean sesi kosong',
    });
    return;
  }

  container.innerHTML = `
    <div class="table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th scope="col">Berkas</th>
            <th scope="col">Kategori</th>
            <th scope="col">Periode</th>
            <th scope="col">Ukuran</th>
            <th scope="col">Dicatat (WIB)</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          ${entries
            .map(
              (entry) => `
            <tr>
              <td>${entry.name}</td>
              <td>${entry.categoryLabel}</td>
              <td class="is-mono">${entry.period ?? '—'}</td>
              <td class="is-num">${formatBytes(entry.size)}</td>
              <td class="is-mono">${formatDateTimeWIB(entry.recordedAt)}</td>
              <td><span class="pill pill--amber"><span class="dot"></span>Menunggu penyimpanan</span></td>
            </tr>`,
            )
            .join('')}
        </tbody>
      </table>
    </div>`;
}
