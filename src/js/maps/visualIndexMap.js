/**
 * Peta klasifikasi visual (CUSTOM_RGB, NDVI, NDWI) dari GeoJSON hasil
 * poligonisasi raster.
 *
 * Aturan:
 * - CUSTOM_RGB: fillColor = feature.properties.rgb
 * - NDVI/NDWI: fillColor = feature.properties.color
 * - stroke sangat kecil / dimatikan
 * - tidak ada interpolasi, tidak ada perubahan atribut
 * - lazy loading hanya periode/layer aktif
 * - extent/zoom dipertahankan saat periode berubah
 */

import L from 'leaflet';
import { getPeriod } from '../config/periods.js';
import { formatDecimal } from '../utils/formatters.js';import { createBaseMap,
  ensureRasterPane,
  fitToLayer,
  mountMapEmptyOverlay,
  removeMapEmptyOverlay,
} from './mapFactory.js';
import { createLegend } from './mapLegend.js';
import { createLayerControl } from '../components/layerControl.js';
import { getRasterLayer } from '../data/rasterLayers.js';

const NDVI_LEGEND = [
  { color: '#70A800', label: 'NDVI rendah atau negatif (nonvegetasi, termasuk air)' },
  { color: '#D0FF73', label: 'NDVI rendah (permukaan dengan sedikit respons vegetasi)' },
  { color: '#FEFF73', label: 'NDVI mendekati nol (respons vegetasi rendah)' },
  { color: '#FF5500', label: 'NDVI positif (indikasi vegetasi)' },
  { color: '#FE0000', label: 'NDVI tinggi (indikasi vegetasi lebih rapat)' },
];

const NDWI_LEGEND = [
  { color: '#70A800', label: 'Nilai NDWI lebih rendah (indikasi nonperairan)' },
  { color: '#FEFF73', label: 'Nilai mendekati nol (area transisi)' },
  { color: '#FF5500', label: 'Nilai NDWI positif (indikasi perairan)' },
  { color: '#FE0000', label: 'Nilai NDWI positif tinggi (indikasi perairan kuat)' },
];

const cache = new Map();

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>\"']/g, (char) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[char];
  });
}

async function loadJson(url) {
  if (!cache.has(url)) {
    const promise = fetch(url)
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status} saat memuat ${url}`);
        const json = await response.json();
        if (!json?.features?.length) throw new Error('GeoJSON tidak memiliki fitur.');
        return json;
      })
      .catch((error) => {
        cache.delete(url);
        throw error;
      });
    cache.set(url, promise);
  }
  return cache.get(url);
}

export function initVisualIndexMap(shell) {
  const element = shell?.querySelector('[data-visual-map]');
  if (!element) return null;

  const map = createBaseMap(element);
  const pane = ensureRasterPane(map);
  const layerGroup = L.layerGroup().addTo(map);

  let rgbLayer = null;
  let rasterInfo = null;
  let indexLayer = null;
  let currentBoundsLayer = null;

  const control = createLayerControl(shell, {
    collapsed: shell.clientWidth < 560,
    onToggle: (id, checked) => {
      if (id === 'rgb') {
        state.rgbEnabled = checked;
        syncRgb();
      } else if (id === 'index') {
        state.indexEnabled = checked;
        syncIndex();
      }
      refreshControl();
    },
    onOpacity: (id, opacity) => {
      if (id === 'rgb') {
        state.rgbOpacity = opacity;
        rgbLayer?.setStyle?.({});
        if (rgbLayer) rgbLayer.eachLayer?.((l) => l.setOpacity?.(opacity));
      } else if (id === 'index') {
        state.indexOpacity = opacity;
        applyIndexStyle();
      }
      refreshControl();
    },
  });

  const resetButton = shell.querySelector('[data-visual-map-reset]');
  resetButton?.addEventListener('click', () => {
    if (currentBoundsLayer) fitToLayer(map, currentBoundsLayer);
    else map.setView([-6.0285, 106.6555], 12);
  });

  const state = {
    layerType: 'ndvi',
    periodCode: null,
    rgbEnabled: false,
    rgbOpacity: 1,
    indexEnabled: true,
    indexOpacity: 1,
    viewFitted: false,
    requestToken: 0,
    legend: null,
  };

  const layerState = {
    rgb: { available: false, checked: true, opacity: 1 },
    index: { available: false, checked: true, opacity: 1 },
  };

  function layerKind() {
    if (state.layerType === 'fdi') return 'FDI';
    return state.layerType === 'ndvi' ? 'NDVI' : 'NDWI';
  }

  function periodId(code) {
    return getPeriod(code)?.isoDate ?? code;
  }

  function layerStyle(feature) {
    if (state.layerType === 'ndvi' || state.layerType === 'ndwi') {
      // placeholder, replaced below
    }
    return {};
  }

  function rgbPopup(props, period) {
    const periodLabel = period?.label ?? state.periodCode ?? '—';
    return (
      `<strong>CUSTOM_RGB</strong><br />` +
      `Periode: ${escapeHtml(periodLabel)}<br />` +
      `Layer: CUSTOM_RGB<br />` +
      `Warna RGB: ${escapeHtml(props?.rgb ?? '—')}<br />` +
      `R/G/B: ${escapeHtml(props?.r ?? '—')}, ${escapeHtml(props?.g ?? '—')}, ${escapeHtml(props?.b ?? '—')}`
    );
  }

  function indexPopup(props, period, kind) {
    const periodLabel = period?.label ?? state.periodCode ?? '—';
    const resolvedKind = kind ?? layerKind();
    return (
      `${resolvedKind === 'FDI' ? `<strong>FDI</strong><br />Nilai: ${escapeHtml(typeof props?.fdi === 'number' ? formatDecimal(props.fdi, 3) : '—')}<br />` : `<strong>${escapeHtml(props?.label ?? props?.class ?? resolvedKind)}</strong><br />Layer: ${escapeHtml(resolvedKind)}<br />Kelas: ${escapeHtml(props?.class ?? '—')}<br />Warna: ${escapeHtml(props?.color ?? '—')}<br />`}` +
      `Periode: ${escapeHtml(periodLabel)}`
    );
  }

  function clearLegend() {
    if (state.legend?.getContainer()) state.legend.remove();
    state.legend = null;
  }

  function applyRgbStyle() {
    if (!rgbLayer) return;
    rgbLayer.setOpacity?.(state.rgbOpacity);
  }

  function applyIndexStyle() {
    if (!indexLayer) return;
    const isVisual = state.layerType === 'ndvi' || state.layerType === 'ndwi';
    indexLayer.setStyle?.((feature) => ({
      stroke: false,
      weight: 0,
      color: 'transparent',
      fillColor: isVisual
        ? (feature?.properties?.color ?? '#999999')
        : (feature?.properties?.fillColor ?? '#9aa7ab'),
      fillOpacity: isVisual ? 0.9 * state.indexOpacity : 0.85 * state.indexOpacity,
    }));
  }

  function syncRgb() {
    if (!rgbLayer) return;
    if (state.rgbEnabled) {
      if (!map.hasLayer(rgbLayer)) rgbLayer.addTo(map);
    } else if (map.hasLayer(rgbLayer)) {
      map.removeLayer(rgbLayer);
    }
    applyRgbStyle();
  }

  function syncIndex() {
    if (!indexLayer) return;
    if (state.indexEnabled) {
      if (!layerGroup.hasLayer(indexLayer)) indexLayer.addTo(layerGroup);
    } else if (layerGroup.hasLayer(indexLayer)) {
      layerGroup.removeLayer(indexLayer);
    }
    applyIndexStyle();
  }

  function refreshControl() {
    layerState.rgb = {
      available: Boolean(rgbLayer),
      checked: state.rgbEnabled,
      opacity: state.rgbOpacity,
    };
    layerState.index = {
      available: Boolean(indexLayer),
      checked: state.indexEnabled,
      opacity: state.indexOpacity,
    };

    if (!state.periodCode) {
      control?.setLayers([]);
      return;
    }

    const kind = layerKind();
    control?.setLayers([
      {
        id: 'rgb',
        label: 'Citra RGB',
        hint: rasterInfo ? `${rasterInfo.period} · ${rasterInfo.sourceFile}` : '',
        note: rasterInfo ? '' : `Citra RGB ${state.periodCode} belum tersedia. Basemap satelit tetap aktif.`,
        ...layerState.rgb,
      },
      {
        id: 'index',
        label: `Hasil klasifikasi ${kind}`,
        hint: indexLayer ? `${indexLayer.getLayers().length} poligon` : '',
        note: indexLayer ? '' : `Belum ada hasil ${kind} untuk periode ini.`,
        ...layerState.index,
      },
    ]);
  }

  async function refresh() {
    const token = ++state.requestToken;
    const period = getPeriod(state.periodCode);
    const pid = periodId(state.periodCode);

    mountMapEmptyOverlay(shell, {
      title: 'Memuat layer...',
      text: `GeoJSON ${layerKind()} ${period?.label ?? state.periodCode} sedang dimuat.`,
    });

    const BASE = import.meta.env.BASE_URL || '/';
    const indexUrl =
      state.layerType === 'fdi'
        ? `${BASE}data/baseline/geojson/FDI_${state.periodCode}.geojson`
        : `${BASE}data/baseline/geojson/${pid}_${layerKind()}.geojson`;
    const rgbUrl = `${BASE}data/baseline/geojson/${pid}_CUSTOM_RGB.geojson`;

    try {
      const indexGeojson = await loadJson(indexUrl);
      if (token !== state.requestToken) return;

      // Render
      layerGroup.clearLayers();
      clearLegend();
      if (rgbLayer && map.hasLayer(rgbLayer)) map.removeLayer(rgbLayer);
      rgbLayer = null;
      rasterInfo = null;
      indexLayer = null;
      currentBoundsLayer = null;

      const kind = layerKind();
      const isVisual = state.layerType === 'ndvi' || state.layerType === 'ndwi';

      rasterInfo = getRasterLayer(state.periodCode);
      if (rasterInfo) {
        rgbLayer = L.imageOverlay(rasterInfo.src, rasterInfo.bounds, {
          pane,
          opacity: state.rgbOpacity,
          interactive: false,
          className: 'map-raster',
          alt: `Citra RGB ${rasterInfo.period}`,
        });
        if (state.rgbEnabled) rgbLayer.addTo(map);
        currentBoundsLayer = rgbLayer;
      }

      indexLayer = L.geoJSON(indexGeojson, {
        style: (feature) => ({
          stroke: false,
          weight: 0,
          color: 'transparent',
          fillColor: isVisual
            ? (feature?.properties?.color ?? '#999999')
            : (feature?.properties?.fillColor ?? '#9aa7ab'),
          fillOpacity: isVisual ? 0.9 * state.indexOpacity : 0.85 * state.indexOpacity,
        }),
        onEachFeature: (feature, featureLayer) => {
          featureLayer.bindPopup(indexPopup(feature?.properties ?? {}, period, kind));
        },
      });
      if (state.indexEnabled) indexLayer.addTo(layerGroup);
      currentBoundsLayer = indexLayer;

      let items = [];
      let legendTitle = `Legenda ${kind}`;
      if (state.layerType === 'fdi') {
        const sorted = (indexGeojson?.features ?? [])
          .filter((feature) => typeof feature?.properties?.fdi === 'number')
          .sort((a, b) => a.properties.fdi - b.properties.fdi);
        if (sorted.length) {
          items = [0.02, 0.25, 0.5, 0.75, 0.98].map((ratio) => {
            const idx = Math.min(sorted.length - 1, Math.round(ratio * (sorted.length - 1)));
            const feature = sorted[idx];
            return {
              label: formatDecimal(feature.properties.fdi, 3),
              color: feature.properties.fillColor ?? '#9aa7ab',
            };
          });
        }
      } else if (state.layerType === 'ndvi') {
        items = NDVI_LEGEND;
      } else {
        items = NDWI_LEGEND;
      }
      if (items.length) {
        state.legend = createLegend(items, { title: legendTitle });
        state.legend.addTo(map);
      }

      removeMapEmptyOverlay(shell);

      if (!state.viewFitted && currentBoundsLayer) {
        fitToLayer(map, currentBoundsLayer);
        state.viewFitted = true;
      }

      refreshControl();
    } catch (error) {
      if (token !== state.requestToken) return;
      mountMapEmptyOverlay(shell, {
        title: 'Gagal memuat layer',
        text: error?.message ?? 'GeoJSON tidak dapat dimuat.',
      });
    }
  }

  // suppress unused
  void layerStyle;

  const controller = {
    map,
    setLayerType(type) {
      if (type !== 'fdi' && type !== 'ndvi' && type !== 'ndwi') return;
      state.layerType = type;
    },
    setPeriod(code) {
      state.periodCode = code;
    },
    setRgbEnabled(enabled) {
      state.rgbEnabled = Boolean(enabled);
      syncRgb();
      refreshControl();
    },
    refresh() {
      refresh();
    },
    invalidate() {
      map.invalidateSize();
    },
  };

  return controller;
}