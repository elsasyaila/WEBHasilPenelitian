/**
 * Halaman Overview: ringkasan penelitian, peta sebaran, grafik temporal,
 * temuan utama, alur metodologi, dan perspektif sosio-lingkungan.
 */

import '../../main.js';
import '../../css/pages/overview.css';

import { appConfig } from '../../js/config/appConfig.js';
import { periods } from '../../js/config/periods.js';
import { initFmdMap } from '../../js/maps/fmdMap.js';
import { loadBaselineGeoJson } from '../../js/data/baselineData.js';
import { listPhotos } from '../../js/services/documentationStore.js';
import { emptyStateHtml } from '../../js/components/emptyState.js';
import { icon } from '../../js/components/icons.js';
import { formatDateTimeWIB } from '../../js/utils/dateUtils.js';
import { statCardHtml } from '../../js/components/statCard.js';

import Chart from 'chart.js/auto';
import { CHART_COLORS, baseOptions, createChart } from '../../js/charts/chartFactory.js';

/* ---------- Data penelitian yang tersedia (nominal area, ha) ---------- */
const NOMINAL_AREA = {
  years: ['2017', '2021', '2026'],
  july: [20.56, 21.4, 5.04],
  october: [15.24, 17.72, 9.2],
};

const YEARS = [2017, 2021, 2026];
const MONTHS = [
  { code: 7, label: 'Juli', short: 'Jul' },
  { code: 10, label: 'Oktober', short: 'Okt' },
];

function periodCodeFor(year, month) {
  const suffix = String(year).slice(-2);
  const letter = month === 7 ? 'J' : 'O';
  return `${letter}${suffix}`;
}

/* ---------- A. Hero (sudah di HTML) ---------- */

/* ---------- B. Statistik utama ---------- */
function renderStats() {
  const host = document.querySelector('[data-overview-stats]');
  if (!host) return;

  const cards = [
    {
      icon: 'calendar',
      label: 'Observation Years',
      value: '3',
      unit: 'tahun',
      meta: '2017 · 2021 · 2026',
      href: '/temporal/',
    },
    {
      icon: 'layers',
      label: 'Observation Periods',
      value: '6',
      unit: 'periode',
      meta: 'Juli & Oktober',
      href: '/temporal/',
    },
    {
      icon: 'chart',
      label: 'Maximum Nominal Area',
      value: '21,40',
      unit: 'ha',
      meta: 'Juli 2021',
      href: '/fmd/',
    },
    {
      icon: 'target',
      label: 'Minimum Nominal Area',
      value: '5,04',
      unit: 'ha',
      meta: 'Juli 2026',
      href: '/fmd/',
    },
    {
      icon: 'quote',
      label: 'Perspektif Sosio-Lingkungan',
      value: 'Wawancara',
      unit: '',
      meta: 'Buka modul',
      href: '/interview/',
    },
  ];

  host.innerHTML = cards
    .map(
      (card) => `
      <a class="stat stat--premium stat--link" href="${card.href}">
        <span class="stat__icon" aria-hidden="true">${icon(card.icon)}</span>
        <p class="stat__label">${card.label}</p>
        <p class="stat__value">
          ${card.value}<span class="stat__unit">${card.unit}</span>
        </p>
        <p class="stat__meta">${card.meta}</p>
      </a>`,
    )
    .join('');
}

/* ---------- Modul analisis: tautan langsung ---------- */
function renderModuleLinks() {
  const host = document.querySelector('[data-overview-modules]');
  if (!host) return;

  const items = [
    { key: 'fmd', label: 'Sebaran FMD', href: '/fmd/', icon: 'layers', code: 'FMD' },
    { key: 'indices', label: 'Indeks Spektral', href: '/indices/', icon: 'spectrum', code: 'IDX' },
    { key: 'temporal', label: 'Analisis Temporal', href: '/temporal/', icon: 'trend', code: 'TMP' },
    { key: 'rainfall', label: 'Curah Hujan', href: '/rainfall/', icon: 'rain', code: 'CH' },
    { key: 'field-documentation', label: 'Dokumentasi', href: '/field-documentation/', icon: 'camera', code: 'DOC' },
    { key: 'interview', label: 'Wawancara', href: '/interview/', icon: 'quote', code: 'WAW' },
    { key: 'methodology', label: 'Metodologi', href: '/methodology/', icon: 'book', code: 'MET' },
  ];

  host.innerHTML = items
    .map(
      (item) => `
      <a class="module-link" href="${item.href}">
        <span class="module-link__icon" aria-hidden="true">${icon(item.icon)}</span>
        <span class="module-link__label">${item.label}</span>
        <span class="module-link__code">${item.code}</span>
      </a>`,
    )
    .join('');
}

/* ---------- C. Peta sebaran ---------- */
function renderFilterChips(container, items, active, onChange) {
  if (!container) return;
  container.innerHTML = items
    .map(
      (item) => `
      <button class="chip${item.value === active ? ' is-active' : ''}" type="button"
              data-filter-value="${item.value}" aria-pressed="${item.value === active}">
        ${item.label}
      </button>`,
    )
    .join('');

  container.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-filter-value]');
    if (!btn) return;
    const value = btn.dataset.filterValue;
    if (value === active) return;
    active = value;
    container.querySelectorAll('[data-filter-value]').forEach((el) => {
      const isActive = el.dataset.filterValue === active;
      el.classList.toggle('is-active', isActive);
      el.setAttribute('aria-pressed', String(isActive));
    });
    onChange?.(active);
  });

  return {
    get value() {
      return active;
    },
    set(value) {
      active = value;
      container.querySelectorAll('[data-filter-value]').forEach((el) => {
        const isActive = el.dataset.filterValue === active;
        el.classList.toggle('is-active', isActive);
        el.setAttribute('aria-pressed', String(isActive));
      });
    },
  };
}

async function initMap() {
  const shell = document.querySelector('[data-overview-map-shell]');
  if (!shell) return;

  const mapModule = initFmdMap(shell);

  const yearContainer = document.querySelector('[data-overview-year-filter]');
  const monthContainer = document.querySelector('[data-overview-month-filter]');

  let currentYear = 2021;
  let currentMonth = 7;

  const yearFilter = renderFilterChips(
    yearContainer,
    YEARS.map((y) => ({ value: String(y), label: String(y) })),
    String(currentYear),
    (value) => {
      currentYear = Number(value);
      loadPeriod();
    },
  );

  const monthFilter = renderFilterChips(
    monthContainer,
    MONTHS.map((m) => ({ value: String(m.code), label: m.label })),
    String(currentMonth),
    (value) => {
      currentMonth = Number(value);
      loadPeriod();
    },
  );

  const loadPeriod = async () => {
    const code = periodCodeFor(currentYear, currentMonth);
    const result = await loadBaselineGeoJson('fmd_classification', code);
    if (result.status === 'error' || !result.geojson) {
      mapModule?.reset();
    } else {
      mapModule?.setGeojson(result.geojson, code);
    }
  };

  // initial
  const initialCode = periodCodeFor(currentYear, currentMonth);
  const initialResult = await loadBaselineGeoJson('fmd_classification', initialCode);
  if (initialResult.status === 'error' || !initialResult.geojson) {
    mapModule?.reset();
  } else {
    mapModule?.setGeojson(initialResult.geojson, initialCode);
  }

  const resetBtn = shell.querySelector('[data-map-reset]');
  resetBtn?.addEventListener('click', () => {
    mapModule?.map?.setView([-6.0285, 106.6555], 13);
  });

  // sync chart click: handled separately
  shell.style.cursor = '';

  return { mapModule, yearFilter, monthFilter, loadPeriod };
}

/* ---------- D. Grafik temporal ---------- */
function renderTemporalChart() {
  const host = document.querySelector('[data-overview-area-chart]');
  if (!host) return null;

  host.innerHTML = '<canvas></canvas>';
  const canvas = host.querySelector('canvas');

  const labels = NOMINAL_AREA.years;

  // Plugin label angka di atas batang
  const dataLabelPlugin = {
    id: 'overviewDataLabels',
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      chart.data.datasets.forEach((dataset, i) => {
        const meta = chart.getDatasetMeta(i);
        meta.data.forEach((bar, index) => {
          const value = dataset.data[index];
          ctx.save();
          ctx.fillStyle = '#1c3446';
          ctx.font = '600 10px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(`${value.toFixed(2)}`, bar.x, bar.y - 4);
          ctx.restore();
        });
      });
    },
  };

  const options = baseOptions({ yTitle: 'Luas (ha)', legend: true });
  options.plugins.legend.position = 'bottom';

  return createChart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Juli',
          data: NOMINAL_AREA.july,
          backgroundColor: CHART_COLORS.teal,
          borderColor: CHART_COLORS.teal,
          borderWidth: 0,
          borderRadius: 4,
          maxBarThickness: 34,
        },
        {
          label: 'Oktober',
          data: NOMINAL_AREA.october,
          backgroundColor: CHART_COLORS.amber,
          borderColor: CHART_COLORS.amber,
          borderWidth: 0,
          borderRadius: 4,
          maxBarThickness: 34,
        },
      ],
    },
    options: {
      ...options,
      onClick: (_event, elements) => {
        if (!elements.length) return;
        const idx = elements[0].index;
        const year = NOMINAL_AREA.years[idx];
        const month = elements[0].datasetIndex === 0 ? 7 : 10;
        // sinkronkan filter peta
        const yearFilterBtn = document.querySelector(
          `[data-overview-year-filter] [data-filter-value="${year}"]`,
        );
        yearFilterBtn?.click();
        const monthFilterBtn = document.querySelector(
          `[data-overview-month-filter] [data-filter-value="${month}"]`,
        );
        monthFilterBtn?.click();
      },
      plugins: {
        ...options.plugins,
        tooltip: {
          ...options.plugins.tooltip,
          callbacks: {
            label: (context) => `${context.dataset.label}: ${context.raw.toFixed(2)} ha`,
          },
        },
      },
    },
    plugins: [dataLabelPlugin],
  });
}

/* ---------- Clock ---------- */
function renderClock() {
  const node = document.querySelector('[data-clock]');
  if (!node) return;
  const tick = () => {
    node.textContent = formatDateTimeWIB(new Date());
  };
  tick();
  window.setInterval(tick, 60000);
}

async function init() {
  renderStats();
  renderModuleLinks();
  const mapCtx = await initMap();
  renderTemporalChart();
  renderClock();

  // expose for potential external use
  window.__overviewMap = mapCtx;
}

init();
