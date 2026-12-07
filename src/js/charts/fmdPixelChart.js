/**
 * Grafik jumlah piksel sebaran FMD per periode.
 */

import { baseOptions, createChart, CHART_COLORS } from './chartFactory.js';
import { mountEmptyState, EMPTY_STATE_PRESETS } from '../components/emptyState.js';
import { getPeriodLabel } from '../config/periods.js';
import { formatNumber } from '../utils/formatters.js';

function readPixels(row) {
  return row.pixels ?? row.pixel_count ?? row.jumlah_piksel ?? row.count ?? null;
}

export function renderFmdPixelChart(host, rows = []) {
  if (!host) return null;

  const usable = rows.filter((row) => row.period && readPixels(row) !== null);
  if (usable.length === 0) {
    host.innerHTML = '';
    mountEmptyState(host, {
      ...EMPTY_STATE_PRESETS.chart,
      title: 'Jumlah piksel belum tersedia',
      text: 'Deret jumlah piksel terklasifikasi akan tampil setelah dataset piksel FMD diunggah.',
    });
    return null;
  }

  host.innerHTML = '<canvas></canvas>';
  const canvas = host.querySelector('canvas');

  return createChart(canvas, {
    type: 'line',
    data: {
      labels: usable.map((row) => getPeriodLabel(row.period)),
      datasets: [
        {
          label: 'Piksel sebaran FMD',
          data: usable.map((row) => readPixels(row)),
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
      ...baseOptions({ yTitle: 'Jumlah piksel' }),
      plugins: {
        ...baseOptions().plugins,
        tooltip: {
          ...baseOptions().plugins.tooltip,
          callbacks: { label: (context) => `Piksel: ${formatNumber(context.raw)}` },
        },
      },
    },
  });
}
