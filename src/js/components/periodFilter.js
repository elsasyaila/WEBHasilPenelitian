/**
 * Filter periode. Satu komponen dipakai di halaman FMD, indeks, temporal,
 * dan curah hujan agar pemilihan periode konsisten di seluruh dashboard.
 */

import { periods, getPeriodLabel } from '../config/periods.js';

/**
 * @param {HTMLElement} container
 * @param {{ active?: string, onChange?: (code: string) => void }} [options]
 */
export function createPeriodFilter(container, { active = periods[0].code, onChange } = {}) {
  if (!container) return null;

  let current = active;

  function render() {
    container.innerHTML = periods
      .map(
        (period) => `
        <button class="chip${period.code === current ? ' is-active' : ''}"
                type="button" data-period="${period.code}"
                aria-pressed="${period.code === current}">
          <span>${period.label}</span>
          <span class="chip__code">${period.code}</span>
        </button>`,
      )
      .join('');
  }

  container.addEventListener('click', (event) => {
    const button = event.target.closest('[data-period]');
    if (!button) return;
    const code = button.dataset.period;
    if (code === current) return;
    current = code;
    render();
    onChange?.(code, getPeriodLabel(code));
  });

  render();

  return {
    get value() {
      return current;
    },
    set(code) {
      current = code;
      render();
    },
  };
}
