/**
 * Akses citra RGB georeferensi hasil konversi GeoTIFF
 * (`scripts/build-raster-overlays.py`). Hanya periode yang benar-benar punya
 * berkas RGB yang tersedia; periode lain mengembalikan `null`.
 */

import manifest from './rasterManifest.json';

export const RASTER_LAYERS = manifest.layers;

export function getRasterLayer(periodCode) {
  return RASTER_LAYERS.find((layer) => layer.period === periodCode) ?? null;
}

export function getRasterPeriods() {
  return RASTER_LAYERS.map((layer) => layer.period);
}
