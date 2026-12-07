/**
 * Halaman Sebaran FMD: peta, grafik, dan tabel atribut untuk satu periode
 * terpilih. Sumbernya GeoJSON baseline per periode; luas dan jumlah poligon
 * dihitung dari geometri berkas (lihat scripts/build-baseline-summary.mjs).
 */

import '../../main.js';
import '../../css/pages/fmd.css';

import L from 'leaflet';
import { periods, getPeriod } from '../../js/config/periods.js';
import { createPeriodFilter } from '../../js/components/periodFilter.js';
import { initFmdMap } from '../../js/maps/fmdMap.js';
import { createLegend } from '../../js/maps/mapLegend.js';
import { removeMapEmptyOverlay } from '../../js/maps/mapFactory.js';
import { getRasterLayer } from '../../js/data/rasterLayers.js';
import { renderFmdAreaChart } from '../../js/charts/fmdAreaChart.js';
import { renderFmdFrequencyAreaChart } from '../../js/charts/fmdFrequencyAreaChart.js';
import {
  getBaselineEntry,
  getFmdAreaRows,
  loadBaselineGeoJson,
} from '../../js/data/baselineData.js';
import { emptyStateHtml, EMPTY_STATE_PRESETS } from '../../js/components/emptyState.js';
import { statCardHtml } from '../../js/components/statCard.js';
import { formatArea, formatNumber, EMPTY_VALUE } from '../../js/utils/formatters.js';

const shell = document.querySelector('[data-map-shell]');
const mapModule = initFmdMap(shell);
const areaHost = document.querySelector('[data-fmd-area-chart]');
const filterHost = document.querySelector('[data-period-filter]');
const statusHost = document.querySelector('[data-period-status]');
const statusDot = document.querySelector('[data-period-dot]');
const statsHost = document.querySelector('[data-fmd-stats]');
const layersHost = document.querySelector('[data-fmd-layers]');
const tableHost = document.querySelector('[data-fmd-table]');
const freqToggle = document.querySelector('[data-freq-toggle]');

const COLUMN_LABELS = {
  kelas_fmd: 'Kelas',
  kelas: 'Label',
  fillColor: 'Warna',
  fillOpacity: 'Opasitas',
};

let activePeriod = periods[0].code;
let areaChart = null;
let requestToken = 0;

const FREQ_COLORS = {
  1: '#76f776',
  2: '#f49470',
  3: '#b0f4f7',
  4: '#73874c',
  5: '#ca59ed',
  6: '#e86ba2',
};

const FREQ_LABELS = {
  1: '1 = Data terdeteksi selama 1 periode',
  2: '2 = Data terdeteksi selama 2 periode',
  3: '3 = Data terdeteksi selama 3 periode',
  4: '4 = Data terdeteksi selama 4 periode',
  5: '5 = Data terdeteksi selama 5 periode',
  6: '6 = Data terdeteksi selama 6 periode',
};

let frequencyMode = false;
let freqLayer = null;
let freqLegend = null;
let freqGeojson = null;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[char];
  });
}


function renderLayerSources(period, entry) {
  if (!layersHost) return;
  const raster = getRasterLayer(period.code);

  layersHost.innerHTML = `
    <div class="meta-list__row"><span class="meta-list__key">Peta dasar</span><span class="meta-list__value">Citra satelit Esri</span></div>
    <div class="meta-list__row"><span class="meta-list__key">Citra RGB</span><span class="meta-list__value is-mono">${
      raster ? raster.sourceFile : 'belum tersedia'
    }</span></div>
    <div class="meta-list__row"><span class="meta-list__key">Hasil klasifikasi FMD</span><span class="meta-list__value">${
      entry ? `${formatNumber(entry.features)} poligon` : 'belum tersedia'
    }</span></div>`;
}

function renderLayerTable(geojson) {
  if (!tableHost) return;

  if (!geojson?.features?.length) {
    tableHost.innerHTML = emptyStateHtml({
      ...EMPTY_STATE_PRESETS.table,
      title: 'Atribut layer belum tersedia',
      text: 'Tabel atribut mengikuti kolom pada GeoJSON klasifikasi periode terpilih.',
    });
    return;
  }

  const features = geojson.features.slice(0, 50);
  const columns = Object.keys(features[0]?.properties ?? {}).slice(0, 6);

  tableHost.innerHTML = `
    <div class="table-wrap">
      <table class="table">
        <thead>
          <tr>${columns.map((column) => `<th scope="col">${escapeHtml(COLUMN_LABELS[column] ?? column)}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${features
            .map(
              (feature) => `
            <tr>${columns
              .map((column) => `<td>${escapeHtml(feature.properties?.[column] ?? EMPTY_VALUE)}</td>`)
              .join('')}</tr>`,
            )
            .join('')}
        </tbody>
      </table>
    </div>
    <div class="doc-caption">
      <span>Menampilkan ${features.length} dari ${geojson.features.length} fitur</span>
      <span>Sumber: GeoJSON klasifikasi FMD</span>
    </div>`;
}

async function updatePeriod(code, { fromChart = false } = {}) {
  activePeriod = code;
  const period = getPeriod(code) ?? periods[0];
  const token = ++requestToken;
  const entry = getBaselineEntry('fmd_classification', code);

  if (statsHost) {
    statsHost.innerHTML = [
      statCardHtml({
        label: 'Luas sebaran FMD',
        value: entry ? formatArea(entry.nominal_area_m2 ?? entry.area_m2) : EMPTY_VALUE,
        meta: entry ? `${period.label} · kandidat FMD (nominal)` : `${period.label} · belum tersedia`,
        accent: true,
      }),
    ].join('');
  }

  if (statusHost) {
    statusHost.textContent = entry ? `Layer ${period.label} tersedia` : `Layer ${period.label} belum tersedia`;
  }
  if (statusDot) {
    statusDot.classList.toggle('status-dot--live', Boolean(entry));
    statusDot.classList.toggle('status-dot--wait', !entry);
  }

  renderLayerSources(period, entry);

  const result = await loadBaselineGeoJson('fmd_classification', code);
  if (token !== requestToken) return;

  if (result.status === 'error') {
    mapModule?.reset();
    if (tableHost) {
      tableHost.innerHTML = emptyStateHtml({
        ...EMPTY_STATE_PRESETS.table,
        title: 'GeoJSON gagal dimuat',
        text: 'Berkas klasifikasi periode ini tidak dapat dibaca. Periksa kembali berkas di public/data/baseline/geojson.',
      });
    }
  } else {
    mapModule?.setGeojson(result.geojson, code);
    renderLayerTable(result.geojson);
  }

  if (fromChart) {
    filterHost?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

async function loadFrequency() {
  if (!mapModule) return;
  if (freqLegend) {
    freqLegend.remove();
    freqLegend = null;
  }

  let geojson;
  try {
    const res = await fetch((import.meta.env.BASE_URL || '/') + 'data/baseline/geojson/FrekuensiFMD.geojson');
    geojson = await res.json();
  } catch (e) {
    return;
  }
  if (!geojson?.features?.length) return;

  freqGeojson = geojson;

  mapModule.setFrequency(geojson);

  freqLegend = createLegend(
    Object.keys(FREQ_COLORS).map((k) => ({ label: FREQ_LABELS[k], color: FREQ_COLORS[k] })),
    { title: 'Frekuensi Kemunculan' },
  );
  freqLegend.addTo(mapModule.map);
}

function enterFrequencyMode() {
  frequencyMode = true;
  if (freqToggle) {
    freqToggle.classList.add('is-active');
    freqToggle.setAttribute('aria-pressed', 'true');
  }
  // hide the period FMD layer
  mapModule?.reset?.();
  removeMapEmptyOverlay(document.querySelector('[data-map-shell]'));
  loadFrequency();
  renderFreqAreaChart();
}

function exitFrequencyMode() {
  if (!frequencyMode) return;
  frequencyMode = false;
  if (freqToggle) {
    freqToggle.classList.remove('is-active');
    freqToggle.setAttribute('aria-pressed', 'false');
  }
  mapModule?.clearFrequency?.();
  if (freqLegend) {
    freqLegend.remove();
    freqLegend = null;
  }
  renderPeriodAreaChart();
}

const filter = createPeriodFilter(filterHost, {
  active: activePeriod,
  onChange: (code) => {
    exitFrequencyMode();
    updatePeriod(code);
  },
});

document.querySelector('[data-map-reset]')?.addEventListener('click', () => {
  mapModule?.map?.setView([-6.0285, 106.6555], 12);
});

freqToggle?.addEventListener('click', () => {
  if (frequencyMode) {
    exitFrequencyMode();
    updatePeriod(activePeriod);
  } else {
    enterFrequencyMode();
  }
});

window.addEventListener('resize', () => mapModule?.invalidate());

const areaRows = getFmdAreaRows();

function setChartCard({ title, sub, count, footSrc, footNote }) {
  const titleNode = document.querySelector('[data-fmd-chart-title]');
  const subNode = document.querySelector('[data-fmd-chart-sub]');
  const countNode = document.querySelector('[data-fmd-area-count]');
  const footSrcNode = document.querySelector('[data-fmd-chart-foot-src]');
  const footNoteNode = document.querySelector('[data-fmd-chart-foot-note]');
  if (titleNode && title) titleNode.textContent = title;
  if (subNode && sub) subNode.textContent = sub;
  if (countNode && count) countNode.textContent = count;
  if (footSrcNode && footSrc) footSrcNode.textContent = footSrc;
  if (footNoteNode && footNote) footNoteNode.textContent = footNote;
}

function renderPeriodAreaChart() {
  areaChart = renderFmdAreaChart(areaHost, areaRows, {
    onSelectPeriod: (nextCode) => {
      filter?.set(nextCode);
      updatePeriod(nextCode, { fromChart: true });
    },
  });
  setChartCard({
    title: 'Luas sebaran FMD per periode',
    sub: 'Klik batang untuk menyelaraskan peta dengan periode',
    count: `${areaRows.length} periode`,
    footSrc: 'Sumber: CSV nominal (kandidat FMD)',
    footNote: 'Jumlah luas poligon per periode',
  });
}

function renderFreqAreaChart() {
  areaChart = renderFmdFrequencyAreaChart(areaHost, {
    onSelectFrequency: (frequency) => {
      if (!freqGeojson?.features?.length || !mapModule?.map) return;
      const features = freqGeojson.features.filter(
        (feature) => Number(feature.properties?.gridcode) === Number(frequency),
      );
      if (!features.length) return;
      try {
        const layer = L.geoJSON({ type: 'FeatureCollection', features });
        mapModule.map.fitBounds(layer.getBounds(), { padding: [20, 20] });
      } catch (error) {}
    },
  });
  setChartCard({
    title: 'Luasan Sebaran FMD Berdasarkan Frekuensi Kemunculan',
    sub: 'Kandidat FMD yang terdeteksi pada 1–6 periode observasi',
    count: '6 kelas',
    footSrc: 'Sumber: raster FREKUENSI_FMD_6PERIOD (ArcGIS Pro)',
    footNote: 'Ukuran piksel 20 × 20 m',
  });
}

renderPeriodAreaChart();

updatePeriod(activePeriod);
