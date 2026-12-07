/**
 * Grafik curah hujan harian ERA5-Land (line chart interaktif).
 */

import { baseOptions, createChart } from './chartFactory.js';
import { mountEmptyState, EMPTY_STATE_PRESETS } from '../components/emptyState.js';
import { formatDecimal } from '../utils/formatters.js';

export function renderDailyRainfallChart(host, rows = []) {
  if (!host) return null;

  const usable = (rows ?? []).filter((row) => row && row.tanggal && Number.isFinite(row.value));
  if (usable.length === 0) {
    host.innerHTML = '';
    mountEmptyState(host, {
      ...EMPTY_STATE_PRESETS.chart,
      title: 'Curah hujan harian belum tersedia',
      text: 'Grafik akan muncul setelah data ERA5-Land harian diunggah atau baseline dimuat.',
    });
    return null;
  }

  host.innerHTML = '<canvas></canvas>';
  const canvas = host.querySelector('canvas');

  return createChart(canvas, {
    type: 'line',
    data: {
      labels: usable.map((row) => row.tanggal),
      datasets: [
        {
          label: 'Curah hujan harian',
          data: usable.map((row) => row.value),
          borderColor: '#1b5e8c',
          backgroundColor: 'rgba(27, 94, 140, 0.12)',
          borderWidth: 1.6,
          pointRadius: usable.length > 60 ? 0 : 2.5,
          pointHoverRadius: 4,
          tension: 0.25,
          fill: true,
        },
      ],
    },
    options: {
      ...baseOptions({ yTitle: 'Curah hujan (mm/hari)', xTitle: 'Tanggal' }),
      plugins: {
        ...baseOptions().plugins,
        legend: { display: true, position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, pointStyle: 'rectRounded', padding: 16, font: { size: 11 } } },
        tooltip: {
          ...baseOptions().plugins.tooltip,
          callbacks: {
            title: (items) => items?.[0]?.label ?? '',
            label: (context) => `Curah hujan: ${formatDecimal(context.raw, 3)} mm/hari`,
          },
        },
      },
      scales: {
        ...baseOptions().scales,
        x: {
          ...baseOptions().scales.x,
          ticks: { font: { size: 9.5 }, maxRotation: 45, autoSkip: true, maxTicksLimit: 12 },
        },
      },
    },
  });
}