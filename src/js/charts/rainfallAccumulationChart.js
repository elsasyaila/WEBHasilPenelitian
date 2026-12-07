/**
 * Grafik perbandingan akumulasi curah hujan 7 hari dan 30 hari
 * (grouped bar chart) untuk enam periode pengamatan.
 */

import { baseOptions, createChart } from './chartFactory.js';
import { mountEmptyState, EMPTY_STATE_PRESETS } from '../components/emptyState.js';
import { formatDecimal } from '../utils/formatters.js';

const PERIOD_LABELS = ['Juli 2017', 'Oktober 2017', 'Juli 2021', 'Oktober 2021', 'Juli 2026', 'Oktober 2026'];

export function renderAccumulationChart(host, rows = []) {
  if (!host) return null;

  const usable = (rows ?? []).filter((row) => row && row.periode && Number.isFinite(row.h7) && Number.isFinite(row.h30));
  if (usable.length === 0) {
    host.innerHTML = '';
    mountEmptyState(host, {
      ...EMPTY_STATE_PRESETS.chart,
      title: 'Akumulasi curah hujan 7/30 hari belum tersedia',
      text: 'Grafik akan muncul setelah data ERA5-Land akumulasi diunggah atau baseline dimuat.',
    });
    return null;
  }

  // Urutkan sesuai urutan periode standar bila memungkinkan.
  const ordered = PERIOD_LABELS
    .map((label) => usable.find((row) => row.periode === label))
    .filter(Boolean);
  const finalRows = ordered.length === usable.length ? ordered : usable;

  host.innerHTML = '<canvas></canvas>';
  const canvas = host.querySelector('canvas');

  return createChart(canvas, {
    type: 'bar',
    data: {
      labels: finalRows.map((row) => row.periode),
      datasets: [
        {
          label: 'Akumulasi 7 hari',
          data: finalRows.map((row) => row.h7),
          backgroundColor: 'rgba(217, 119, 6, 0.78)',
          borderColor: '#d97706',
          borderWidth: 1.2,
          borderRadius: 3,
          maxBarThickness: 26,
        },
        {
          label: 'Akumulasi 30 hari',
          data: finalRows.map((row) => row.h30),
          backgroundColor: 'rgba(27, 94, 140, 0.78)',
          borderColor: '#1b5e8c',
          borderWidth: 1.2,
          borderRadius: 3,
          maxBarThickness: 26,
        },
      ],
    },
    options: {
      ...baseOptions({ yTitle: 'Curah hujan (mm)', legend: true }),
      plugins: {
        ...baseOptions().plugins,
        legend: {
          display: true,
          position: 'bottom',
          labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, pointStyle: 'rectRounded', padding: 16, font: { size: 11 } },
        },
        tooltip: {
          ...baseOptions().plugins.tooltip,
          callbacks: {
            title: (items) => items?.[0]?.label ?? '',
            label: (context) => `${context.dataset.label}: ${formatDecimal(context.raw, 3)} mm`,
          },
        },
        datalabels: undefined,
      },
      scales: {
        ...baseOptions().scales,
        x: { ...baseOptions().scales.x, ticks: { font: { size: 10.5 }, maxRotation: 30 } },
      },
    },
  });
}