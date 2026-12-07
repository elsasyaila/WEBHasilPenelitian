/**
 * Konfigurasi aplikasi: identitas penelitian, struktur navigasi, dan
 * metadata setiap halaman. Sidebar dan topbar dirender dari data ini agar
 * setiap halaman tidak menduplikasi markup navigasi.
 */

export const appConfig = {
  name: 'Cisadane Research Dashboard',
  shortName: 'Cisadane',
  tagline: 'Pemantauan Floating Marine Debris',
  version: '0.1.0',
  phase: 'Fase 1 — Kerangka visualisasi',
  study: {
    title: 'PEMETAAN DAN ANALISIS SPASIAL-TEMPORAL FLOATING MARINE DEBRIS DI MUARA CISADANE MENGGUNAKAN CITRA SENTINEL-2',
    subtitle:
      'Platform visualisasi data penelitian berbasis citra Sentinel-2, observasi lapangan, dan curah hujan ERA5-Land.',
    site: 'Muara Cisadane, Kabupaten Tangerang, Banten',
    platform: 'Sentinel-2 MSI',
    method: 'Floating Debris Index (FDI)',
  },
  user: {
    // Identitas generik sampai lapisan autentikasi (Supabase) diaktifkan.
    name: 'Ruang Peneliti',
    role: 'Akses peneliti',
    initials: 'RP',
  },
  system: {
    label: 'Sumber data',
    value: 'Belum terhubung',
    state: 'wait', // live | wait
    secondaryLabel: 'Versi dataset',
    secondaryValue: 'Tidak ada',
  },
};

/**
 * Grup navigasi sidebar. `match` dicocokkan dengan atribut data-page
 * pada <body> setiap halaman.
 */
export const navGroups = [
  {
    label: 'Ringkasan',
    items: [{ key: 'overview', label: 'Overview', href: '/', icon: 'grid' }],
  },
  {
    label: 'Data & Observasi',
    items: [
      { key: 'fmd', label: 'Sebaran FMD', href: '/fmd/', icon: 'layers', code: 'FMD' },
      { key: 'indices', label: 'Indeks Spektral', href: '/indices/', icon: 'spectrum', code: 'IDX' },
      { key: 'temporal', label: 'Analisis Temporal', href: '/temporal/', icon: 'trend', code: 'TMP' },
      { key: 'rainfall', label: 'Curah Hujan', href: '/rainfall/', icon: 'rain', code: 'CH' },
    ],
  },
  {
    label: 'Catatan Lapangan',
    items: [
      {
        key: 'field-documentation',
        label: 'Dokumentasi Penelitian',
        href: '/field-documentation/',
        icon: 'camera',
      },
      { key: 'interview', label: 'Wawancara', href: '/interview/', icon: 'quote' },
    ],
  },
  {
    label: 'Penelitian',
    items: [
      { key: 'methodology', label: 'Metodologi', href: '/methodology/', icon: 'book' },
    ],
  },
];

/** Metadata halaman: dipakai topbar (crumb, judul) dan dokumen <title>. */
export const pageMeta = {
  overview: {
    title: 'Overview Penelitian',
    crumb: 'Ringkasan',
    docTitle: 'Overview — Cisadane Research Dashboard',
  },
  fmd: {
    title: 'Sebaran Floating Marine Debris',
    crumb: 'Data & Observasi',
    docTitle: 'Sebaran FMD — Cisadane Research Dashboard',
  },
  indices: {
    title: 'Indeks Spektral',
    crumb: 'Data & Observasi',
    docTitle: 'Indeks Spektral — Cisadane Research Dashboard',
  },
  temporal: {
    title: 'Analisis Temporal',
    crumb: 'Data & Observasi',
    docTitle: 'Analisis Temporal — Cisadane Research Dashboard',
  },
  rainfall: {
    title: 'Analisis Curah Hujan ERA5-Land',
    crumb: 'Data & Observasi',
    docTitle: 'Analisis Curah Hujan ERA5-Land — Cisadane Research Dashboard',
  },
  'field-documentation': {
    title: 'Dokumentasi Penelitian',
    crumb: 'Catatan Lapangan',
    docTitle: 'Dokumentasi Penelitian — Cisadane Research Dashboard',
  },
  interview: {
    title: 'Wawancara',
    crumb: 'Catatan Lapangan',
    docTitle: 'Wawancara — Cisadane Research Dashboard',
  },
  methodology: {
    title: 'Metodologi',
    crumb: 'Penelitian',
    docTitle: 'Metodologi — Cisadane Research Dashboard',
  },
};

export function getPageMeta(key) {
  return pageMeta[key] ?? pageMeta.overview;
}
