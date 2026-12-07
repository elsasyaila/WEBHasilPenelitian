/**
 * Galeri dokumentasi dengan lightbox sederhana.
 * Tanpa item, galeri menampilkan empty state — tidak ada placeholder foto.
 */

import { emptyStateHtml, EMPTY_STATE_PRESETS } from './emptyState.js';
import { icon } from './icons.js';

let lightbox = null;

function ensureLightbox() {
  if (lightbox) return lightbox;
  lightbox = document.createElement('div');
  lightbox.className = 'lightbox';
  lightbox.innerHTML = `
    <figure class="lightbox__figure">
      <img alt="" />
      <figcaption class="lightbox__caption"></figcaption>
    </figure>`;
  lightbox.addEventListener('click', () => closeLightbox());
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeLightbox();
  });
  document.body.appendChild(lightbox);
  return lightbox;
}

function openLightbox(src, caption) {
  const host = ensureLightbox();
  host.querySelector('img').src = src;
  host.querySelector('figcaption').textContent = caption ?? '';
  host.classList.add('is-open');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  if (!lightbox) return;
  lightbox.classList.remove('is-open');
  document.body.style.overflow = '';
}

export function renderGallery(container, items = []) {
  if (!container) return;

  if (!items.length) {
    container.innerHTML = emptyStateHtml({
      ...EMPTY_STATE_PRESETS.gallery,
      hint: 'Folder: public/data/field-documentation',
    });
    return;
  }

  container.innerHTML = `
    <div class="gallery">
      ${items
        .map(
          (item, index) => `
        <button class="gallery__item" type="button" data-gallery-index="${index}"
                aria-label="Perbesar: ${item.caption ?? 'dokumentasi'}">
          <img src="${item.src}" alt="${item.alt ?? item.caption ?? ''}" loading="lazy" />
          ${item.caption ? `<span class="gallery__caption">${item.caption}</span>` : ''}
        </button>`,
        )
        .join('')}
    </div>`;

  container.querySelectorAll('[data-gallery-index]').forEach((button) => {
    button.addEventListener('click', () => {
      const item = items[Number(button.dataset.galleryIndex)];
      openLightbox(item.src, item.caption);
    });
  });
}

/** Placeholder visual untuk slot dokumentasi yang belum terisi. */
export function gallerySlotHtml(label = 'Slot dokumentasi') {
  return `
    <div class="gallery__item" aria-hidden="true">
      ${icon('imageOff')}
      <span class="gallery__caption">${label}</span>
    </div>`;
}
