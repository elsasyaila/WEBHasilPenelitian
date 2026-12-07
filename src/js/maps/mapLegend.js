/**
 * Legenda peta sederhana. Item legenda hanya muncul bila kelas/layer
 * benar-benar tersedia di peta.
 */

import L from 'leaflet';

export function createLegend(items = [], { title = 'Legenda' } = {}) {
  const control = L.control({ position: 'bottomleft' });

  control.onAdd = () => {
    const div = L.DomUtil.create('div', 'map-legend');
    div.innerHTML = `
      <p class="map-legend__title">${title}</p>
      ${items
        .map(
          (item) => `
        <div class="map-legend__row">
          <span class="map-legend__swatch" style="background:${item.color}"></span>
          <span>${item.label}</span>
        </div>`,
        )
        .join('')}
    `;
    L.DomEvent.disableClickPropagation(div);
    return div;
  };

  control.setItems = (nextItems) => {
    const node = control.getContainer();
    if (!node) return;
    node.innerHTML = `
      <p class="map-legend__title">${title}</p>
      ${nextItems
        .map(
          (item) => `
        <div class="map-legend__row">
          <span class="map-legend__swatch" style="background:${item.color}"></span>
          <span>${item.label}</span>
        </div>`,
        )
        .join('')}
    `;
  };

  return control;
}
