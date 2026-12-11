/**
 * Pabrik peta Leaflet: citra satelit Esri World Imagery sebagai peta dasar,
 * pane khusus untuk citra RGB, kontrol skala, dan overlay empty state.
 * Tidak ada layer data yang dipalsukan — layer hanya ditambahkan ketika
 * dataset nyata tersedia.
 */

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { emptyStateHtml, EMPTY_STATE_PRESETS } from '../components/emptyState.js';

export const DEFAULT_VIEW = {
  center: [-6.0285, 106.6555], // sekitar muara Cisadane; hanya pusat tampilan
  zoom: 13,
};

const SATELLITE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const SATELLITE_ATTRIBUTION =
  'Imagery &copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community';

/** Pane di atas tile satelit (200) tetapi di bawah overlay vektor (400). */
export function ensureRasterPane(map, name = 'baselineRaster') {
  if (!map.getPane(name)) {
    const pane = map.createPane(name);
    pane.style.zIndex = '350';
    pane.style.pointerEvents = 'none';
  }
  return name;
}

export function createBaseMap(element, { center = DEFAULT_VIEW.center, zoom = DEFAULT_VIEW.zoom, minZoom = 9, maxZoom = 18 } = {}) {
  const map = L.map(element, {
    center,
    zoom,
    minZoom,
    maxZoom,
    zoomControl: true,
    scrollWheelZoom: true,
    attributionControl: true,
  });

  L.tileLayer(SATELLITE_URL, {
    maxZoom: 19,
    maxNativeZoom: 18,
    attribution: SATELLITE_ATTRIBUTION,
  }).addTo(map);

  L.control.scale({ position: 'bottomright', imperial: false }).addTo(map);

  // Kontainer bisa berubah tinggi setelah font/layout selesai dimuat.
  requestAnimationFrame(() => map.invalidateSize({ animate: false }));
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => map.invalidateSize({ animate: false })).observe(element);
  }

  // Mode layar penuh untuk peta: tombol [data-map-fullscreen] pada shell.
  const shell = element.closest('.map-shell') || element.parentElement;
  const fsButton = shell?.querySelector('[data-map-fullscreen]');
  const toggleFullscreen = () => {
    const doc = document;
    const isFull = !!(doc.fullscreenElement || doc.webkitFullscreenElement);
    if (isFull) {
      (doc.exitFullscreen || doc.webkitExitFullscreen)?.call(doc);
    } else if (shell) {
      (shell.requestFullscreen || shell.webkitRequestFullscreen)?.call(shell);
    }
  };
  fsButton?.addEventListener('click', toggleFullscreen);
  const onFullscreenChange = () => {
    map.invalidateSize({ animate: false });
    if (fsButton) {
      const isFull = !!(document.fullscreenElement || document.webkitFullscreenElement);
      const labelNode = fsButton.childNodes[fsButton.childNodes.length - 1];
      if (labelNode && labelNode.nodeType === Node.TEXT_NODE) {
        labelNode.nodeValue = isFull ? ' Keluar' : ' Layar penuh';
      }
    }
  };
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);

  return map;
}

export function mountMapEmptyOverlay(shell, overrides = {}) {
  if (!shell) return null;
  const existing = shell.querySelector('.map-shell__overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.className = 'map-shell__overlay';
  overlay.innerHTML = emptyStateHtml({
    ...EMPTY_STATE_PRESETS.map,
    ...overrides,
    variant: 'onmap',
  });
  shell.appendChild(overlay);
  return overlay;
}

export function removeMapEmptyOverlay(shell) {
  shell?.querySelector('.map-shell__overlay')?.remove();
}

/** Gaya garis/poligon konsisten untuk layer tematik. */
export const LAYER_STYLES = {
  fmdCandidate: {
    color: '#0e7c86',
    weight: 1.2,
    fillColor: '#149aa4',
    fillOpacity: 0.35,
  },
  aoi: {
    color: '#1b5e8c',
    weight: 1.6,
    dashArray: '5 4',
    fill: false,
  },
};

export function fitToLayer(map, layer) {
  try {
    const bounds = layer.getBounds();
    if (bounds.isValid()) map.fitBounds(bounds.pad(0.15));
  } catch {
    /* layer tanpa bounds valid: biarkan tampilan default */
  }
}
