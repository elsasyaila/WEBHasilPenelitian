/**
 * Peta frekuensi kemunculan sebaran FMD lintas periode.
 * Nilai frekuensi dibaca dari properti GeoJSON apa adanya.
 */

import L from 'leaflet';
import { createBaseMap, fitToLayer, mountMapEmptyOverlay, removeMapEmptyOverlay } from './mapFactory.js';
import { createLegend } from './mapLegend.js';

const SCALE = [
  { max: 1, color: '#d9edef', label: '1 periode' },
  { max: 2, color: '#8ccdd3', label: '2 periode' },
  { max: 4, color: '#3fa2ac', label: '3–4 periode' },
  { max: Infinity, color: '#0a636c', label: '5–6 periode' },
];

function colorFor(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '#cfd9e0';
  return SCALE.find((step) => number <= step.max)?.color ?? SCALE[SCALE.length - 1].color;
}

export function initFrequencyMap(shell) {
  const element = shell?.querySelector('[data-map]');
  if (!element) return null;

  const map = createBaseMap(element);
  const group = L.layerGroup().addTo(map);
  let legend = null;

  function setGeojson(geojson) {
    group.clearLayers();

    if (!geojson?.features?.length) {
      if (legend?.getContainer()) legend.remove();
      mountMapEmptyOverlay(shell, {
        title: 'Peta frekuensi belum tersedia',
        text: 'Layer frekuensi memerlukan GeoJSON dengan properti jumlah kemunculan per sel atau objek.',
      });
      return 0;
    }

    const layer = L.geoJSON(geojson, {
      style: (feature) => {
        const value = feature.properties?.frequency ?? feature.properties?.count ?? 0;
        return {
          color: '#0b4a51',
          weight: 0.6,
          fillColor: colorFor(value),
          fillOpacity: 0.7,
        };
      },
      onEachFeature: (feature, featureLayer) => {
        const props = feature.properties ?? {};
        const value = props.frequency ?? props.count ?? '—';
        featureLayer.bindPopup(`<strong>Kemunculan: ${value}</strong>`);
      },
    }).addTo(group);

    removeMapEmptyOverlay(shell);
    if (!legend) legend = createLegend(SCALE.map((step) => ({ label: step.label, color: step.color })), { title: 'Frekuensi' });
    legend.addTo(map);
    fitToLayer(map, layer);
    return geojson.features.length;
  }

  mountMapEmptyOverlay(shell, {
    title: 'Peta frekuensi belum tersedia',
    text: 'Frekuensi kemunculan sebaran FMD dihitung setelah seluruh periode memiliki layer klasifikasi.',
  });

  return {
    map,
    setGeojson,
    invalidate: () => map.invalidateSize(),
  };
}
