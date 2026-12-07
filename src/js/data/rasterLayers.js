/**
 * Akses citra RGB georeferensi hasil konversi GeoTIFF
 * (`scripts/build-raster-overlays.py`). Hanya periode yang benar-benar punya
 * berkas RGB yang tersedia; periode lain mengembalikan `null`.
 */

import manifest from './rasterManifest.json';

export const RASTER_LAYERS = manifest.layers;

const BASE = import.meta.env.BASE_URL || '/';
export function getRasterLayer(periodCode) {
  const layer = RASTER_LAYERS.find((l) => l.period === periodCode) ?? null;
  if (!layer) return null;
  return { ...layer, src: BASE + String(layer.src).replace(/^\/+/, '') };
}

export function getRasterPeriods() {
  return RASTER_LAYERS.map((layer) => layer.period);
}
