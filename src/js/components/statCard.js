/**
 * Kartu statistik. Nilai kosong dirender sebagai "—" dengan label status,
 * sehingga tidak ada angka rekaan di ringkasan penelitian.
 */

import { EMPTY_VALUE } from '../utils/formatters.js';

export function statCardHtml({ label, value = EMPTY_VALUE, unit = '', meta = '', accent = false }) {
  const hasValue = value !== null && value !== undefined && value !== '';
  const displayValue = hasValue ? value : EMPTY_VALUE;

  return `
    <article class="stat${accent ? ' stat--accent' : ''}">
      <p class="stat__label">${label}</p>
      <p class="stat__value${hasValue ? '' : ' stat__value--muted'}">
        ${displayValue}
        ${unit ? `<span class="stat__unit">${unit}</span>` : ''}
      </p>
      ${meta ? `<p class="stat__meta">${meta}</p>` : ''}
    </article>`;
}

export function renderStatCards(container, cards = []) {
  if (!container) return;
  container.innerHTML = cards.map(statCardHtml).join('');
}
