/**
 * Grafik deret indeks spektral (FDI/NDVI/NDWI) per periode.
 * Nilai indeks tidak dihitung di peramban — modul ini hanya menampilkan
 * nilai yang sudah tersedia di dataset.
 */

import { baseOptions, createChart, CHART_COLORS } from './chartFactory.js';
import { mountEmptyState, EMPTY_STATE_PRESETS } from '../components/emptyState.js';
import { getPeriodLabel } from '../config/periods.js';
import { formatDecimal } from '../utils/formatters.js';

const SERIES_COLORS = {
  fdi: CHART_COLORS.teal,
  ndvi: '#4f8a57',
  ndwi: CHART_COLORS.blue,
};

const SERIES_LABELS = {
  fdi: 'FDI',
  ndvi: 'NDVI',
  ndwi: 'NDWI',
};

function buildSeries(rows, key) {
  return rows
    .filter((row) => row[key] !== null && row[key] !== undefined && row.period)
    .map((row) => ({ period: row.period, value: Number(row[key]) }));
}

/**
 * @param {HTMLElement} host
 * @param {Array<object>} rows - baris dengan kolom period + fdi/ndvi/ndwi
 * @param {{ keys?: string[] }} [options] - batasi deret yang ditampilkan
 */
export function renderIndexChart(host, rows = [], { keys = Object.keys(SERIES_LABELS) } = {}) {
  if (!host) return null;

  const series = keys
    .filter((key) => SERIES_LABELS[key])
    .map((key) => ({ key, points: buildSeries(rows, key) }))
    .filter((entry) => entry.points.length > 0);

  if (series.length === 0) {
    host.innerHTML = '';
    mountEmptyState(host, {
      ...EMPTY_STATE_PRESETS.chart,
      title: 'Nilai indeks belum tersedia',
      text: 'Visualisasi indeks spektral memerlukan nilai indeks pada berkas GeoJSON per periode.',
    });
    return null;
  }

  const labels = [...new Set(series.flatMap((entry) => entry.points.map((point) => point.period)))].sort(
    (a, b) => ['J17', 'O17', 'J21', 'O21', 'J26', 'O26'].indexOf(a) - ['J17', 'O17', 'J21', 'O21', 'J26', 'O26'].indexOf(b),
  );

  host.innerHTML = '<canvas></canvas>';
  const canvas = host.querySelector('canvas');
  const base = baseOptions({ legend: true });

  return createChart(canvas, {
    type: 'line',
    data: {
      labels: labels.map((code) => getPeriodLabel(code)),
      datasets: series.map(({ key, points }) => ({
        label: SERIES_LABELS[key],
        data: labels.map((code) => points.find((point) => point.period === code)?.value ?? null),
        borderColor: SERIES_COLORS[key],
        backgroundColor: 'transparent',
        borderWidth: 1.8,
        pointRadius: 2.6,
        spanGaps: true,
        tension: 0.25,
      })),
    },
    options: {
      ...base,
      scales: {
        ...base.scales,
        y: { ...base.scales.y, beginAtZero: false },
      },
      plugins: {
        ...base.plugins,
        tooltip: {
          ...base.plugins.tooltip,
          displayColors: true,
          callbacks: { label: (context) => `${context.dataset.label}: ${formatDecimal(context.raw, 3)}` },
        },
      },
    },
  });
}
