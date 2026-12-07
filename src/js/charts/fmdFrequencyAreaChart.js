/**
 * Grafik luasan sebaran FMD berdasarkan frekuensi kemunculan (1–6 periode).
 * Data diambil dari CSV frekuensi_dan_luasan_fmd_6_periode.
 */

import { baseOptions, createChart, CHART_COLORS } from './chartFactory.js';
import { mountEmptyState, EMPTY_STATE_PRESETS } from '../components/emptyState.js';
import { formatNumber } from '../utils/formatters.js';

function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = line.split(',');
    const row = {};
    headers.forEach((header, index) => {
      row[header] = (cols[index] ?? '').trim();
    });
    return row;
  });
}

export async function renderFmdFrequencyAreaChart(host, { onSelectFrequency } = {}) {
  if (!host) return null;

  let rows = [];
  try {
    const response = await fetch((import.meta.env.BASE_URL || '/') + 'data/baseline/csv/frekuensi_dan_luasan_fmd_6_periode.csv');
    const text = await response.text();
    rows = parseCsv(text)
      .map((row) => ({
        frequency: Number(row.Frekuensi_kemunculan_periode),
        pixels: Number(row.Jumlah_piksel),
        areaHa: Number(row.Luas_ha),
      }))
      .filter((row) => row.frequency >= 1 && Number.isFinite(row.areaHa));
  } catch (error) {
    rows = [];
  }

  if (rows.length === 0) {
    host.innerHTML = '';
    mountEmptyState(host, {
      ...EMPTY_STATE_PRESETS.chart,
      title: 'Luasan berdasarkan frekuensi belum tersedia',
      text: 'Grafik akan tampil setelah CSV frekuensi dan luasan FMD dimuat.',
    });
    return null;
  }

  host.innerHTML = '<canvas></canvas>';
  const canvas = host.querySelector('canvas');

  const labels = rows.map((row) => `${row.frequency} periode`);
  const data = rows.map((row) => row.areaHa);

  const options = baseOptions({ yTitle: 'Luas Sebaran FMD (ha)', xTitle: 'Frekuensi Kemunculan dalam Enam Periode' });
  options.layout = { padding: { top: 28 } };
  options.onClick = (_event, elements) => {
    if (!elements.length) return;
    const frequency = rows[elements[0].index]?.frequency;
    if (frequency) onSelectFrequency?.(frequency);
  };
  options.plugins.tooltip = {
    ...options.plugins.tooltip,
    callbacks: {
      title: (items) => `${items[0].label}`,
      label: (context) => {
        const row = rows[context.dataIndex];
        return [
          `Luas: ${formatNumber(row.areaHa)} ha`,
          `Piksel: ${formatNumber(row.pixels)}`,
        ];
      },
    },
  };

  // Inline plugin to draw value labels above bars (ha + pixel count), matching source chart.
  const labelPlugin = {
    id: 'freqAreaLabels',
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      ctx.save();
      ctx.font = '600 10px Inter, system-ui, sans-serif';
      ctx.fillStyle = '#1c3446';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      chart.data.datasets[0].data.forEach((value, index) => {
        const meta = chart.getDatasetMeta(0);
        const bar = meta.data[index];
        if (!bar) return;
        const row = rows[index];
        const x = bar.x;
        const y = bar.y;
        ctx.fillText(`${row.areaHa.toFixed(2)} ha`, x, y - 12);
        ctx.font = '400 9px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#5c7185';
        ctx.fillText(`(${formatNumber(row.pixels)} piksel)`, x, y - 2);
        ctx.font = '600 10px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#1c3446';
      });
      ctx.restore();
    },
  };

  return createChart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Luasan Sebaran FMD',
          data,
          backgroundColor: CHART_COLORS.blueSoft,
          borderColor: CHART_COLORS.blue,
          borderWidth: 1.5,
          borderRadius: 3,
          maxBarThickness: 56,
        },
      ],
    },
    options,
    plugins: [labelPlugin],
  });}
