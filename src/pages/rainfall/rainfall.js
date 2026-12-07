/**
 * Halaman Analisis Curah Hujan ERA5-Land.
 *
 * - Grafik harian (line) dari ERA5Land_Curah_Hujan_Harian.csv
 * - Grafik akumulasi 7/30 hari (grouped bar) dari ERA5Land_Akumulasi_7_30_Hari.csv
 * - Ringkasan statistik dihitung otomatis dari data
 * - Upload CSV dengan validasi kolom, persistensi ke database, riwayat versi
 */

import '../../main.js';
import '../../css/pages/rainfall.css';

import { renderStatCards } from '../../js/components/statCard.js';
import { renderDailyRainfallChart } from '../../js/charts/rainfallDailyChart.js';
import { renderAccumulationChart } from '../../js/charts/rainfallAccumulationChart.js';
import { formatDecimal } from '../../js/utils/formatters.js';
import {
  parseDailyCsv,
  parseAccumulationCsv,
  computeDailyStats,
  topAccumulationPeriod,
} from '../../js/data/rainfallProcessor.js';
const BASE = import.meta.env.BASE_URL || '/';
const DAILY_CSV = BASE + 'data/baseline/csv/ERA5Land_Curah_Hujan_Harian.csv';
const ACCUM_CSV = BASE + 'data/baseline/csv/ERA5Land_Akumulasi_7_30_Hari.csv';

const dailyChartHost = document.querySelector('[data-daily-chart]');
const accumChartHost = document.querySelector('[data-accum-chart]');
const statsHost = document.querySelector('[data-rain-stats]');
const dailyCountHost = document.querySelector('[data-daily-count]');

const dailyStartInput = document.querySelector('[data-daily-start]');
const dailyEndInput = document.querySelector('[data-daily-end]');

let dailyRows = [];
let accumRows = [];

async function loadBaseline() {
  try {
    const response = await fetch(DAILY_CSV);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    dailyRows = parseDailyCsv(text);
  } catch (error) {
    console.warn('Gagal memuat baseline harian:', error);
    dailyRows = [];
  }

  try {
    const response = await fetch(ACCUM_CSV);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    accumRows = parseAccumulationCsv(text);
  } catch (error) {
    console.warn('Gagal memuat baseline akumulasi:', error);
    accumRows = [];
  }
}

function applyDailyRange() {
  const start = dailyStartInput?.value;
  const end = dailyEndInput?.value;
  let filtered = dailyRows;
  if (start) filtered = filtered.filter((row) => row.tanggal >= start);
  if (end) filtered = filtered.filter((row) => row.tanggal <= end);
  renderDailyChart(filtered);
  updateStats();
}

function renderDailyChart(rows) {
  renderDailyRainfallChart(dailyChartHost, rows);
  if (dailyCountHost) dailyCountHost.textContent = `${rows.length} hari`;
}

function renderAccumChart() {
  renderAccumulationChart(accumChartHost, accumRows);
}

function updateStats() {
  const dailyStats = computeDailyStats(dailyRows);
  const top = topAccumulationPeriod(accumRows);

  const cards = [
    {
      label: 'Rata-rata harian',
      value: dailyStats ? formatDecimal(dailyStats.average, 3) : '—',
      unit: 'mm/hari',
      meta: dailyStats ? `${dailyStats.count} hari pengamatan` : 'Data harian belum tersedia',
      accent: true,
    },
    {
      label: 'Curah hujan maksimum',
      value: dailyStats ? formatDecimal(dailyStats.max, 3) : '—',
      unit: 'mm/hari',
      meta: dailyStats?.maxDate ? `Pada ${dailyStats.maxDate}` : '',
    },
    {
      label: 'Curah hujan minimum',
      value: dailyStats ? formatDecimal(dailyStats.min, 3) : '—',
      unit: 'mm/hari',
      meta: dailyStats ? 'Nilai terendah dalam rentang data' : '',
    },
    {
      label: 'Akumulasi 30 hari tertinggi',
      value: top ? formatDecimal(top.h30, 3) : '—',
      unit: 'mm',
      meta: top ? `${top.periode}${top.tanggalCitra ? ` · citra ${top.tanggalCitra}` : ''}` : 'Data akumulasi belum tersedia',
    },
  ];

  renderStatCards(statsHost, cards);
}

function wireDailyRange() {
  document.querySelector('[data-daily-apply]')?.addEventListener('click', applyDailyRange);
  document.querySelector('[data-daily-reset]')?.addEventListener('click', () => {
    if (dailyStartInput) dailyStartInput.value = '';
    if (dailyEndInput) dailyEndInput.value = '';
    renderDailyChart(dailyRows);
    updateStats();
  });
}

async function init() {
  await loadBaseline();
  if (dailyRows.length) {
    const dates = dailyRows.map((r) => r.tanggal).sort();
    if (dailyStartInput) dailyStartInput.value = dates[0];
    if (dailyEndInput) dailyEndInput.value = dates[dates.length - 1];
  }
  renderDailyChart(dailyRows);
  renderAccumChart();
  updateStats();
  wireDailyRange();
}

init();