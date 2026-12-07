/**
 * Notifikasi ringan (toast). Dipakai untuk umpan balik validasi berkas dan
 * peringatan non-kritis.
 */

import { icon } from './icons.js';

let stack = null;

function ensureStack() {
  if (stack && document.body.contains(stack)) return stack;
  stack = document.createElement('div');
  stack.className = 'toast-stack';
  stack.setAttribute('role', 'status');
  stack.setAttribute('aria-live', 'polite');
  document.body.appendChild(stack);
  return stack;
}

export function notify({ title = 'Informasi', text = '', variant = 'ok', duration = 4200 } = {}) {
  const host = ensureStack();
  const toast = document.createElement('div');
  toast.className = `toast toast--${variant}`;

  toast.innerHTML = `
    <span class="toast__mark" aria-hidden="true">${icon(variant === 'warn' ? 'alert' : 'check')}</span>
    <span>
      <span class="toast__title">${title}</span>
      <span>${text}</span>
    </span>
  `;

  host.appendChild(toast);

  const remove = () => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(4px)';
    toast.style.transition = 'opacity 160ms ease, transform 160ms ease';
    window.setTimeout(() => toast.remove(), 180);
  };

  const timer = window.setTimeout(remove, duration);
  toast.addEventListener('click', () => {
    window.clearTimeout(timer);
    remove();
  });

  return toast;
}
