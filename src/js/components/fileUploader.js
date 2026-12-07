/**
 * Pengendali formulir unggah berkas.
 *
 * Fase ini hanya melakukan validasi lokal dan pencatatan metadata di memori
 * peramban. Berkas TIDAK dikirim ke mana pun; integrasi penyimpanan
 * (Supabase Storage) dikerjakan pada fase berikutnya.
 */

import { datasetCategories, getCategoriesByGroup, getCategory } from '../config/dataCatalog.js';
import { periods } from '../config/periods.js';
import { getExtension, validateFile, isTabularFile, readTextPreview } from '../utils/fileUtils.js';
import { formatBytes } from '../utils/formatters.js';
import { icon } from './icons.js';
import { notify } from './notification.js';

function fillCategoryOptions(select) {
  select.innerHTML = ['<option value="">Pilih kategori…</option>']
    .concat(
      getCategoriesByGroup().map(
        ({ group, categories }) => `
        <optgroup label="${group}">
          ${categories.map((category) => `<option value="${category.id}">${category.label}</option>`).join('')}
        </optgroup>`,
      ),
    )
    .join('');
}

function fillPeriodOptions(select) {
  select.innerHTML = ['<option value="">Tidak spesifik</option>']
    .concat(periods.map((period) => `<option value="${period.code}">${period.label}</option>`))
    .join('');
}

export function createFileUploader({ root, onSubmit } = {}) {
  if (!root) return null;

  const dropzone = root.querySelector('[data-dropzone]');
  const input = root.querySelector('[data-file-input]');
  const preview = root.querySelector('[data-file-preview]');
  const categorySelect = root.querySelector('[data-category]');
  const periodSelect = root.querySelector('[data-period]');
  const submit = root.querySelector('[data-submit]');
  const notes = root.querySelector('[data-notes]');
  const message = root.querySelector('[data-upload-message]');

  if (!dropzone || !input) return null;

  fillCategoryOptions(categorySelect);
  fillPeriodOptions(periodSelect);

  let selectedFile = null;

  function setMessage(text, tone = 'neutral') {
    if (!message) return;
    message.textContent = text;
    message.dataset.tone = tone;
  }

  function renderPreview(file) {
    if (!preview) return;
    if (!file) {
      preview.innerHTML = '';
      preview.hidden = true;
      return;
    }
    preview.hidden = false;
    preview.innerHTML = `
      <div class="preview-file">
        <span class="preview-file__icon">${icon('file')}</span>
        <span>
          <span class="preview-file__name">${file.name}</span><br />
          <span class="preview-file__meta">${getExtension(file.name) || 'tanpa ekstensi'} · ${formatBytes(file.size)}</span>
        </span>
      </div>`;
  }

  async function handleFile(file) {
    selectedFile = null;
    renderPreview(null);
    submit?.setAttribute('disabled', 'disabled');
    if (!file) return;

    const category = getCategory(categorySelect?.value);
    const result = validateFile(file, category);

    if (!result.valid) {
      setMessage(result.message, 'error');
      notify({ variant: 'warn', title: 'Berkas ditolak', text: result.message });
      return;
    }

    selectedFile = file;
    renderPreview(file);
    submit?.removeAttribute('disabled');

    if (category) {
      setMessage(`Siap dicatat sebagai "${category.label}".`, 'ok');
    } else {
      setMessage('Pilih kategori dataset agar format berkas dapat divalidasi.', 'pending');
    }

    if (isTabularFile(file.name) && preview) {
      try {
        const text = await readTextPreview(file);
        const header = text.split(/\r?\n/)[0];
        const columns = header.split(',').filter(Boolean).length;
        preview.insertAdjacentHTML(
          'beforeend',
          `<p class="preview-file__meta" style="margin-top:8px">Pratinjau header: ${columns} kolom terdeteksi · ${text.split(/\r?\n/).length} baris terbaca</p>`,
        );
      } catch {
        /* pratinjau opsional, kegagalan tidak menghalangi */
      }
    }
  }

  dropzone.addEventListener('click', () => input.click());
  dropzone.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      input.click();
    }
  });

  ['dragenter', 'dragover'].forEach((type) =>
    dropzone.addEventListener(type, (event) => {
      event.preventDefault();
      dropzone.classList.add('is-dragover');
    }),
  );

  ['dragleave', 'drop'].forEach((type) =>
    dropzone.addEventListener(type, (event) => {
      event.preventDefault();
      dropzone.classList.remove('is-dragover');
    }),
  );

  dropzone.addEventListener('drop', (event) => {
    const file = event.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  });

  input.addEventListener('change', () => handleFile(input.files?.[0]));

  categorySelect?.addEventListener('change', () => {
    if (selectedFile) handleFile(selectedFile);
  });

  root.querySelector('form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const category = getCategory(categorySelect?.value);

    if (!selectedFile) {
      setMessage('Pilih berkas terlebih dahulu.', 'error');
      notify({ variant: 'warn', title: 'Berkas belum dipilih', text: 'Pilih berkas yang akan divalidasi.' });
      return;
    }

    if (!category) {
      setMessage('Kategori dataset wajib dipilih.', 'error');
      notify({ variant: 'warn', title: 'Kategori kosong', text: 'Tentukan kategori dataset sebelum mencatat berkas.' });
      return;
    }

    const entry = {
      name: selectedFile.name,
      size: selectedFile.size,
      type: selectedFile.type,
      category: category.id,
      categoryLabel: category.label,
      period: periodSelect?.value || null,
      notes: notes?.value?.trim() ?? '',
      recordedAt: new Date().toISOString(),
    };

    onSubmit?.(entry);
    notify({
      variant: 'ok',
      title: 'Berkas tervalidasi',
      text: 'Tercatat di antrean sesi. Penyimpanan permanen belum aktif pada fase ini.',
    });

    selectedFile = null;
    input.value = '';
    renderPreview(null);
    if (notes) notes.value = '';
    submit?.setAttribute('disabled', 'disabled');
    setMessage('Berkas dicatat di antrean sesi. Integrasi penyimpanan menyusul.', 'ok');
  });

  return {
    get file() {
      return selectedFile;
    },
    categories: datasetCategories,
  };
}
