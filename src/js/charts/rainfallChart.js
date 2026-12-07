/**
 * Grafik akumulasi curah hujan ERA5-Land (7 dan 30 hari sebelum akuisisi).
 * Curah hujan diperlakukan sebagai konteks lingkungan, bukan bukti sebab
 * akibat terhadap keberadaan FMD.
 */

import { baseOptions, createChart, CHART_COLORS } from './chartFactory.js';
import { mountEmptyState, EMPTY_STATE_PRESETS } from '../components/emptyState.js';
import { getPeriodLabel } from '../config/periods.js';
import { formatDecimal } from '../utils/formatters.js';
import { periods } from '../config/periods.js';

function readValue(row, keys) {
  for (const key of keys) {
    if (row[key] !== null && row[key] !== undefined && row[key] !== '') return Number(row[key]);
  }
  return null;
}

/**
 * @param {HTMLElement} host
 * @param {Array<object>} rows
 * @param {{ mode?: '7day' | '30day' }} [options]
 */
export function renderRainfallChart(host, rows = [], { mode = '7day' } = {}) {
  if (!host) return null;

  const keys = mode === '30day'
    ? ['rainfall_30d', 'rainfall_30day', 'ch_30', 'rain30']
    : ['rainfall_7d', 'rainfall_7day', 'ch_7', 'rain7'];

  const usable = periods
    .map((period) => {
      const row = rows.find((entry) => entry.period === period.code);
      return row ? { period: period.code, value: readValue(row, keys) } : null;
    })
    .filter((entry) => entry && entry.value !== null && Number.isFinite(entry.value));

  if (usable.length === 0) {
    host.innerHTML = '';
    mountEmptyState(host, {
      ...EMPTY_STATE_PRESETS.chart,
      title: `Curah hujan ${mode === '30day' ? '30' : '7'} hari belum tersedia`,
      text: 'Akumulasi curah hujan per periode akan tampil setelah dataset ERA5-Land diunggah.',
    });
    return null;
  }

  host.innerHTML = '<canvas></canvas>';
  const canvas = host.querySelector('canvas');

  return createChart(canvas, {
    type: 'bar',
    data: {
      labels: usable.map((entry) => getPeriodLabel(entry.period)),
      datasets: [
        {
          label: `Akumulasi ${mode === '30day' ? '30' : '7'} hari`,
          data: usable.map((entry) => entry.value),
          backgroundColor: CHART_COLORS.blueSoft,
          borderColor: CHART_COLORS.blue,
          borderWidth: 1.4,
          borderRadius: 3,
          maxBarThickness: 38,
        },
      ],
    },
    options: {
      ...baseOptions({ yTitle: 'Curah hujan (mm)' }),
      plugins: {
        ...baseOptions().plugins,
        tooltip: {
          ...baseOptions().plugins.tooltip,
          callbacks: { label: (context) => `${formatDecimal(context.raw, 1)} mm` },
        },
      },
    },
  });
}
