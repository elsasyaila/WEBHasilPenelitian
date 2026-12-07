/**
 * Halaman Wawancara: identitas, profil informan, temuan, filter, galeri, integrasi.
 */

import '../../main.js';
import '../../css/pages/interview.css';

import { emptyStateHtml, EMPTY_STATE_PRESETS } from '../../js/components/emptyState.js';
import { icon } from '../../js/components/icons.js';
import { statCardHtml } from '../../js/components/statCard.js';
import { renderGallery } from '../../js/components/imageGallery.js';
import { listPhotos } from '../../js/services/documentationStore.js';

const INFORMANTS = [
  { key: 'masyarakat', label: 'Masyarakat Pesisir', count: 3, swatch: 'var(--teal-600)' },
  { key: 'nelayan', label: 'Nelayan', count: 2, swatch: 'var(--blue-500)' },
  { key: 'uptd', label: 'Perwakilan UPTD', count: 2, swatch: '#c9a05a' },
];

const PROFILES = [
  {
    id: 'sulaeman',
    name: 'Pak Sulaeman',
    group: 'masyarakat',
    groupLabel: 'Masyarakat pesisir Tanjung Burung',
    avatar: 'PS',
    color: 'var(--teal-600)',
    focus:
      'Kondisi lingkungan, keberadaan sampah, kegiatan komunitas, pengelolaan bank sampah, penanaman mangrove, serta keterlibatan masyarakat dalam pelestarian lingkungan.',
    themes: ['keberadaan', 'pengelolaan', 'kesehatan'],
    docs: ['Foto wawancara masyarakat Tanjung Burung'],
    summary:
      'Menyoroti perubahan kawasan pesisir, keberadaan sampah, dan partisipasi masyarakat dalam pengelolaan lingkungan.',
  },
  {
    id: 'masyarakat-2',
    name: 'Pak Iyan',
    group: 'masyarakat',
    groupLabel: 'Masyarakat pesisir Tanjung Burung',
    avatar: 'PI',
    color: 'var(--teal-600)',
    focus: 'Kondisi lingkungan dan perubahan kawasan pesisir.',
    themes: ['keberadaan', 'pengelolaan'],
    docs: [],
    summary: 'Menyoroti kondisi lingkungan dan perubahan kawasan pesisir.',
  },
  {
    id: 'masyarakat-3',
    name: 'Bu Mimin',
    group: 'masyarakat',
    groupLabel: 'Masyarakat pesisir Tanjung Burung',
    avatar: 'BM',
    color: 'var(--teal-600)',
    focus: 'Kondisi lingkungan, pengelolaan sampah, dan partisipasi masyarakat.',
    themes: ['keberadaan', 'pengelolaan'],
    docs: [],
    summary: 'Menyoroti kondisi lingkungan dan pengelolaan sampah di kawasan pesisir.',
  },
  {
    id: 'guntur',
    name: 'Pak Guntur',
    group: 'nelayan',
    groupLabel: 'Nelayan Muara Cisadane',
    avatar: 'PG',
    color: 'var(--blue-500)',
    focus:
      'Keberadaan sampah terapung, gangguan terhadap aktivitas penangkapan ikan, kondisi jaring dan baling-baling perahu, perubahan hasil tangkapan, serta pendangkalan muara.',
    themes: ['keberadaan', 'dampak'],
    docs: ['Foto wawancara nelayan dan Pak Guntur'],
    summary: 'Menyoroti sampah terapung, gangguan aktivitas melaut, dan perubahan hasil tangkapan.',
  },
  {
    id: 'nelayan-2',
    name: 'Pak Amat',
    group: 'nelayan',
    groupLabel: 'Nelayan Muara Cisadane',
    avatar: 'PA',
    color: 'var(--blue-500)',
    focus: 'Keberadaan sampah terapung dan kondisi muara.',
    themes: ['keberadaan', 'dampak'],
    docs: [],
    summary: 'Menyoroti keberadaan sampah terapung dan kondisi muara.',
  },
  {
    id: 'sumarto',
    name: 'Sumarto, S.T.',
    group: 'uptd',
    groupLabel: 'Perwakilan UPTD Bendung Cisadane',
    avatar: 'ST',
    color: '#c9a05a',
    focus:
      'Pengelolaan Bendung Cisadane, pergerakan sampah dari wilayah hulu, pengaruh debit sungai dan hujan, kondisi sampah yang melewati bendung, keterbatasan fasilitas penanganan sampah.',
    themes: ['keberadaan', 'pengelolaan'],
    docs: ['Foto wawancara perwakilan UPTD Bendung Cisadane'],
    summary: 'Fokus pada pengelolaan bendung dan aliran sampah dari wilayah hulu.',
  },
  {
    id: 'dian',
    name: 'Dian Nurdiansyah',
    group: 'uptd',
    groupLabel: 'Perwakilan UPTD Bendung Cisadane',
    avatar: 'DN',
    color: '#c9a05a',
    focus:
      'Pengelolaan Bendung Cisadane, pergerakan sampah dari wilayah hulu, pengaruh debit sungai dan hujan, kondisi sampah yang melewati bendung, keterbatasan fasilitas penanganan sampah.',
    themes: ['keberadaan', 'pengelolaan'],
    docs: ['Foto wawancara perwakilan UPTD Bendung Cisadane'],
    summary: 'Fokus pada pengelolaan bendung dan aliran sampah dari wilayah hulu.',
  },
];

const THEME_LABELS = {
  keberadaan: 'Keberadaan dan Pergerakan Sampah Laut',
  dampak: 'Dampak Sosial dan Ekonomi',
  kesehatan: 'Persepsi Kesehatan dan Kondisi Lingkungan',
  pengelolaan: 'Pengelolaan Sampah dan Peran Pemangku Kepentingan',
};

const FINDINGS = [
  {
    id: 'keberadaan',
    title: 'Keberadaan dan Pergerakan Sampah Laut',
    groups: ['masyarakat', 'nelayan', 'uptd'],
    summary:
      'Persepsi informan mengenai keberadaan, pergerakan, dan dinamika sampah laut di kawasan muara.',
    findings: [
      'Sampah terapung masih ditemukan di sekitar Muara Cisadane.',
      'Sampah cenderung lebih banyak ketika hujan atau banjir.',
      'Sampah yang melewati Bendung Cisadane berasal dari wilayah hulu, termasuk Bogor.',
      'Pada kondisi normal atau kemarau panjang, sampah yang terlihat relatif lebih sedikit.',
      'Masyarakat mengamati sampah terlihat berkurang dalam dua tahun terakhir dan mengaitkannya dengan kapal Interceptor.',
    ],
    quote: 'Kutipan langsung belum tersedia — menunggu transkrip terverifikasi dan persetujuan penggunaan.',
    source: 'Masyarakat, Nelayan, UPTD (kode anonim)',
  },
  {
    id: 'dampak',
    title: 'Dampak Sosial dan Ekonomi',
    groups: ['masyarakat', 'nelayan'],
    summary: 'Pengalaman informan mengenai dampak sampah laut terhadap kehidupan dan aktivitas ekonomi masyarakat.',
    findings: [
      'Sampah dapat tersangkut pada jaring nelayan dan mengganggu baling-baling perahu.',
      'Gangguan tersebut dapat menghambat kegiatan penangkapan ikan.',
      'Ikan kakap putih (barramundi) menurut pengalaman nelayan dahulu relatif mudah ditangkap, kini semakin jarang.',
      'Udang, cumi-cumi, dan kepiting biru masih ditemukan di kawasan tersebut.',
      'Gangguan aktivitas melaut, risiko kerusakan jaring dan baling-baling, biaya perbaikan ditanggung sendiri oleh nelayan.',
    ],
    quote: 'Kutipan langsung belum tersedia — menunggu transkrip terverifikasi dan persetujuan penggunaan.',
    source: 'Masyarakat, Nelayan (kode anonim)',
  },
  {
    id: 'kesehatan',
    title: 'Persepsi Kesehatan dan Kondisi Lingkungan',
    groups: ['masyarakat', 'nelayan', 'uptd'],
    summary: 'Persepsi informan mengenai kondisi lingkungan dan kesehatan yang dirasakan di sekitar muara.',
    findings: [
      'Kondisi kebersihan lingkungan dan persepsi pencemaran perairan.',
      'Kekhawatiran mengenai kondisi kesehatan.',
      'Pengaruh kondisi lingkungan terhadap kenyamanan masyarakat pesisir.',
      'Perubahan kawasan pesisir dan alih fungsi lahan menjadi kekhawatiran masyarakat.',
    ],
    quote: 'Kutipan langsung belum tersedia — menunggu transkrip terverifikasi dan persetujuan penggunaan.',
    source: 'Masyarakat, Nelayan, UPTD (kode anonim)',
  },
  {
    id: 'pengelolaan',
    title: 'Pengelolaan Sampah dan Peran Pemangku Kepentingan',
    groups: ['masyarakat', 'nelayan', 'uptd'],
    summary: 'Upaya pengelolaan sampah dan peran pemangku kepentingan yang disebutkan informan.',
    findings: [
      'Kegiatan bersih-bersih, pembibitan dan penanaman mangrove sejak sekitar 2012.',
      'Pengelolaan bank sampah dan TPS 3R Tanjung Burung.',
      'Kolaborasi dengan DLHK Kabupaten Tangerang, The Ocean Cleanup, Bumi Pertiwi Asri.',
      'Fasilitas pengangkatan sampah di bendung masih terbatas; UPTD fokus pada pengaturan muka air.',
      'Pentingnya edukasi dan perubahan perilaku masyarakat.',
    ],
    quote: 'Kutipan langsung belum tersedia — menunggu transkrip terverifikasi dan persetujuan penggunaan.',
    source: 'Masyarakat, Nelayan, UPTD (kode anonim)',
  },
];

const GALLERY_GROUPS = [
  { key: 'masyarakat', label: 'Wawancara masyarakat Tanjung Burung' },
  { key: 'sulaeman', label: 'Wawancara Pak Sulaeman' },
  { key: 'nelayan', label: 'Wawancara nelayan dan Pak Guntur' },
  { key: 'uptd', label: 'Wawancara perwakilan UPTD Bendung Cisadane' },
  { key: 'sampah', label: 'Kondisi sampah terapung di Sungai Cisadane' },
  { key: 'mangrove', label: 'Kegiatan penanaman dan pembibitan mangrove' },
  { key: 'pengelolaan', label: 'Kegiatan bank sampah dan pengelolaan sampah' },
];

let photos = [];
let groupFilter = 'all';
let themeFilter = 'all';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
  });
}

function renderInformantStats() {
  const host = document.querySelector('[data-informant-stats]');
  if (!host) return;
  host.innerHTML = INFORMANTS.map((item) =>
    statCardHtml({
      label: item.label,
      value: String(item.count),
      unit: 'informan',
      meta: 'dari total 7 informan',
      accent: item.key === 'masyarakat',
    }),
  ).join('');
}

function renderComposition() {
  const host = document.querySelector('[data-composition]');
  if (!host) return;
  const total = INFORMANTS.reduce((sum, item) => sum + item.count, 0);
  host.innerHTML = `
    <div class="composition__donut" aria-hidden="true">
      <div class="composition__center">
        <div>
          <strong>${total}</strong><br />
          <span>informan</span>
        </div>
      </div>
    </div>
    <div class="composition__legend">
      ${INFORMANTS.map(
        (item) => `
        <div class="composition__row">
          <span class="composition__swatch" style="background:${item.swatch}"></span>
          <span>${escapeHtml(item.label)}</span>
          <span class="composition__count">${item.count} informan</span>
        </div>`,
      ).join('')}
    </div>`;
}

function renderProfiles() {
  const host = document.querySelector('[data-profiles]');
  if (!host) return;
  host.innerHTML = PROFILES.map(
    (profile) => `
      <button class="profile-card" type="button" data-profile-id="${profile.id}">
        <div class="profile-card__avatar" style="background:${profile.color}">${escapeHtml(profile.avatar)}</div>
        <div>
          <p class="profile-card__group">${escapeHtml(profile.groupLabel)}</p>
          <p class="profile-card__name">${escapeHtml(profile.name)}</p>
        </div>
        <p class="profile-card__focus">${escapeHtml(profile.focus)}</p>
        <div class="profile-card__themes">
          ${profile.themes
            .map((theme) => `<span class="profile-card__theme">${escapeHtml(THEME_LABELS[theme])}</span>`)
            .join('')}
        </div>
      </button>`,
  ).join('');

  host.querySelectorAll('[data-profile-id]').forEach((button) => {
    button.addEventListener('click', () => openProfile(button.dataset.profileId));
  });
}

function openProfile(id) {
  const profile = PROFILES.find((item) => item.id === id);
  if (!profile) return;
  const modal = document.querySelector('[data-profile-modal]');
  const body = document.querySelector('[data-profile-modal-body]');
  if (!modal || !body) return;
  body.innerHTML = `
    <p class="profile-modal__title">${escapeHtml(profile.name)}</p>
    <p class="profile-modal__group">${escapeHtml(profile.groupLabel)}</p>
    <div class="profile-modal__section">
      <p class="profile-modal__label">Tema yang dibahas</p>
      <div class="profile-card__themes">
        ${profile.themes.map((theme) => `<span class="profile-card__theme">${escapeHtml(THEME_LABELS[theme])}</span>`).join('')}
      </div>
    </div>
    <div class="profile-modal__section">
      <p class="profile-modal__label">Ringkasan hasil wawancara</p>
      <p class="profile-modal__text">${escapeHtml(profile.summary)}</p>
    </div>
    <div class="profile-modal__section">
      <p class="profile-modal__label">Fokus wawancara</p>
      <p class="profile-modal__text">${escapeHtml(profile.focus)}</p>
    </div>
    <div class="profile-modal__section">
      <p class="profile-modal__label">Dokumentasi pendukung</p>
      <div class="profile-modal__docs">
        ${
          profile.docs.length
            ? profile.docs.map((doc) => `<span class="profile-modal__doc">${icon('image')} ${escapeHtml(doc)}</span>`).join('')
            : '<span class="profile-modal__text">Belum ada dokumentasi terverifikasi.</span>'
        }
      </div>
    </div>`;
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeProfile() {
  const modal = document.querySelector('[data-profile-modal]');
  if (!modal) return;
  modal.hidden = true;
  document.body.style.overflow = '';
}

function renderFindings() {
  const host = document.querySelector('[data-interview-findings]');
  if (!host) return;
  const visible = FINDINGS.filter((category) => {
    if (themeFilter !== 'all' && category.id !== themeFilter) return false;
    if (groupFilter !== 'all' && !category.groups.includes(groupFilter)) return false;
    return true;
  });

  host.innerHTML = visible
    .map(
      (category) => `
      <article class="finding-card" data-groups="${category.groups.join(',')}" data-theme="${category.id}">
        <div class="finding-card__head">
          <h3 class="finding-card__title">${escapeHtml(category.title)}</h3>
          <span class="finding-card__code">${escapeHtml(category.id.toUpperCase())}</span>
        </div>
        <div class="finding-card__section">
          <p class="finding-card__label">Ringkasan hasil wawancara</p>
          <p class="finding-card__text">${escapeHtml(category.summary)}</p>
        </div>
        <div class="finding-card__section">
          <p class="finding-card__label">Poin-poin temuan</p>
          <ul class="finding-card__list">
            ${category.findings.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
        </div>
        <div class="finding-card__section">
          <p class="finding-card__label">Identitas narasumber</p>
          <p class="finding-card__source">${escapeHtml(category.source)}</p>
        </div>
      </article>`,
    )
    .join('');

  if (!visible.length) {
    host.innerHTML = emptyStateHtml({
      title: 'Tidak ada temuan untuk filter ini',
      text: 'Ubah filter kelompok atau tema untuk menampilkan temuan wawancara.',
      hint: 'Filter wawancara',
      iconName: 'filter',
    });
  }
}

/* ---------- Galeri ---------- */

function informantGroup(photo) {
  const caption = (photo.caption || '').toLowerCase();
  if (caption.includes('masyarakat')) return 'masyarakat';
  if (caption.includes('nelayan')) return 'nelayan';
  if (caption.includes('uptd')) return 'uptd';
  return 'lainnya';
}

function galleryGroup(photo) {
  const caption = (photo.caption || '').toLowerCase();
  if (caption.includes('masyarakat')) return 'masyarakat';
  if (caption.includes('nelayan')) return 'nelayan';
  if (caption.includes('uptd')) return 'uptd';
  if (caption.includes('pemilahan') || caption.includes('penanganan') || caption.includes('pengelolaan')) return 'pengelolaan';
  if (caption.includes('mangrove')) return 'mangrove';
  if (photo.category === 'sampah' || caption.includes('sampah') || caption.includes('survei')) return 'sampah';
  return 'sampah';
}

function groupLabel(key) {
  return GALLERY_GROUPS.find((group) => group.key === key)?.label || 'Dokumentasi lapangan';
}

function filteredPhotos() {
  if (groupFilter === 'all') return photos;
  return photos.filter((photo) => informantGroup(photo) === groupFilter);
}

function renderGallerySection() {
  const host = document.querySelector('[data-interview-gallery]');
  if (!host) return;
  const filtered = filteredPhotos();
  const grouped = new Map();
  GALLERY_GROUPS.forEach((group) => grouped.set(group.key, []));
  filtered.forEach((photo) => {
    const key = galleryGroup(photo);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(photo);
  });

  host.innerHTML = GALLERY_GROUPS.map((group) => {
    const items = grouped.get(group.key) || [];
    const galleryContainerId = `gallery-${group.key}`;
    return `
      <div class="interview-gallery-group">
        <div class="interview-gallery-group__head">
          <p class="interview-gallery-group__title">${escapeHtml(group.label)}</p>
          <span class="interview-gallery-group__count">${items.length} foto</span>
        </div>
        <div id="${galleryContainerId}"></div>
      </div>`;
  }).join('');

  GALLERY_GROUPS.forEach((group) => {
    const container = document.getElementById(`gallery-${group.key}`);
    if (!container) return;
    const items = (grouped.get(group.key) || []).map((photo) => ({
      src: photo.url,
      alt: photo.caption || photo.file_name,
      caption: photo.caption || photo.file_name,
    }));
    if (!items.length) {
      container.innerHTML = `<p class="narrative-card__note" style="margin:0;">Belum ada foto terverifikasi untuk kelompok ini.</p>`;
      return;
    }
    renderGallery(container, items);
  });

  if (!filtered.length && groupFilter !== 'all') {
    // keep group placeholders
  }
}

function applyFilters() {
  renderFindings();
  renderGallerySection();
  document.querySelectorAll('section[data-groups]').forEach((section) => {
    const groups = section.dataset.groups.split(',').map((value) => value.trim());
    section.hidden = !(groupFilter === 'all' || groups.includes(groupFilter));
  });
}

async function loadPhotos() {
  try {
    photos = await listPhotos();
  } catch (error) {
    photos = [];
  }
  renderGallerySection();
}

// Filter wiring
const groupSelect = document.querySelector('[data-filter-group]');
const themeSelect = document.querySelector('[data-filter-theme]');
if (groupSelect) {
  groupSelect.addEventListener('change', (event) => {
    groupFilter = event.target.value;
    applyFilters();
  });
}
if (themeSelect) {
  themeSelect.addEventListener('change', (event) => {
    themeFilter = event.target.value;
    renderFindings();
  });
}

// Modal wiring
document.querySelectorAll('[data-profile-close]').forEach((node) => {
  node.addEventListener('click', closeProfile);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeProfile();
});

renderInformantStats();
renderComposition();
renderProfiles();
renderFindings();
loadPhotos();
