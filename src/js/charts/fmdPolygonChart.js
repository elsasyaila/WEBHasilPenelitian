/**
 * Grafik jumlah poligon sebaran FMD per periode.
 * Angka berasal dari jumlah fitur pada GeoJSON klasifikasi, bukan taksiran.
 */

import { baseOptions, createChart, CHART_COLORS } from './chartFactory.js';
import { mountEmptyState, EMPTY_STATE_PRESETS } from '../components/emptyState.js';
import { getPeriodLabel } from '../config/periods.js';
import { formatNumber } from '../utils/formatters.js';

function readPolygons(row) {
  return row.polygons ?? row.polygon_count ?? row.features ?? null;
}

export function renderFmdPolygonChart(host, rows = []) {
  if (!host) return null;

  const usable = rows.filter((row) => row.period && readPolygons(row) !== null);
  if (usable.length === 0) {
    host.innerHTML = '';
    mountEmptyState(host, {
      ...EMPTY_STATE_PRESETS.chart,
      title: 'Jumlah poligon belum tersedia',
      text: 'Deret jumlah poligon akan tampil setelah GeoJSON klasifikasi FMD tersedia.',
    });
    return null;
  }

  host.innerHTML = '<canvas></canvas>';
  const canvas = host.querySelector('canvas');

  const options = baseOptions({ yTitle: 'Jumlah poligon' });

  return createChart(canvas, {
    type: 'line',
    data: {
      labels: usable.map((row) => getPeriodLabel(row.period)),
      datasets: [
        {
          label: 'Poligon sebaran FMD',
          data: usable.map((row) => readPolygons(row)),
          borderColor: CHART_COLORS.blue,
          backgroundColor: CHART_COLORS.blueSoft,
          borderWidth: 1.8,
          pointRadius: 3,
          pointBackgroundColor: '#fff',
          pointBorderColor: CHART_COLORS.blue,
          pointBorderWidth: 1.6,
          fill: true,
          tension: 0.25,
        },
      ],
    },
    options: {
      ...options,
      plugins: {
        ...options.plugins,
        tooltip: {
          ...options.plugins.tooltip,
          callbacks: { label: (context) => `Poligon: ${formatNumber(context.raw)}` },
        },
      },
    },
  });
}
