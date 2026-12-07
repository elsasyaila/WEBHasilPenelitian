/**
 * Akses layer batas Area of Interest (AOI) hasil konversi Shapefile.
 *
 * Sumber geometri berasal dari public/data/baseline/BatasPenelitian/AOI_Muara_Cisadane.shp
 * yang telah dikonversi ke GeoJSON EPSG:4326. Berkas ini tidak boleh digeneralisasi
 * atau diganti dengan polygon buatan.
 */

import { loadGeoJson } from './geojsonLoader.js';

const AOI_URL = (import.meta.env.BASE_URL || '/') + 'data/baseline/geojson/AOI_Muara_Cisadane.geojson';

let cache = null;

export async function loadAoiGeoJson() {
  if (cache) return cache;
  const result = await loadGeoJson(AOI_URL);
  cache = result;
  return result;
}

export const AOI_STYLE = {
  color: '#F2A541',
  weight: 2,
  dashArray: '6 4',
  fillColor: '#F2A541',
  fillOpacity: 0.08,
};
