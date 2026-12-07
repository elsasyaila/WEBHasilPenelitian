/**
 * Pemuatan berkas GeoJSON statis dari folder publik.
 * Tidak ada request ke layanan eksternal pada fase ini.
 */

import { handleError } from '../utils/errorHandler.js';

export function isValidGeoJson(value) {
  return Boolean(value && value.type && (value.type === 'FeatureCollection' || value.type === 'Feature'));
}

export async function loadGeoJson(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} saat memuat ${url}`);
    }
    const json = await response.json();
    if (!isValidGeoJson(json)) {
      throw new Error('Berkas tidak berisi GeoJSON yang valid.');
    }
    return { status: 'ready', geojson: json, error: null };
  } catch (error) {
    const message = handleError(error, 'GeoJSON');
    return { status: 'error', geojson: null, error: message };
  }
}

/** Batas kotak dari seluruh fitur, dipakai untuk fitBounds peta. */
export function getGeoJsonBounds(geojson) {
  const coords = [];
  const visit = (node) => {
    if (typeof node[0] === 'number') {
      coords.push(node);
      return;
    }
    node.forEach(visit);
  };

  const features = geojson?.features ?? [geojson];
  features.forEach((feature) => {
    if (feature?.geometry?.coordinates) visit(feature.geometry.coordinates);
  });

  if (coords.length === 0) return null;

  return coords.reduce(
    (bounds, [lng, lat]) => [
      Math.min(bounds[0], lat),
      Math.min(bounds[1], lng),
      Math.max(bounds[2], lat),
      Math.max(bounds[3], lng),
    ],
    [Infinity, Infinity, -Infinity, -Infinity],
  );
}
