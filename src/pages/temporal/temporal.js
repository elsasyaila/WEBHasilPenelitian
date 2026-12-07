/**
 * Halaman Analisis Temporal: deret periode, ringkasan perubahan, dan
 * grafik luas/poligon. Semua angka dihitung dari GeoJSON baseline per
 * periode (lihat scripts/build-baseline-summary.mjs).
 */

import '../../main.js';
import '../../css/pages/temporal.css';

import { periods, getPeriod } from '../../js/config/periods.js';
import { getBaselineEntry, getFmdAreaRows } from '../../js/data/baselineData.js';
import { renderFmdAreaChart } from '../../js/charts/fmdAreaChart.js';
import { renderStatCards } from '../../js/components/statCard.js';
import { formatArea, formatPercent, EMPTY_VALUE } from '../../js/utils/formatters.js';

const STAGES = [
  { label: 'Juli 2017', note: 'Periode pengamatan awal' },
  { label: 'Oktober 2017', note: 'Pengamatan Oktober' },
  { label: 'Juli 2021', note: 'Pengamatan Juli' },
  { label: 'Oktober 2021', note: 'Pengamatan Oktober' },
  { label: 'Juli 2026', note: 'Pengamatan Juli' },
  { label: 'Oktober 2026', note: 'Periode pengamatan terbaru' },
];

const areaRows = getFmdAreaRows();

function renderSteps() {
  const host = document.querySelector('[data-temporal-steps]');
  if (!host) return;
  host.innerHTML = periods
    .map(
      (period, index) => `
      <div class="step-rail__item">
        <span class="step-rail__marker"><i></i>${String(index + 1).padStart(2, '0')}</span>
        <span class="step-rail__label">${STAGES[index]?.label ?? period.label}</span>
        <span class="step-rail__note">${STAGES[index]?.note ?? period.season}</span>
        <span class="step-rail__note">${
          getBaselineEntry('fmd_classification', period.code)?.pixels ?? EMPTY_VALUE
        } piksel kandidat</span>
      </div>`,
    )
    .join('');
}

function readArea(row) {
  return row?.nominal_area_m2 ?? row?.area_m2 ?? row?.area ?? row?.luas ?? row?.luas_m2 ?? null;
}

function renderStats() {
  const host = document.querySelector('[data-temporal-stats]');
  if (!host) return;

  const values = areaRows.map(readArea).filter((value) => value !== null && value !== undefined);
  const max = values.length ? Math.max(...values) : null;
  const maxRow = areaRows.find((row) => readArea(row) === max);
  const mean = values.length ? values.reduce((sum, value) => sum + Number(value), 0) / values.length : null;

  const july2026 = areaRows.find((row) => row.period === 'J26');
  const oct2026 = areaRows.find((row) => row.period === 'O26');
  const julyValue = july2026 ? Number(readArea(july2026)) : null;
  const octValue = oct2026 ? Number(readArea(oct2026)) : null;
  const delta2026 = julyValue !== null && octValue !== null ? octValue - julyValue : null;
  const percent2026 = julyValue ? (delta2026 / julyValue) * 100 : null;

  renderStatCards(host, [
    {
      label: 'Jumlah Periode Pengamatan',
      value: String(periods.length),
      unit: 'periode',
      meta: 'Periode pengamatan 2017, 2021, dan 2026',
      accent: true,
    },
    {
      label: 'Luas Nominal Tertinggi',
      value: max !== null ? formatArea(max) : EMPTY_VALUE,
      meta: maxRow ? `${getPeriod(maxRow.period)?.label ?? maxRow.period}` : 'Maksimum antar periode',
    },
    {
      label: 'Rata-rata Luas Nominal',
      value: mean !== null ? formatArea(mean) : EMPTY_VALUE,
      meta: 'Rata-rata aritmetika enam periode',
    },
    {
      label: 'Perubahan Juli–Oktober 2026',
      value:
        delta2026 !== null
          ? `${delta2026 > 0 ? '+' : delta2026 < 0 ? '−' : ''}${formatArea(Math.abs(delta2026))} (${percent2026 > 0 ? '+' : ''}${formatPercent(percent2026)})`
          : EMPTY_VALUE,
      meta: 'Juli 2026 → Oktober 2026',
    },
  ]);
}

function renderPairs() {
  const host = document.querySelector('[data-temporal-pairs]');
  if (!host) return;

  const years = [2017, 2021, 2026];
  host.innerHTML = years
    .map((year) => {
      const julyCode = `J${String(year).slice(-2)}`;
      const octCode = `O${String(year).slice(-2)}`;
      const julyRow = areaRows.find((row) => row.period === julyCode);
      const octRow = areaRows.find((row) => row.period === octCode);
      const julyValue = julyRow ? Number(readArea(julyRow)) : null;
      const octValue = octRow ? Number(readArea(octRow)) : null;
      const delta = julyValue !== null && octValue !== null ? octValue - julyValue : null;
      const percent = julyValue ? (delta / julyValue) * 100 : null;

      return `
        <div class="meta-list__row" style="flex-direction:column;align-items:flex-start;gap:4px;">
          <span class="meta-list__key">${year}</span>
          <span class="meta-list__value is-mono">Juli ${julyValue !== null ? formatArea(julyValue) : EMPTY_VALUE} → Oktober ${octValue !== null ? formatArea(octValue) : EMPTY_VALUE}</span>
          <span class="meta-list__value is-mono">Perubahan: ${delta === null ? EMPTY_VALUE : `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${formatArea(Math.abs(delta))} (${percent > 0 ? '+' : ''}${formatPercent(percent)})`}</span>
        </div>`;
    })
    .join('');
}

function renderSummaryPills() {
  document.querySelectorAll('[data-temporal-chart-state]').forEach((node) => {
    node.textContent = `${areaRows.length} periode`;
  });
}

renderSteps();
renderStats();
renderPairs();
renderSummaryPills();

renderFmdAreaChart(document.querySelector('[data-temporal-area-chart]'), areaRows, { unit: 'ha', grouped: true });

const julyRows = areaRows.filter((row) => row.period.startsWith('J'));
const octoberRows = areaRows.filter((row) => row.period.startsWith('O'));
const maxHa = Math.max(...areaRows.map((row) => Number(readArea(row)) / 10000));
const commonMax = Number.isFinite(maxHa) ? Math.ceil(maxHa / 5) * 5 : null;
renderFmdAreaChart(document.querySelector('[data-temporal-july-chart]'), julyRows, { unit: 'ha', yMax: commonMax });
renderFmdAreaChart(document.querySelector('[data-temporal-october-chart]'), octoberRows, { unit: 'ha', yMax: commonMax });
