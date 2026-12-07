/**
 * Halaman Dokumentasi Penelitian.
 *
 * Foto diunggah ke Supabase Storage dan metadatanya dicatat di database,
 * sehingga galeri tetap sama setelah refresh atau dibuka dari perangkat lain.
 * Tidak ada pengelompokan periode: seluruh dokumentasi tampil dalam satu
 * galeri, terbaru lebih dulu.
 */

import '../../main.js';
import '../../css/pages/field-documentation.css';

import { emptyStateHtml } from '../../js/components/emptyState.js';
import { icon } from '../../js/components/icons.js';
import { notify } from '../../js/components/notification.js';
import { formatBytes } from '../../js/utils/formatters.js';
import {
  listPhotos,
  uploadPhoto,
  deletePhoto,
  describeStorageError,
} from '../../js/services/documentationStore.js';

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ACCEPT_ATTR = 'image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp,image/heic,image/heif';
const ACCEPTED_EXTENSION = /\.(jpe?g|png|webp|gif|avif|bmp|heic|heif)$/i;

const els = {
  dropzone: document.querySelector('[data-doc-dropzone]'),
  input: document.querySelector('[data-doc-input]'),
  queue: document.querySelector('[data-doc-queue]'),
  actions: document.querySelector('[data-doc-actions]'),
  submit: document.querySelector('[data-doc-submit]'),
  clear: document.querySelector('[data-doc-clear]'),
  status: document.querySelector('[data-doc-status]'),
  gallery: document.querySelector('[data-doc-gallery]'),
  count: document.querySelector('[data-doc-count]'),
  total: document.querySelector('[data-doc-total]'),
  viewer: document.querySelector('[data-doc-viewer]'),
  viewerClose: document.querySelector('[data-doc-viewer-close]'),
  viewerImage: document.querySelector('[data-doc-viewer-image]'),
  viewerCaption: document.querySelector('[data-doc-viewer-caption]'),
  viewerCaptionWrap: document.querySelector('[data-doc-viewer-caption-wrap]'),
  viewerDelete: document.querySelector('[data-doc-viewer-delete]'),
  typeButtons: document.querySelectorAll('[data-doc-type]'),
  typeHint: document.querySelector('[data-doc-type-hint]'),
  confirm: document.querySelector('[data-doc-confirm]'),
  confirmText: document.querySelector('[data-doc-confirm-text]'),
  confirmCancel: document.querySelector('[data-doc-confirm-cancel]'),
};

let photos = [];
let queue = [];
let viewing = null;
let uploading = false;
let storageReady = false;
let uploadType = 'sampah';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
  });
}

function setStatus(text, tone = 'neutral') {
  if (!els.status) return;
  els.status.textContent = text;
  els.status.dataset.tone = tone;
}

function renderCounts() {
  const label = `${photos.length} foto`;
  if (els.count) els.count.textContent = label;
  if (els.total) els.total.textContent = label;
}

function categoryOf(photo) {
  return photo.category === 'sampah' ? 'sampah' : 'acak';
}

function galleryCard(photo) {
  const label = photo.caption || photo.file_name;
  const body = photo.caption
    ? `<figcaption class="doc-card__body">
         <p class="doc-card__caption">${escapeHtml(photo.caption)}</p>
       </figcaption>`
    : '';

  return `
    <figure class="doc-card">
      <button class="doc-card__preview" type="button" data-view="${photo.id}"
              aria-label="Lihat foto ${escapeHtml(label)}">
        <img src="${escapeHtml(photo.url)}" alt="${escapeHtml(label)}" loading="lazy" />
        <span class="doc-card__zoom" aria-hidden="true">${icon('eye')}</span>
      </button>
      ${body}
      <button class="doc-icon-btn doc-card__delete" type="button" data-delete="${photo.id}"
              title="Hapus foto" aria-label="Hapus foto ${escapeHtml(label)}">
        ${icon('trash')}
      </button>
    </figure>`;
}

function galleryGroup(title, items) {
  const content = items.length
    ? `<div class="doc-gallery">${items.map(galleryCard).join('')}</div>`
    : '<p class="doc-group__empty">Belum ada foto.</p>';

  return `
    <div class="doc-group">
      <div class="doc-group__head">
        <p class="doc-group__title">${title}</p>
        <span class="doc-group__count">${items.length} foto</span>
      </div>
      ${content}
    </div>`;
}

function renderGallery() {
  renderCounts();
  if (!els.gallery) return;

  if (!photos.length) {
    els.gallery.innerHTML = emptyStateHtml({
      title: storageReady ? 'Belum ada foto dokumentasi' : 'Galeri belum dapat dimuat',
      text: storageReady
        ? 'Unggah foto sampah atau foto acak melalui panel di atas.'
        : 'Muat ulang halaman lalu coba lagi.',
      hint: 'Dokumentasi penelitian',
      iconName: storageReady ? 'image' : 'imageOff',
    });
    return;
  }

  const waste = photos.filter((photo) => categoryOf(photo) === 'sampah');
  const random = photos.filter((photo) => categoryOf(photo) === 'acak');

  els.gallery.innerHTML =
    galleryGroup('Foto sampah', waste) + galleryGroup('Foto acak', random);
}

function renderQueue() {
  if (!els.queue) return;

  els.queue.hidden = !queue.length;
  if (els.actions) els.actions.hidden = !queue.length;

  if (!queue.length) {
    els.queue.innerHTML = '';
    setStatus('');
    return;
  }

  els.queue.innerHTML = `
    <ul class="upload-queue">
      ${queue
        .map(
          (item) => `
        <li class="upload-item" data-queue-item="${item.id}">
          <img class="upload-item__thumb" src="${item.url}" alt="" />
          <div class="upload-item__body">
            <p class="upload-item__name">${escapeHtml(item.file.name)}</p>
            <p class="upload-item__meta">${formatBytes(item.file.size)}</p>
            ${
              item.category === 'acak'
                ? `<input class="input upload-item__caption" type="text" maxlength="200"
                         data-caption="${item.id}" value="${escapeHtml(item.caption)}"
                         placeholder="Keterangan foto (opsional)" aria-label="Keterangan untuk ${escapeHtml(item.file.name)}" />`
                : '<p class="upload-item__note">Tanpa keterangan</p>'
            }
          </div>
          <button class="doc-icon-btn" type="button" data-remove="${item.id}" aria-label="Keluarkan ${escapeHtml(
            item.file.name,
          )} dari antrean" ${uploading ? 'disabled' : ''}>
            ${icon('close')}
          </button>
        </li>`,
        )
        .join('')}
    </ul>`;

  els.submit.textContent = `Unggah ${queue.length} foto`;
}

function isAccepted(file) {
  if (file.size > MAX_FILE_BYTES) return false;
  if (ACCEPTED_EXTENSION.test(file.name)) return true;
  return file.type.startsWith('image/') && /(jpeg|png|webp|gif|avif|bmp|heic|heif)/.test(file.type);
}

function isHeic(file) {
  return /\.(heic|heif)$/i.test(file.name) || /heic|heif/i.test(file.type);
}

async function normalizeImageFile(file) {
  if (!isHeic(file)) return file;
  try {
    const heic2any = (await import('heic2any')).default;
    const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    const blob = Array.isArray(converted) ? converted[0] : converted;
    const baseName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg', lastModified: file.lastModified });
  } catch (error) {
    console.warn('Konversi HEIC gagal', error);
    return file;
  }
}

async function addFiles(fileList) {
  if (!storageReady || uploading) return;

  const rejected = [];
  const added = [];

  for (const originalFile of Array.from(fileList ?? [])) {
    if (originalFile.size > MAX_FILE_BYTES) {
      rejected.push(`${originalFile.name} melebihi 15 MB`);
      continue;
    }
    if (!isAccepted(originalFile)) {
      rejected.push(`${originalFile.name} bukan format gambar yang didukung`);
      continue;
    }

    const file = await normalizeImageFile(originalFile);
    const duplicate = queue.some(
      (item) =>
        item.file.name === file.name &&
        item.file.size === file.size &&
        item.file.lastModified === file.lastModified,
    );
    if (duplicate) continue;

    added.push({
      id: crypto.randomUUID(),
      file,
      url: URL.createObjectURL(file),
      caption: '',
      category: uploadType,
    });
  }

  queue = queue.concat(added);
  renderQueue();

  if (rejected.length) {
    notify({
      variant: 'warn',
      title: 'Sebagian berkas dilewati',
      text: rejected.slice(0, 3).join(' · '),
    });
  }
  if (added.length) {
    setStatus(`${added.length} foto siap diunggah. Keterangan bersifat opsional.`);
  }
}

function clearQueue() {
  if (uploading) return;
  queue.forEach((item) => URL.revokeObjectURL(item.url));
  queue = [];
  if (els.input) els.input.value = '';
  renderQueue();
}

function setBusy(busy) {
  uploading = busy;
  [els.dropzone, els.submit, els.clear].forEach((element) => {
    if (!element) return;
    element.classList.toggle('is-disabled', busy);
  });
  if (els.dropzone) els.dropzone.setAttribute('aria-disabled', String(busy));
  if (els.submit) els.submit.disabled = busy;
  els.queue?.querySelectorAll('[data-remove]').forEach((button) => {
    button.disabled = busy;
  });
}

async function submitQueue() {
  if (uploading || !queue.length) return;

  const pending = [...queue];
  const total = pending.length;
  const failures = [];

  setBusy(true);

  for (let index = 0; index < total; index += 1) {
    const item = pending[index];
    setStatus(`Mengunggah ${index + 1} dari ${total} · ${item.file.name}`);

    try {
      const saved = await uploadPhoto(
        item.file,
        item.category === 'sampah' ? '' : item.caption,
        item.category,
      );
      photos.unshift(saved);
      URL.revokeObjectURL(item.url);
      queue = queue.filter((entry) => entry.id !== item.id);
      renderQueue();
      renderGallery();
    } catch (error) {
      failures.push({ name: item.file.name, message: describeStorageError(error) });
    }
  }

  setBusy(false);

  if (failures.length) {
    const first = failures[0];
    setStatus(`${failures.length} dari ${total} foto gagal diunggah.`, 'error');
    notify({
      variant: 'warn',
      title: 'Unggahan belum lengkap',
      text: `${escapeHtml(first.name)}: ${first.message}`,
    });
    return;
  }

  setStatus(`${total} foto tersimpan.`, 'ok');
  notify({
    variant: 'ok',
    title: 'Foto tersimpan',
    text: `${total} foto ditambahkan ke galeri dokumentasi.`,
  });
}

function openViewer(photo) {
  if (!els.viewer || !photo) return;
  viewing = photo;
  els.viewerImage.src = photo.url;
  els.viewerImage.alt = photo.caption || photo.file_name;
  els.viewerCaption.textContent = photo.caption || '';
  if (els.viewerCaptionWrap) els.viewerCaptionWrap.hidden = !photo.caption;
  els.viewer.showModal();
}

function askDelete(photo) {
  return new Promise((resolve) => {
    if (!els.confirm) {
      resolve(false);
      return;
    }
    els.confirmText.textContent = photo.caption
      ? `"${photo.caption}" akan dihapus dari galeri.`
      : 'Foto ini akan dihapus dari galeri.';

    const onClose = () => {
      els.confirm.removeEventListener('close', onClose);
      resolve(els.confirm.returnValue === 'confirm');
    };
    els.confirm.addEventListener('close', onClose);
    els.confirm.returnValue = 'cancel';
    els.confirm.showModal();
  });
}

async function removePhoto(photo) {
  const confirmed = await askDelete(photo);
  if (!confirmed) return;

  try {
    await deletePhoto(photo);
    photos = photos.filter((entry) => entry.id !== photo.id);
    if (els.viewer?.open) els.viewer.close();
    renderGallery();
    setStatus('Foto dihapus.', 'ok');
    notify({ variant: 'ok', title: 'Foto dihapus', text: 'Foto telah dihapus dari galeri.' });
  } catch (error) {
    notify({
      variant: 'warn',
      title: 'Gagal menghapus foto',
      text: describeStorageError(error),
    });
  }
}

function setStorageReady(ready) {
  storageReady = ready;
  els.dropzone?.classList.toggle('is-disabled', !ready);
  els.dropzone?.setAttribute('aria-disabled', String(!ready));
  els.input?.toggleAttribute('disabled', !ready);
}

async function loadPhotos() {
  setStorageReady(false);
  renderGallery();

  try {
    photos = await listPhotos();
    setStorageReady(true);
    renderGallery();
  } catch (error) {
    renderGallery();
    notify({
      variant: 'warn',
      title: 'Galeri tidak dapat dimuat',
      text: describeStorageError(error),
    });
  }
}

/* Interaksi unggah --------------------------------------------------------- */

els.input?.setAttribute('accept', ACCEPT_ATTR);
els.input?.setAttribute('multiple', 'multiple');

els.dropzone?.addEventListener('click', () => {
  if (!storageReady || uploading) return;
  els.input?.click();
});

els.dropzone?.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    els.dropzone.click();
  }
});

['dragenter', 'dragover'].forEach((type) =>
  els.dropzone?.addEventListener(type, (event) => {
    event.preventDefault();
    if (!uploading && storageReady) els.dropzone.classList.add('is-dragover');
  }),
);

['dragleave', 'drop'].forEach((type) =>
  els.dropzone?.addEventListener(type, (event) => {
    event.preventDefault();
    els.dropzone.classList.remove('is-dragover');
  }),
);

els.dropzone?.addEventListener('drop', (event) => {
  addFiles(event.dataTransfer?.files);
});

els.input?.addEventListener('change', () => {
  addFiles(els.input.files);
  els.input.value = '';
});

els.clear?.addEventListener('click', clearQueue);
els.submit?.addEventListener('click', submitQueue);

els.typeButtons?.forEach((button) => {
  button.addEventListener('click', () => {
    uploadType = button.dataset.docType === 'acak' ? 'acak' : 'sampah';
    els.typeButtons.forEach((entry) => {
      const active = entry === button;
      entry.classList.toggle('is-active', active);
      entry.setAttribute('aria-pressed', String(active));
    });
    if (els.typeHint) {
      els.typeHint.textContent = uploadType === 'sampah' ? 'Tanpa keterangan.' : 'Keterangan opsional.';
    }
  });
});

els.queue?.addEventListener('input', (event) => {
  const field = event.target.closest('[data-caption]');
  if (!field) return;
  const item = queue.find((entry) => entry.id === field.dataset.caption);
  if (item) item.caption = field.value;
});

els.queue?.addEventListener('click', (event) => {
  const remove = event.target.closest('[data-remove]');
  if (!remove || uploading) return;
  const item = queue.find((entry) => entry.id === remove.dataset.remove);
  if (!item) return;
  URL.revokeObjectURL(item.url);
  queue = queue.filter((entry) => entry.id !== item.id);
  renderQueue();
});

/* Galeri dan penampil foto ------------------------------------------------ */

els.gallery?.addEventListener('click', (event) => {
  const viewButton = event.target.closest('[data-view]');
  const deleteButton = event.target.closest('[data-delete]');

  if (deleteButton) {
    const photo = photos.find((entry) => entry.id === deleteButton.dataset.delete);
    if (photo) removePhoto(photo);
    return;
  }

  if (viewButton) {
    const photo = photos.find((entry) => entry.id === viewButton.dataset.view);
    if (photo) openViewer(photo);
  }
});

els.viewerClose?.addEventListener('click', () => {
  els.viewer?.close();
});

els.viewerDelete?.addEventListener('click', () => {
  if (viewing) removePhoto(viewing);
});

els.confirmCancel?.addEventListener('click', () => {
  if (!els.confirm?.open) return;
  els.confirm.returnValue = 'cancel';
  els.confirm.close();
});

els.viewer?.addEventListener('click', (event) => {
  if (event.target === els.viewer) els.viewer.close();
});

els.viewer?.addEventListener('close', () => {
  viewing = null;
  els.viewerImage.removeAttribute('src');
});

loadPhotos();
