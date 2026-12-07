/**
 * Halaman Indeks Spektral: kartu indeks, deret rata-rata nilai, dan peta
 * poligon indeks per periode.
 *
 * Warna tiap poligon diambil dari properti `fillColor` GeoJSON. Rata-rata
 * nilai dihitung dari properti fitur pada ringkasan baseline.
 */

import '../../main.js';
import '../../css/pages/indices.css';

import { periods, getPeriod } from '../../js/config/periods.js';
import { createPeriodFilter } from '../../js/components/periodFilter.js';
import { renderIndexChart } from '../../js/charts/indexChart.js';
import { initVisualIndexMap } from '../../js/maps/visualIndexMap.js';
import { getRasterLayer } from '../../js/data/rasterLayers.js';
import {
  getBaselineEntries,
  getBaselineEntry,
  getIndexRows,
  loadBaselineGeoJson,
} from '../../js/data/baselineData.js';
import { formatDecimal } from '../../js/utils/formatters.js';

const INDEXES = [
  {
    key: 'fdi',
    name: 'FDI',
    fullName: 'Floating Debris Index',
    description: 'Menyorot material terapung di permukaan air berdasarkan respons spektral tertentu.',
    bands: ['B8', 'B6', 'B11'],
    unknownBand: false,
    note: 'FDI menyorot material terapung berdasarkan respons spektral citra Sentinel-2.',
  },
];

const cardsHost = document.querySelector('[data-index-cards]');
const tabsHost = document.querySelector('[data-index-tabs]');
const periodHost = document.querySelector('[data-index-period-filter]');
const noteHost = document.querySelector('[data-index-note]');
const bandsHost = document.querySelector('[data-index-bands]');
const chartHost = document.querySelector('[data-index-chart]');
const chartState = document.querySelector('[data-index-chart-state]');
const visualShell = document.querySelector('[data-visual-map-shell]');
const visualLayerHost = document.querySelector('[data-visual-layer-filter]');
const visualRgbToggle = document.querySelector('[data-visual-rgb-toggle]');
const visualCaption = document.querySelector('[data-visual-map-caption]');
const visualMapModule = initVisualIndexMap(visualShell);

let activeIndex = 'fdi';
let activePeriod = periods[periods.length - 1].code;
let chart = null;
let requestToken = 0;

function activeEntry() {
  return getBaselineEntry(activeIndex, activePeriod);
}

function renderCards() {
  if (!cardsHost) return;

  cardsHost.innerHTML = INDEXES.map((entry) => {
    const entries = getBaselineEntries(entry.key);
    const latest = entries[entries.length - 1];
    return `
    <article class="index-card">
      <div class="index-card__head">
        <div>
          <p class="index-card__name">${entry.name}</p>
          <p class="panel__sub">${entry.fullName}</p>
        </div>
        ${
          entries.length
            ? `<span class="pill pill--teal"><span class="dot"></span>${entries.length} periode</span>`
            : '<span class="pill pill--amber"><span class="dot"></span>Belum ada</span>'
        }
      </div>
      <p class="index-card__desc">${entry.description}</p>
      ${
        latest?.value
          ? `<p class="panel__sub">Rata-rata ${entry.name} ${getPeriod(latest.period)?.label ?? latest.period}: <span class="is-mono">${formatDecimal(
              latest.value.mean,
              3,
            )}</span></p>`
          : ''
      }
    </article>`;
  }).join('');
}

function renderTabs() {
  if (!tabsHost) return;
  tabsHost.innerHTML = INDEXES.map(
    (entry) => `
    <button class="chip${entry.key === activeIndex ? ' is-active' : ''}" type="button"
            role="tab" aria-selected="${entry.key === activeIndex}" data-index-tab="${entry.key}">
      ${entry.name}
    </button>`,
  ).join('');
}

function renderNote() {
  const entry = INDEXES.find((item) => item.key === activeIndex) ?? INDEXES[0];

  if (noteHost) noteHost.textContent = entry.note;

  if (bandsHost) {
    bandsHost.innerHTML = INDEXES.map(
      (item) => `
      <div class="meta-list__row">
        <span class="meta-list__key">${item.name}</span>
        <span class="meta-list__value is-mono">${item.unknownBand ? 'belum dikonfirmasi' : item.bands.join(' · ')}</span>
      </div>`,
    ).join('');
  }
}

async function renderMap() {
  const entry = INDEXES.find((item) => item.key === activeIndex) ?? INDEXES[0];
  const period = getPeriod(activePeriod);
  const token = ++requestToken;
  const result = await loadBaselineGeoJson(activeIndex, activePeriod);
  if (token !== requestToken) return;

  if (result.status !== 'ready') {
    mapModule?.setVector(null, {
      index: activeIndex,
      period: activePeriod,
      emptyMessage: `Belum ada hasil pengolahan ${entry.name} untuk ${period?.label ?? activePeriod}. Basemap satelit tetap dapat dijelajahi.`,
    });
  } else {
    mapModule?.setVector(result.geojson, {
      index: activeIndex,
      period: activePeriod,
      quantiles: result.entry?.quantiles ?? [],
      title: `${entry.name} · ${period?.label ?? activePeriod}`,
      emptyMessage: `Belum ada hasil pengolahan ${entry.name} untuk ${period?.label ?? activePeriod}.`,
    });
  }

  if (mapCaption) {
    const raster = getRasterLayer(activePeriod);
    const rasterNote = raster
      ? `citra RGB ${activePeriod} (${raster.sourceFile}) sebagai layer dasar`
      : `citra RGB ${activePeriod} belum tersedia`;
    mapCaption.textContent = result.entry
      ? `Basemap satelit Esri · ${rasterNote} · warna ${entry.name} mengikuti fillColor GeoJSON (${result.entry.features} poligon)`
      : `Basemap satelit Esri · ${rasterNote} · hasil ${entry.name} ${period?.label ?? activePeriod} belum tersedia.`;
  }
}

function renderChart() {
  const rows = getIndexRows(activeIndex);
  chart?.destroy();
  chart = renderIndexChart(chartHost, rows, { keys: [activeIndex] });

  const withValue = rows.filter((row) => typeof row[activeIndex] === 'number').length;
  if (chartState) {
    chartState.textContent = withValue ? `${withValue} periode` : 'Menunggu data';
  }
}

createPeriodFilter(periodHost, {
  active: activePeriod,
  onChange: (code) => {
    activePeriod = code;
    visualMapModule?.setPeriod(code);
    visualMapModule?.refresh();
    if (visualCaption) {
      const period = getPeriod(code);
      visualCaption.textContent = `Periode ${period?.label ?? code} · layer ${visualLayerType.toUpperCase()} (lazy load).`;
    }
  },
});

const VISUAL_LAYERS = [
  { key: 'fdi', label: 'FDI' },
  { key: 'ndvi', label: 'NDVI' },
  { key: 'ndwi', label: 'NDWI' },
];
let visualLayerType = 'fdi';

function renderVisualLayers() {
  if (!visualLayerHost) return;
  visualLayerHost.innerHTML = VISUAL_LAYERS.map(
    (entry) => `
    <button class="chip${entry.key === visualLayerType ? ' is-active' : ''}" type="button"
            data-visual-layer="${entry.key}">${entry.label}</button>`,
  ).join('');
}

visualLayerHost?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-visual-layer]');
  if (!button) return;
  visualLayerType = button.dataset.visualLayer;
  renderVisualLayers();
  visualMapModule?.setLayerType(visualLayerType);
  visualMapModule?.refresh();
  if (visualCaption) {
    visualCaption.textContent = `Layer aktif: ${visualLayerType.toUpperCase()} · warna mengikuti properti color GeoJSON.`;
  }
});

visualRgbToggle?.addEventListener('change', () => {
  visualMapModule?.setRgbEnabled(Boolean(visualRgbToggle.checked));
  visualMapModule?.refresh();
});

if (visualMapModule) {
  renderVisualLayers();
  visualMapModule.setLayerType(visualLayerType);
  visualMapModule.setPeriod(activePeriod);
  visualMapModule.setRgbEnabled(false);
  visualMapModule.refresh();
  if (visualCaption) {
    visualCaption.textContent = `Layer aktif: ${visualLayerType.toUpperCase()} · periode ${getPeriod(activePeriod)?.label ?? activePeriod}.`;
  }
}

renderCards();
renderNote();

window.addEventListener('resize', () => visualMapModule?.invalidate());
