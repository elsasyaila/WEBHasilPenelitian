/**
 * Katalog kategori dataset penelitian.
 *
 * ATURAN: katalog ini hanya mendeskripsikan *jenis* data yang nantinya
 * boleh diunggah. Tidak ada nilai, koordinat, jumlah, atau hasil analisis
 * yang didefinisikan di sini. `requiredColumns` sengaja dibiarkan kosong
 * sampai struktur kolom dikonfirmasi oleh tim peneliti.
 */

import { BASELINE_CATEGORIES, getBaselineEntries } from '../data/baselineData.js';

export const datasetCategories = [
  {
    id: 'fmd_classification',
    label: 'Klasifikasi FMD',
    group: 'FMD',
    format: 'GeoJSON',
    extensions: ['.geojson', '.json'],
    description: 'Poligon hasil klasifikasi sebaran floating marine debris per periode.',
    requiredColumns: [],
  },
  {
    id: 'fmd_area',
    label: 'Luas FMD per Periode',
    group: 'FMD',
    format: 'CSV',
    extensions: ['.csv'],
    description: 'Luas sebaran FMD (m² atau ha) untuk setiap periode observasi.',
    requiredColumns: [],
  },
  {
    id: 'fmd_pixels',
    label: 'Jumlah Piksel FMD',
    group: 'FMD',
    format: 'CSV',
    extensions: ['.csv'],
    description: 'Jumlah piksel terklasifikasi sebagai sebaran FMD per periode.',
    requiredColumns: [],
  },
  {
    id: 'fmd_frequency',
    label: 'Frekuensi Kemunculan FMD',
    group: 'FMD',
    format: 'GeoJSON',
    extensions: ['.geojson', '.json'],
    description: 'Peta frekuensi kemunculan sebaran FMD lintas periode.',
    requiredColumns: [],
  },
  {
    id: 'fdi',
    label: 'Floating Debris Index (FDI)',
    group: 'Indeks Spektral',
    format: 'GeoTIFF',
    extensions: ['.tif', '.tiff'],
    description: 'Raster indeks FDI hasil pengolahan citra Sentinel-2.',
    requiredColumns: [],
  },
  {
    id: 'ndvi',
    label: 'NDVI',
    group: 'Indeks Spektral',
    format: 'GeoTIFF',
    extensions: ['.tif', '.tiff'],
    description: 'Raster NDVI sebagai indeks pembanding kondisi vegetasi.',
    requiredColumns: [],
  },
  {
    id: 'ndwi',
    label: 'NDWI',
    group: 'Indeks Spektral',
    format: 'GeoTIFF',
    extensions: ['.tif', '.tiff'],
    description: 'Raster NDWI sebagai indeks pembanding badan air.',
    requiredColumns: [],
  },
  {
    id: 'rainfall_7day',
    label: 'Curah Hujan 7 Hari',
    group: 'Curah Hujan',
    format: 'CSV',
    extensions: ['.csv'],
    description: 'Akumulasi curah hujan ERA5-Land tujuh hari sebelum tanggal akuisisi.',
    requiredColumns: [],
  },
  {
    id: 'rainfall_30day',
    label: 'Curah Hujan 30 Hari',
    group: 'Curah Hujan',
    format: 'CSV',
    extensions: ['.csv'],
    description: 'Akumulasi curah hujan ERA5-Land tiga puluh hari sebelum tanggal akuisisi.',
    requiredColumns: [],
  },
  {
    id: 'rgb',
    label: 'Komposit RGB',
    group: 'Citra',
    format: 'GeoTIFF / PNG',
    extensions: ['.tif', '.tiff', '.png'],
    description: 'Komposit warna sebenarnya untuk verifikasi visual tiap periode.',
    requiredColumns: [],
  },
  {
    id: 'aoi',
    label: 'Area of Interest (AOI)',
    group: 'Citra',
    format: 'GeoJSON',
    extensions: ['.geojson', '.json'],
    description: 'Batas area kajian di sekitar muara Cisadane.',
    requiredColumns: [],
  },
  {
    id: 'field_photo',
    label: 'Foto Lapangan',
    group: 'Catatan Lapangan',
    format: 'JPEG / PNG',
    extensions: ['.jpg', '.jpeg', '.png', '.webp'],
    description: 'Foto dokumentasi kondisi muara dan material yang teramati.',
    requiredColumns: [],
  },
  {
    id: 'uav_documentation',
    label: 'Dokumentasi UAV',
    group: 'Catatan Lapangan',
    format: 'JPEG / PNG',
    extensions: ['.jpg', '.jpeg', '.png', '.webp'],
    description: 'Foto udara sebagai dokumentasi pendukung, bukan dasar klasifikasi.',
    requiredColumns: [],
  },
  {
    id: 'interview_documentation',
    label: 'Dokumentasi Wawancara',
    group: 'Catatan Lapangan',
    format: 'PDF / DOCX',
    extensions: ['.pdf', '.docx', '.doc'],
    description: 'Transkrip atau catatan wawancara dengan narasumber terkait.',
    requiredColumns: [],
  },
  {
    id: 'other',
    label: 'Dataset Lain',
    group: 'Lainnya',
    format: 'Beragam',
    extensions: ['.csv', '.geojson', '.json', '.tif', '.tiff', '.pdf', '.zip'],
    description: 'Berkas pendukung lain yang belum masuk kategori di atas.',
    requiredColumns: [],
  },
];

/**
 * Registry dataset yang terdaftar di aplikasi.
 *
 * Saat ini hanya berisi data baseline yang benar-benar ada di
 * `public/data/baseline/geojson` (dibaca dari ringkasan turunan). Kategori
 * tanpa berkas tetap tidak terdaftar sehingga halamannya menampilkan empty
 * state.
 */
function buildBaselineRegistry() {
  const registry = [];

  for (const category of BASELINE_CATEGORIES) {
    for (const entry of getBaselineEntries(category)) {
      registry.push({
        id: `${category}-${entry.period}`,
        category,
        period: entry.period,
        periods: [entry.period],
        version: 'baseline',
        source: 'baseline',
        geojsonUrl: entry.file,
        features: entry.features,
        areaM2: entry.area_m2,
      });
    }
  }

  const fmdEntries = getBaselineEntries('fmd_classification');
  if (fmdEntries.length) {
    registry.push({
      id: 'fmd-area-baseline',
      category: 'fmd_area',
      periods: fmdEntries.map((entry) => entry.period),
      version: 'baseline',
      source: 'baseline',
      rows: fmdEntries.map((entry) => ({ period: entry.period, area_m2: entry.area_m2 })),
    });
  }

  return registry;
}

export const datasetRegistry = buildBaselineRegistry();

export function getCategory(id) {
  return datasetCategories.find((category) => category.id === id) ?? null;
}

export function getCategoriesByGroup() {
  return datasetCategories.reduce((groups, category) => {
    const group = groups.find((entry) => entry.group === category.group);
    if (group) {
      group.categories.push(category);
    } else {
      groups.push({ group: category.group, categories: [category] });
    }
    return groups;
  }, []);
}

/** Ambil dataset terdaftar untuk kategori tertentu. */
export function getDatasetsByCategory(categoryId) {
  return datasetRegistry.filter((dataset) => dataset.category === categoryId);
}
