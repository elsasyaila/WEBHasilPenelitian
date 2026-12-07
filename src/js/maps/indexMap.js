/**
 * Peta indeks spektral (FDI/NDVI/NDWI).
 *
 * Peta dasar citra satelit Esri. Bila periode punya citra RGB asli (GeoTIFF
 * yang diekspor ke PNG), citra itu tampil sebagai layer dasar; hasil
 * pengolahan (poligon berwarna dari properti `fillColor`) menjadi overlay
 * dengan legenda kuantil. Periode tanpa data hasil pengolahan diberi
 * keterangan, tanpa mengarang nilai.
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
import { createLayerControl } from '../components/layerControl.js';
import { getRasterLayer } from '../data/rasterLayers.js';
import { formatDecimal } from '../utils/formatters.js';

const VALUE_LABEL = {
  fdi: 'FDI',
  ndvi: 'NDVI',
  ndwi: 'NDWI',
};

function popupHtml(props, valueKey) {
  const value = props?.[valueKey];
  const prefix = VALUE_LABEL[valueKey] ?? valueKey.toUpperCase();
  return `<strong>${prefix}</strong><br />Nilai: ${
    typeof value === 'number' ? formatDecimal(value, 3) : '—'
  }`;
}

export function initIndexMap(shell) {
  const element = shell?.querySelector('[data-map]');
  if (!element) return null;

  const map = createBaseMap(element);
  const pane = ensureRasterPane(map);
  const layerGroup = L.layerGroup().addTo(map);

  const state = { rgb: true, result: true, rgbOpacity: 1, resultOpacity: 1 };

  let legend = null;
  let current = null;
  let rasterInfo = null;
  let rasterLayer = null;
  let resultLayer = null;
  let geojson = null;
  let control = null;

  function applyResultStyle() {
    if (!resultLayer) return;
    resultLayer.setStyle((feature) => {
      const props = feature.properties ?? {};
      return {
        color: 'rgba(0, 0, 0, 0)',
        weight: 0,
        fillColor: props.fillColor ?? '#9aa7ab',
        fillOpacity: Number(props.fillOpacity ?? 0.85) * state.resultOpacity,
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

  function syncResult() {
    if (!resultLayer) return;
    if (state.result) {
      if (!map.hasLayer(resultLayer)) resultLayer.addTo(map);
    } else if (map.hasLayer(resultLayer)) {
      map.removeLayer(resultLayer);
    }
  }

  function refreshControl() {
    if (!control) return;
    const resultName = VALUE_LABEL[current?.index] ?? 'indeks';

    if (!current?.period) {
      control.setLayers([]);
      return;
    }

    control.setLayers([
      {
        id: 'rgb',
        label: 'Citra RGB',
        hint: rasterInfo ? `${rasterInfo.period} · ${rasterInfo.sourceFile}` : '',
        note: rasterInfo
          ? ''
          : `Citra RGB ${current.period} belum tersedia. Basemap satelit tetap aktif.`,
        available: Boolean(rasterInfo),
        checked: state.rgb,
        opacity: state.rgbOpacity,
      },
      {
        id: 'result',
        label: `Hasil ${resultName}`,
        hint: geojson?.features?.length ? `${geojson.features.length} poligon` : '',
        note: geojson?.features?.length
          ? ''
          : `Hasil pengolahan ${resultName} ${current.period} belum tersedia.`,
        available: Boolean(geojson?.features?.length),
        checked: state.result,
        opacity: state.resultOpacity,
      },
    ]);
  }

  function clearLegend() {
    if (legend?.getContainer()) legend.remove();
    legend = null;
  }

  function clearRaster() {
    if (rasterLayer) map.removeLayer(rasterLayer);
    rasterLayer = null;
    rasterInfo = null;
  }

  function showEmpty(title, text) {
    layerGroup.clearLayers();
    resultLayer = null;
    clearLegend();
    mountMapEmptyOverlay(shell, { title, text });
    refreshControl();
  }

  control = createLayerControl(shell, {
    collapsed: true,
    onToggle: (id, checked) => {
      if (id === 'rgb') {
        state.rgb = checked;
        syncRaster();
      } else {
        state.result = checked;
        syncResult();
      }
      refreshControl();
    },
    onOpacity: (id, opacity) => {
      if (id === 'rgb') {
        state.rgbOpacity = opacity;
        rasterLayer?.setOpacity(opacity);
      } else {
        state.resultOpacity = opacity;
        applyResultStyle();
      }
      refreshControl();
    },
  });

  /**
   * @param {object} nextGeojson
   * @param {{ index?: 'fdi'|'ndvi'|'ndwi', quantiles?: Array<{value:number,color:string}>,
   *   title?: string, emptyMessage?: string, period?: string }} [options]
   */
  function setVector(
    nextGeojson,
    { index = 'fdi', quantiles = [], title = '', emptyMessage = '', period = null } = {},
  ) {
    const valueKey = index;
    current = { index, quantiles, period };
    geojson = nextGeojson?.features?.length ? nextGeojson : null;

    clearRaster();
    rasterInfo = getRasterLayer(period);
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
      showEmpty(
        `Layer ${VALUE_LABEL[index] ?? index} belum tersedia`,
        emptyMessage ||
          `Hasil pengolahan ${VALUE_LABEL[index] ?? index} untuk periode ini belum tersedia. Basemap satelit tetap dapat dijelajahi.`,
      );
      if (rasterLayer) fitToLayer(map, rasterLayer);
      return 0;
    }

    layerGroup.clearLayers();

    resultLayer = L.geoJSON(geojson, {
      style: (feature) => {
        const props = feature.properties ?? {};
        return {
          color: 'rgba(0, 0, 0, 0)',
          weight: 0,
          fillColor: props.fillColor ?? '#9aa7ab',
          fillOpacity: Number(props.fillOpacity ?? 0.85) * state.resultOpacity,
        };
      },
      onEachFeature: (feature, featureLayer) => {
        featureLayer.bindPopup(popupHtml(feature.properties ?? {}, valueKey));
      },
    });
    if (state.result) resultLayer.addTo(layerGroup);
    applyResultStyle();

    clearLegend();
    if (quantiles.length) {
      legend = createLegend(
        quantiles.map((quantile) => ({
          label: formatDecimal(quantile.value, 3),
          color: quantile.color ?? '#9aa7ab',
        })),
        { title: title || VALUE_LABEL[index] || index },
      );
      legend.addTo(map);
    }

    removeMapEmptyOverlay(shell);
    fitToLayer(map, resultLayer);
    refreshControl();

    return geojson.features.length;
  }

  function invalidate() {
    map.invalidateSize();
  }

  showEmpty(
    'Layer indeks belum tersedia',
    'Basemap satelit aktif. Hasil pengolahan akan tampil setelah periode yang dipilih memiliki berkas.',
  );

  return {
    map,
    setVector,
    invalidate,
    get current() {
      return current;
    },
  };
}
