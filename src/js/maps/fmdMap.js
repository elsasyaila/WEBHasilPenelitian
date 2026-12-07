/**
 * Peta sebaran sebaran FMD per periode.
 *
 * Peta dasar selalu citra satelit Esri. Bila periode punya citra RGB hasil
 * ekspor GeoTIFF, citra itu ditumpuk di atas basemap dan di bawah poligon;
 * periode tanpa RGB hanya menampilkan basemap dan diberi keterangan.
 * Layer hanya berisi data nyata — tidak ada poligon atau citra karangan.
 */

import L from 'leaflet';
import {
  createBaseMap,
  ensureRasterPane,
  fitToLayer,
  mountMapEmptyOverlay,
  removeMapEmptyOverlay,
} from './mapFactory.js';
import { createLegend } from './mapLegend.js';
import { loadAoiGeoJson, AOI_STYLE } from '../data/aoiData.js';
import { createLayerControl } from '../components/layerControl.js';
import { getRasterLayer } from '../data/rasterLayers.js';

/** Warna mengikuti legenda penelitian (magenta) dan properti `fillColor`. */
const FMD_COLOR = '#C000A0';
const LEGEND_ITEMS = [{ label: 'Sebaran FMD', color: FMD_COLOR }];

export function initFmdMap(shell) {
  const element = shell?.querySelector('[data-map]');
  if (!element) return null;

  const map = createBaseMap(element);
  const pane = ensureRasterPane(map);
  if (shell.querySelector('.map-toolbar')) shell.classList.add('map-shell--toolbar');
  const layerGroup = L.layerGroup().addTo(map);
  const legend = createLegend(LEGEND_ITEMS, { title: 'Sebaran FMD' });

  let aoiLayer = null;
  let aoiLegend = null;

  async function loadAoiBoundary() {
    const result = await loadAoiGeoJson();
    if (!result?.geojson?.features?.length || aoiLayer) return;
    aoiLayer = L.geoJSON(result.geojson, {
      style: () => AOI_STYLE,
      interactive: false,
    }).addTo(map);
    aoiLegend = createLegend(
      [{ label: 'Area of Interest (AOI)', color: '#F2A541' }],
      { title: 'Batas Wilayah' },
    );
    aoiLegend.addTo(map);
    if (!vectorLayer) fitToLayer(map, aoiLayer);
  }
  loadAoiBoundary();

  const state = { rgb: true, fmd: true, rgbOpacity: 1, fmdOpacity: 1 };
  const layerState = {
    rgb: { available: false, checked: true, opacity: 1 },
    fmd: { available: false, checked: true, opacity: 1 },
  };

  const FREQ_COLORS = { 1: '#76f776', 2: '#f49470', 3: '#b0f4f7', 4: '#73874c', 5: '#ca59ed', 6: '#e86ba2' };
  const freqState = {
    checked: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true },
    opacity: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 },
  };
  let freqLayers = {};
  let freqGeojson = null;
  let frequencyActive = false;

  let currentPeriod = null;
  let rasterInfo = null;
  let rasterLayer = null;
  let vectorLayer = null;
  let geojson = null;

  const control = createLayerControl(shell, {
    collapsed: true,
    onToggle: (id, checked) => {
      if (id === 'rgb') {
        state.rgb = checked;
        syncRaster();
      } else if (id === 'fmd') {
        state.fmd = checked;
        syncVector();
      } else if (id.startsWith('freq-')) {
        const n = Number(id.split('-')[1]);
        freqState.checked[n] = checked;
        syncFreq(n);
      }
      refreshControl();
    },
    onOpacity: (id, opacity) => {
      if (id === 'rgb') {
        state.rgbOpacity = opacity;
        rasterLayer?.setOpacity(opacity);
      } else if (id === 'fmd') {
        state.fmdOpacity = opacity;
        applyVectorStyle();
      } else if (id.startsWith('freq-')) {
        const n = Number(id.split('-')[1]);
        freqState.opacity[n] = opacity;
        applyFreqStyle(n);
      }
      refreshControl();
    },
  });

  function applyVectorStyle() {
    if (!vectorLayer) return;
    vectorLayer.setStyle((feature) => {
      const props = feature.properties ?? {};
      const base = Number(props.fillOpacity ?? 0.9);
      return {
        color: '#8a006e',
        weight: 0.6,
        opacity: Math.max(0.25, state.fmdOpacity),
        fillColor: props.fillColor ?? FMD_COLOR,
        fillOpacity: base * state.fmdOpacity,
      };
    });
  }

  function syncRaster() {
    if (!rasterLayer) return;
    rasterLayer.setOpacity(state.rgbOpacity);
    if (state.rgb) {
      if (!map.hasLayer(rasterLayer)) rasterLayer.addTo(map);
    } else if (map.hasLayer(rasterLayer)) {
      map.removeLayer(rasterLayer);
    }
  }

  function syncVector() {
    if (!vectorLayer) return;
    if (state.fmd) {
      if (!map.hasLayer(vectorLayer)) vectorLayer.addTo(map);
    } else if (map.hasLayer(vectorLayer)) {
      map.removeLayer(vectorLayer);
    }
  }

  function syncFreq(n) {
    const layer = freqLayers[n];
    if (!layer) return;
    if (freqState.checked[n]) {
      if (!map.hasLayer(layer)) layer.addTo(map);
      applyFreqStyle(n);
    } else if (map.hasLayer(layer)) {
      map.removeLayer(layer);
    }
  }

  function applyFreqStyle(n) {
    const layer = freqLayers[n];
    if (!layer) return;
    layer.setStyle({
      fillOpacity: 0.75 * freqState.opacity[n],
      opacity: Math.max(0.25, freqState.opacity[n]),
    });
  }

  function clearFreqLayers() {
    Object.values(freqLayers).forEach((layer) => {
      if (layer && map.hasLayer(layer)) map.removeLayer(layer);
    });
    freqLayers = {};
  }

  function refreshControl() {
    if (frequencyActive) {
      if (!freqGeojson?.features?.length) {
        control?.setLayers([]);
        return;
      }
      const counts = {};
      freqGeojson.features.forEach((f) => {
        const c = Number(f.properties?.gridcode);
        counts[c] = (counts[c] ?? 0) + 1;
      });
      control?.setLayers(
        [1, 2, 3, 4, 5, 6].map((n) => ({
          id: `freq-${n}`,
          label: `${n} periode`,
          hint: freqLayers[n] ? `${counts[n] ?? 0} poligon` : '',
          note: freqLayers[n] ? '' : 'Tidak ada data untuk kelas ini.',
          available: Boolean(freqLayers[n]),
          checked: freqState.checked[n],
          opacity: freqState.opacity[n],
        })),
      );
      return;
    }

    layerState.rgb = {
      available: Boolean(rasterInfo),
      checked: state.rgb,
      opacity: state.rgbOpacity,
    };
    layerState.fmd = {
      available: Boolean(geojson?.features?.length),
      checked: state.fmd,
      opacity: state.fmdOpacity,
    };

    if (!currentPeriod) {
      control?.setLayers([]);
      return;
    }

    control?.setLayers([
      {
        id: 'rgb',
        label: 'Citra RGB',
        hint: rasterInfo ? `${rasterInfo.period} · ${rasterInfo.sourceFile}` : '',
        note: rasterInfo
          ? ''
          : `Citra RGB ${currentPeriod ?? 'periode ini'} belum tersedia. Basemap satelit tetap aktif.`,
        ...layerState.rgb,
      },
      {
        id: 'fmd',
        label: 'Hasil klasifikasi FMD',
        hint: geojson?.features?.length ? `${geojson.features.length} poligon · magenta` : '',
        note: geojson?.features?.length ? '' : 'Belum ada GeoJSON sebaran FMD untuk periode ini.',
        ...layerState.fmd,
      },
    ]);
  }

  function clearLayers() {
    layerGroup.clearLayers();
    vectorLayer = null;
    geojson = null;
    if (rasterLayer) map.removeLayer(rasterLayer);
    rasterLayer = null;
    rasterInfo = null;
  }

  function setGeojson(nextGeojson, periodCode = null) {
    clearLayers();
    currentPeriod = periodCode;
    geojson = nextGeojson?.features?.length ? nextGeojson : null;

    rasterInfo = getRasterLayer(periodCode);
    if (rasterInfo) {
      rasterLayer = L.imageOverlay(rasterInfo.src, rasterInfo.bounds, {
        pane,
        opacity: state.rgbOpacity,
        interactive: false,
        className: 'map-raster',
        alt: `Citra RGB ${rasterInfo.period}`,
      });
      if (state.rgb) rasterLayer.addTo(map);
    }

    if (!geojson) {
      if (legend.getContainer()) legend.remove();
      mountMapEmptyOverlay(shell, {
        title: 'Layer sebaran FMD belum tersedia',
        text: periodCode
          ? `Belum ada GeoJSON sebaran FMD untuk periode ${periodCode}. ${
              rasterInfo
                ? 'Citra RGB periode ini tetap dapat dilihat.'
                : 'Basemap satelit tetap dapat dijelajahi.'
            }`
          : 'Belum ada GeoJSON sebaran FMD. Basemap satelit tetap dapat dijelajahi.',
      });
      if (rasterLayer) fitToLayer(map, rasterLayer);
      refreshControl();
      return { added: 0, raster: Boolean(rasterLayer) };
    }

    vectorLayer = L.geoJSON(geojson, {
      style: (feature) => {
        const props = feature.properties ?? {};
        return {
          color: '#8a006e',
          weight: 0.6,
          fillColor: props.fillColor ?? FMD_COLOR,
          fillOpacity: Number(props.fillOpacity ?? 0.9) * state.fmdOpacity,
        };
      },
      onEachFeature: (feature, featureLayer) => {
        const props = feature.properties ?? {};
        const label = props.kelas ?? props.label ?? 'Sebaran FMD';
        const classCode = props.kelas_fmd ?? props.label;
        featureLayer.bindPopup(
          `<strong>${label}</strong><br />Periode: ${periodCode ?? '—'}` +
            (classCode !== undefined ? `<br />Kelas: ${classCode}` : ''),
        );
      },
    });
    if (state.fmd) vectorLayer.addTo(layerGroup);
    applyVectorStyle();

    removeMapEmptyOverlay(shell);
    legend.addTo(map);
    fitToLayer(map, vectorLayer);

    refreshControl();
    return { added: geojson.features.length, raster: Boolean(rasterLayer) };
  }  function reset() {
    clearLayers();
    clearFreqLayers();
    freqGeojson = null;
    frequencyActive = false;
    currentPeriod = null;
    if (legend.getContainer()) legend.remove();
    mountMapEmptyOverlay(shell);
    refreshControl();
  }

  function setFrequency(nextGeojson) {
    clearFreqLayers();
    freqGeojson = nextGeojson?.features?.length ? nextGeojson : null;
    frequencyActive = true;
    if (!freqGeojson) {
      refreshControl();
      return { added: 0 };
    }
    const byCode = {};
    freqGeojson.features.forEach((f) => {
      const c = Number(f.properties?.gridcode);
      if (!byCode[c]) byCode[c] = [];
      byCode[c].push(f);
    });
    let total = 0;
    for (let n = 1; n <= 6; n++) {
      const features = byCode[n] || [];
      if (!features.length) {
        freqLayers[n] = null;
        continue;
      }
      const layer = L.geoJSON(
        { type: 'FeatureCollection', features },
        {
          style: () => ({
            color: '#555',
            weight: 0.3,
            fillColor: FREQ_COLORS[n] ?? '#cccccc',
            fillOpacity: 0.75 * freqState.opacity[n],
            opacity: Math.max(0.25, freqState.opacity[n]),
          }),
          onEachFeature: (feature, featureLayer) => {
            featureLayer.bindPopup(
              `<strong>Frekuensi ${n}</strong><br />Kelas: ${feature.properties?.gridcode ?? n}`,
            );
          },
        },
      );
      freqLayers[n] = layer;
      total += features.length;
      if (freqState.checked[n]) layer.addTo(map);
    }
    refreshControl();
    try {
      const all = L.geoJSON(freqGeojson);
      map.fitBounds(all.getBounds(), { padding: [20, 20] });
    } catch (e) {}
    return { added: total };
  }

  function clearFrequency() {
    clearFreqLayers();
    freqGeojson = null;
    frequencyActive = false;
    refreshControl();
  }

  function invalidate() {
    map.invalidateSize();
  }

  reset();

  return {
    map,
    setGeojson,
    setFrequency,
    clearFrequency,
    reset,
    invalidate,
    get period() {
      return currentPeriod;
    },
    get raster() {
      return rasterInfo;
    },
  };
}
