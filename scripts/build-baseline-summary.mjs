/**
 * Membangun ringkasan turunan dari GeoJSON baseline.
 *
 * Ringkasan dihitung dari geometri dan properti berkas, bukan angka manual:
 * - features   : jumlah fitur
 * - area_m2    : jumlah luas poligon (rumus bola, CRS84)
 * - value      : min / rata-rata / max properti nilai (fdi, ndvi, ndwi)
 * - quantiles  : warna & nilai pada posisi 2/25/50/75/98 persen (legenda)
 *
 * Jalankan: node scripts/build-baseline-summary.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

const GEOJSON_DIR = 'public/data/baseline/geojson';
const OUTPUT = 'src/js/data/baselineSummary.json';
const PIXEL_CSV = 'public/data/baseline/csv/01_LUAS_FMD_ENAM_PERIODE.csv';
const NOMINAL_CSV = 'public/data/baseline/csv/01_LUAS_FMD_ENAM_PERIODE.csv';

const CODE_TO_LABEL = {
  J17: 'Juli 2017',
  O17: 'Oktober 2017',
  J21: 'Juli 2021',
  O21: 'Oktober 2021',
  J26: 'Juli 2026',
  O26: 'Oktober 2026',
};

function loadPixelCounts() {
  const raw = fs.readFileSync(PIXEL_CSV, 'utf8').replace(/^\uFEFF/, '');
  const lines = raw.trim().split(/\r?\n/);
  const header = lines[0].split(',');
  const periodIndex = header.indexOf('periode_pengamatan');
  const pixelIndex = header.indexOf('jumlah_piksel_kandidat_FMD');
  const nominalIndex = header.indexOf('luas_nominal_kandidat_FMD_ha');
  const counts = new Map();
  const nominals = new Map();
  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const columns = line.split(',');
    counts.set(columns[periodIndex], Number(columns[pixelIndex]));
    if (nominalIndex >= 0) {
      nominals.set(columns[periodIndex], Number(columns[nominalIndex]));
    }
  }
  return { counts, nominals };
}

const pixelData = fs.existsSync(PIXEL_CSV) ? loadPixelCounts() : { counts: new Map(), nominals: new Map() };
const pixelCounts = pixelData.counts;
const nominalAreas = pixelData.nominals;
const EARTH_RADIUS = 6378137;
const DEG = Math.PI / 180;

const CATEGORY_BY_PREFIX = {
  FMD: 'fmd_classification',
  FDI: 'fdi',
  NDVI: 'ndvi',
  NDWI: 'ndwi',
  RGB: 'rgb',
};

const VALUE_KEY = { FDI: 'fdi', NDVI: 'ndvi', NDWI: 'ndwi' };

/** Luas ring via shoelace pada proyeksi ekuirektangular lokal (meter). */
function ringArea(ring) {
  if (!Array.isArray(ring) || ring.length < 3) return 0;
  const lat0 = ring.reduce((sum, point) => sum + point[1], 0) / ring.length;
  const metersPerLon = EARTH_RADIUS * DEG * Math.cos(lat0 * DEG);
  let sum = 0;
  for (let index = 0; index < ring.length - 1; index += 1) {
    const x1 = ring[index][0] * metersPerLon;
    const y1 = ring[index][1] * EARTH_RADIUS * DEG;
    const x2 = ring[index + 1][0] * metersPerLon;
    const y2 = ring[index + 1][1] * EARTH_RADIUS * DEG;
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

function polygonArea(coordinates = []) {
  return coordinates.reduce((total, polygon) => {
    const [outer, ...holes] = polygon;
    return total + ringArea(outer) - holes.reduce((sum, hole) => sum + ringArea(hole), 0);
  }, 0);
}

function geometryArea(geometry) {
  if (!geometry) return 0;
  if (geometry.type === 'Polygon') return polygonArea([geometry.coordinates]);
  if (geometry.type === 'MultiPolygon') return polygonArea(geometry.coordinates);
  return 0;
}

function pickColors(features, valueKey) {
  if (!valueKey) return null;
  const sorted = features
    .filter((feature) => typeof feature.properties?.[valueKey] === 'number')
    .sort((a, b) => a.properties[valueKey] - b.properties[valueKey]);
  if (sorted.length === 0) return null;

  const quantiles = [0.02, 0.25, 0.5, 0.75, 0.98].map((ratio) => {
    const index = Math.min(sorted.length - 1, Math.round(ratio * (sorted.length - 1)));
    const feature = sorted[index];
    return {
      value: Number(feature.properties[valueKey].toFixed(4)),
      color: feature.properties.fillColor ?? null,
    };
  });

  return quantiles;
}

function summarizeFile(file) {
  const [prefix, code] = path.basename(file, '.geojson').split('_');
  const collection = JSON.parse(fs.readFileSync(path.join(GEOJSON_DIR, file), 'utf8'));
  const features = collection.features ?? [];
  const valueKey = VALUE_KEY[prefix] ?? null;

  let area = 0;
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  let counted = 0;
  const classCounts = new Map();

  for (const feature of features) {
    area += geometryArea(feature.geometry);
    const props = feature.properties ?? {};
    if (typeof props.fillColor === 'string') {
      classCounts.set(props.fillColor, (classCounts.get(props.fillColor) ?? 0) + 1);
    }
    if (valueKey && typeof props[valueKey] === 'number') {
      const value = props[valueKey];
      min = Math.min(min, value);
      max = Math.max(max, value);
      sum += value;
      counted += 1;
    }
  }

  return {
    category: CATEGORY_BY_PREFIX[prefix] ?? prefix,
    period: code,
    file: `/data/baseline/geojson/${file}`,
    features: features.length,
    area_m2: Math.round(area),
    ...(CATEGORY_BY_PREFIX[prefix] === 'fmd_classification'
      ? {
          pixels: pixelCounts.get(CODE_TO_LABEL[code]) ?? null,
          nominal_area_ha: nominalAreas.get(CODE_TO_LABEL[code]) ?? null,
          nominal_area_m2:
            nominalAreas.get(CODE_TO_LABEL[code]) != null
              ? Math.round(nominalAreas.get(CODE_TO_LABEL[code]) * 10000)
              : null,
        }
      : {}),
    ...(valueKey && counted
      ? {
          value: {
            min: Number(min.toFixed(4)),
            mean: Number((sum / counted).toFixed(4)),
            max: Number(max.toFixed(4)),
          },
          quantiles: pickColors(features, valueKey),
        }
      : {}),
    dominantColor: [...classCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    generatedAt: new Date().toISOString(),
  };
}

const files = fs
  .readdirSync(GEOJSON_DIR)
  .filter((file) => /^(FMD|FDI)_/i.test(file) && file.endsWith('.geojson'))
  .sort();

const entries = files.map(summarizeFile);
const summary = { source: '/data/baseline/geojson', entries };

fs.writeFileSync(OUTPUT, `${JSON.stringify(summary, null, 2)}\n`);

for (const entry of entries) {
  console.log(
    `${entry.category.padEnd(18)} ${entry.period}  fitur=${String(entry.features).padStart(5)}  ` +
      `luas=${String(entry.area_m2).padStart(10)} m²` +
      (entry.value ? `  idx=${entry.value.min}..${entry.value.max} (rata ${entry.value.mean})` : ''),
  );
}
