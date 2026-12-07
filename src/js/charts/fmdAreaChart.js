/**
 * Grafik luas sebaran FMD per periode.
 * Hanya dirender bila ada baris data; selain itu empty state.
 */

import { baseOptions, createChart, destroyChart, CHART_COLORS } from './chartFactory.js';
import { mountEmptyState, EMPTY_STATE_PRESETS } from '../components/emptyState.js';
import { getPeriod, getPeriodLabel } from '../config/periods.js';
import { formatArea, formatDecimal } from '../utils/formatters.js';

function readArea(row) {
  return row.nominal_area_m2 ?? row.area_m2 ?? row.area ?? row.luas ?? row.luas_m2 ?? null;
}

function toDisplay(value, unit) {
  const number = Number(value);
  if (unit === 'ha') return number / 10000;
  return number;
}

function formatValue(value, unit) {
  if (unit === 'ha') return `${formatDecimal(value, 2)} ha`;
  return formatArea(value);
}

/**
 * @param {HTMLElement} host - kontainer grafik (berisi <canvas>)
 * @param {Array<object>} rows
 * @param {{ onSelectPeriod?: (code: string) => void, unit?: 'm2'|'ha', grouped?: boolean }} [options]
 */
export function renderFmdAreaChart(host, rows = [], { onSelectPeriod, unit = 'm2', grouped = false, yMax = null } = {}) {
  if (!host) return null;

  const usable = rows.filter((row) => row.period && readArea(row) !== null);
  if (usable.length === 0) {
    host.innerHTML = '';
    mountEmptyState(host, {
      ...EMPTY_STATE_PRESETS.chart,
      title: 'Luas FMD belum dapat dihitung',
      text: 'Grafik luas per periode akan tampil setelah dataset luas sebaran FMD diunggah.',
    });
    return null;
  }

  host.innerHTML = '<canvas></canvas>';
  const canvas = host.querySelector('canvas');

  if (grouped) {
    const years = [2017, 2021, 2026];
    const julyValues = years.map((year) => {
      const code = `J${String(year).slice(-2)}`;
      const row = usable.find((item) => item.period === code);
      return row ? toDisplay(readArea(row), unit) : null;
    });
    const octValues = years.map((year) => {
      const code = `O${String(year).slice(-2)}`;
      const row = usable.find((item) => item.period === code);
      return row ? toDisplay(readArea(row), unit) : null;
    });

    const options = baseOptions({ yTitle: unit === 'ha' ? 'Luas (ha)' : 'Luas (m²)', legend: true });
    options.onClick = (_event, elements) => {
      if (!elements.length) return;
      const datasetIndex = elements[0].datasetIndex;
      const index = elements[0].index;
      const code = datasetIndex === 0 ? `J${String(years[index]).slice(-2)}` : `O${String(years[index]).slice(-2)}`;
      if (code) onSelectPeriod?.(code);
    };

    const barLabelsPlugin = {
      id: 'temporalBarLabels',
      afterDatasetsDraw(chart) {
        const { ctx } = chart;
        chart.data.datasets.forEach((dataset) => {
          const meta = chart.getDatasetMeta(chart.data.datasets.indexOf(dataset));
          meta.data.forEach((bar, index) => {
            const value = dataset.data[index];
            if (value === null || value === undefined) return;
            ctx.save();
            ctx.fillStyle = '#1c3446';
            ctx.font = '600 10px Inter, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(formatValue(value, unit), bar.x, bar.y - 4);
            ctx.restore();
          });
        });
      },
    };

    return createChart(canvas, {
      type: 'bar',
      data: {
        labels: years.map(String),
        datasets: [
          {
            label: 'Juli',
            data: julyValues,
            backgroundColor: CHART_COLORS.tealSoft,
            borderColor: CHART_COLORS.teal,
            borderWidth: 1.5,
            borderRadius: 3,
            maxBarThickness: 46,
          },
          {
            label: 'Oktober',
            data: octValues,
            backgroundColor: CHART_COLORS.blueSoft,
            borderColor: CHART_COLORS.blue,
            borderWidth: 1.5,
            borderRadius: 3,
            maxBarThickness: 46,
          },
        ],
      },
      options: {
        ...options,
        plugins: {
          ...options.plugins,
          tooltip: {
            ...options.plugins.tooltip,
            callbacks: {
              label: (context) => `${context.dataset.label}: ${formatValue(context.raw, unit)}`,
            },
          },
        },
      },
      plugins: [barLabelsPlugin],
    });
  }

  const options = baseOptions({ yTitle: unit === 'ha' ? 'Luas (ha)' : 'Luas (m²)' });
  if (yMax !== null && yMax !== undefined && options.scales?.y) {
    options.scales.y.max = yMax;
    options.scales.y.beginAtZero = true;
  }
  options.onClick = (_event, elements) => {
    if (!elements.length) return;
    const code = usable[elements[0].index]?.period;
    if (code) onSelectPeriod?.(code);
  };

  const barLabelsPlugin = {
    id: 'temporalBarLabels',
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      chart.data.datasets.forEach((dataset) => {
        const meta = chart.getDatasetMeta(chart.data.datasets.indexOf(dataset));
        meta.data.forEach((bar, index) => {
          const value = dataset.data[index];
          if (value === null || value === undefined) return;
          ctx.save();
          ctx.fillStyle = '#1c3446';
          ctx.font = '600 10px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(formatValue(value, unit), bar.x, bar.y - 4);
          ctx.restore();
        });
      });
    },
  };

  return createChart(canvas, {
    type: 'bar',
    data: {
      labels: usable.map((row) => getPeriodLabel(row.period)),
      datasets: [
        {
          label: 'Luas nominal kandidat FMD',
          data: usable.map((row) => toDisplay(readArea(row), unit)),
          backgroundColor: CHART_COLORS.tealSoft,
          borderColor: CHART_COLORS.teal,
          borderWidth: 1.5,
          borderRadius: 3,
          maxBarThickness: 46,
        },
      ],
    },
    options: {
      ...options,
      plugins: {
        ...options.plugins,
        tooltip: {
          ...options.plugins.tooltip,
          callbacks: {
            label: (context) => `Luas: ${formatValue(context.raw, unit)}`,
          },
        },
      },
    },
    plugins: [barLabelsPlugin],
  });
}

export { destroyChart };
