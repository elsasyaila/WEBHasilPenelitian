/**
 * Topbar: konteks halaman, status sistem, dan identitas pengguna.
 */

import { appConfig, getPageMeta } from '../config/appConfig.js';
import { datasetRegistry } from '../config/dataCatalog.js';
import { icon } from './icons.js';

export function renderTopbar(container, pageKey = 'overview') {
  if (!container) return;

  const meta = getPageMeta(pageKey);
  const { user } = appConfig;
  const system = datasetRegistry.length
    ? {
        label: 'Sumber data',
        value: 'Baseline GeoJSON',
        state: 'live',
        secondaryLabel: 'Berkas terdaftar',
        secondaryValue: String(datasetRegistry.length),
      }
    : appConfig.system;

  container.innerHTML = `
    <button class="topbar__menu" type="button" data-nav-toggle
            aria-label="Buka navigasi" aria-expanded="false" aria-controls="sidebar">
      ${icon('menu')}
    </button>

    <div class="topbar__titles">
      <div class="topbar__crumb">
        <span>Cisadane Research</span>
        <span aria-hidden="true">/</span>
        <strong>${meta.crumb}</strong>
      </div>
      <p class="topbar__title">${meta.title}</p>
    </div>

    <div class="topbar__actions">
      <div class="user-chip">
        <span class="user-chip__avatar" aria-hidden="true">${user.initials}</span>
        <span class="user-chip__meta">
          <span class="user-chip__name">${user.name}</span>
          <span class="user-chip__role">${user.role}</span>
        </span>
      </div>
    </div>
  `;
}
