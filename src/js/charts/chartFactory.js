/**
 * Pabrik grafik bersama: tema, tipografi, dan perilaku dasar Chart.js
 * agar seluruh visualisasi konsisten secara visual.
 */

import Chart from 'chart.js/auto';

export const CHART_COLORS = {
  teal: '#0e7c86',
  tealSoft: 'rgba(14, 124, 134, 0.16)',
  blue: '#1b5e8c',
  blueSoft: 'rgba(27, 94, 140, 0.14)',
  navy: '#12324d',
  muted: '#8499aa',
  line: '#e2e8ee',
  amber: '#b98432',
};

const FONT_FAMILY = "'Inter', system-ui, sans-serif";

Chart.defaults.font.family = FONT_FAMILY;
Chart.defaults.font.size = 11;
Chart.defaults.color = '#5c7185';
Chart.defaults.borderColor = CHART_COLORS.line;

export function baseOptions({ yTitle = '', xTitle = '', legend = false } = {}) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    animation: { duration: 320 },
    plugins: {
      legend: {
        display: legend,
        position: 'bottom',
        labels: {
          boxWidth: 10,
          boxHeight: 10,
          usePointStyle: true,
          pointStyle: 'rectRounded',
          padding: 16,
          font: { size: 11 },
        },
      },
      tooltip: {
        backgroundColor: '#0b2239',
        titleFont: { size: 11, weight: '600' },
        bodyFont: { size: 11.5 },
        padding: 10,
        cornerRadius: 6,
        displayColors: false,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { color: CHART_COLORS.line },
        ticks: { font: { size: 10.5 }, maxRotation: 0 },
        title: xTitle
          ? { display: true, text: xTitle, color: CHART_COLORS.muted, font: { size: 10 } }
          : undefined,
      },
      y: {
        beginAtZero: true,
        grid: { color: CHART_COLORS.line, drawTicks: false },
        border: { display: false },
        ticks: { font: { size: 10.5 }, padding: 6 },
        title: yTitle
          ? { display: true, text: yTitle, color: CHART_COLORS.muted, font: { size: 10 } }
          : undefined,
      },
    },
  };
}

/** Hapus grafik lama pada canvas yang sama sebelum membuat yang baru. */
export function createChart(canvas, config) {
  if (!canvas) return null;
  const existing = Chart.getChart(canvas);
  if (existing) existing.destroy();
  return new Chart(canvas, config);
}

export function destroyChart(canvas) {
  const existing = Chart.getChart(canvas);
  if (existing) existing.destroy();
}

/** Gradasi vertikal sederhana untuk batang dan area. */
export function verticalGradient(canvas, from, to) {
  const ctx = canvas.getContext('2d');
  const { height } = canvas;
  const gradient = ctx.createLinearGradient(0, 0, 0, height || 240);
  gradient.addColorStop(0, from);
  gradient.addColorStop(1, to);
  return gradient;
}
