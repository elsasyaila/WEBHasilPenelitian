/**
 * Panel kontrol layer peta: peta dasar satelit (statis), citra RGB opsional,
 * dan layer hasil pengolahan. Setiap layer punya checkbox aktif/nonaktif dan
 * slider transparansi. Status "belum tersedia" ditampilkan apa adanya.
 */

import L from 'leaflet';

function rowHtml(layer) {
  const disabled = layer.available ? '' : ' disabled';
  const checked = layer.available && layer.checked ? ' checked' : '';
  const opacity = Math.round((layer.opacity ?? 1) * 100);
  const hint = layer.hint ? `<span class="layer-row__hint">${layer.hint}</span>` : '';
  const note = layer.note ? `<p class="layer-row__note">${layer.note}</p>` : '';

  return `
    <div class="layer-row" data-layer-id="${layer.id}">
      <label class="layer-row__head">
        <input type="checkbox" data-layer-check${checked}${disabled} />
        <span class="layer-row__text">
          <span class="layer-row__label">${layer.label}</span>
          ${hint}
        </span>
      </label>
      <div class="layer-row__slider">
        <input type="range" min="0" max="100" step="5" value="${opacity}"
               data-layer-opacity aria-label="Transparansi ${layer.label}"${disabled} />
        <span class="layer-row__value" data-layer-value>${opacity}%</span>
      </div>
      ${note}
    </div>`;
}

export function createLayerControl(shell, { onToggle, onOpacity, collapsed = null } = {}) {
  if (!shell) return null;

  const panel = document.createElement('div');
  panel.className = 'layer-panel';
  panel.innerHTML = `
    <button class="layer-panel__head" type="button" aria-expanded="true" data-layer-collapse>
      <span class="layer-panel__title">Layer peta</span>
      <svg class="layer-panel__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor"
           stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m6 9 6 6 6-6"/>
      </svg>
    </button>
    <div class="layer-panel__body">
      <div class="layer-panel__base">
        <span class="layer-panel__base-dot" aria-hidden="true"></span>
        <div>
          <p class="layer-panel__base-title">Citra satelit</p>
          <p class="layer-panel__base-sub">Esri World Imagery</p>
        </div>
      </div>
      <div class="layer-panel__rows" data-layer-rows></div>
    </div>`;

  shell.appendChild(panel);
  L.DomEvent.disableClickPropagation(panel);
  L.DomEvent.disableScrollPropagation(panel);

  const head = panel.querySelector('[data-layer-collapse]');
  const body = panel.querySelector('.layer-panel__body');
  const rows = panel.querySelector('[data-layer-rows]');

  // Peta sempit (kolom dasbor/mobile): mulai terlipat agar layer tetap terlihat.
  const startCollapsed = collapsed ?? shell.clientWidth < 560;
  if (startCollapsed) {
    panel.classList.add('is-collapsed');
    head.setAttribute('aria-expanded', 'false');
    body.hidden = true;
  }

  head.addEventListener('click', () => {
    const collapsed = panel.classList.toggle('is-collapsed');
    head.setAttribute('aria-expanded', String(!collapsed));
    body.hidden = collapsed;
  });

  rows.addEventListener('change', (event) => {
    const checkbox = event.target.closest('[data-layer-check]');
    if (checkbox) {
      const row = checkbox.closest('[data-layer-id]');
      onToggle?.(row.dataset.layerId, checkbox.checked);
      return;
    }
    const slider = event.target.closest('[data-layer-opacity]');
    if (slider) onOpacity?.(slider.closest('[data-layer-id]').dataset.layerId, Number(slider.value) / 100);
  });

  rows.addEventListener('input', (event) => {
    const slider = event.target.closest('[data-layer-opacity]');
    if (!slider) return;
    const row = slider.closest('[data-layer-id]');
    row.querySelector('[data-layer-value]').textContent = `${slider.value}%`;
    onOpacity?.(row.dataset.layerId, Number(slider.value) / 100);
  });

  return {
    element: panel,
    setLayers(layers = []) {
      rows.innerHTML = layers.length
        ? layers.map(rowHtml).join('')
        : '<p class="layer-row__note">Belum ada layer data untuk periode ini.</p>';
    },
    setCollapsed(collapsed) {
      panel.classList.toggle('is-collapsed', collapsed);
      head.setAttribute('aria-expanded', String(!collapsed));
      body.hidden = collapsed;
    },
  };
}
