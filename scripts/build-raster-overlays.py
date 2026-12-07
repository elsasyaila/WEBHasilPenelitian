"""Konversi citra RGB GeoTIFF (UTM 48S) menjadi PNG RGBA berkoordinat WGS84.

Skrip ini hanya mengolah berkas yang benar-benar ada di
`public/data/baseline/tiff/`; tidak membuat atau menginterpolasi data baru di
luar resampling piksel. Keluaran:

  public/data/baseline/raster/RGB_<periode>.png
  src/js/data/rasterManifest.json

Jalankan: python scripts/build-raster-overlays.py
"""

from __future__ import annotations

import json
import math
import pathlib

import numpy as np
import tifffile
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
TIFF_DIR = ROOT / "public" / "data" / "baseline" / "tiff"
OUT_DIR = ROOT / "public" / "data" / "baseline" / "raster"
MANIFEST = ROOT / "src" / "js" / "data" / "rasterManifest.json"

# Parameter UTM zona 48S (WGS84), sesuai GeoKey 3072 pada berkas.
A = 6378137.0
F = 1 / 298.257223563
K0 = 0.9996
E0 = 500000.0
N0 = 10000000.0
LON0 = math.radians(105.0)

E2 = F * (2 - F)
EP2 = E2 / (1 - E2)
E1 = (1 - math.sqrt(1 - E2)) / (1 + math.sqrt(1 - E2))


def utm_to_lonlat(easting: np.ndarray, northing: np.ndarray):
    x = easting - E0
    y = northing - N0
    m = y / K0
    mu = m / (A * (1 - E2 / 4 - 3 * E2**2 / 64 - 5 * E2**3 / 256))
    phi1 = (
        mu
        + (3 * E1 / 2 - 27 * E1**3 / 32) * np.sin(2 * mu)
        + (21 * E1**2 / 16 - 55 * E1**4 / 32) * np.sin(4 * mu)
        + (151 * E1**3 / 96) * np.sin(6 * mu)
    )
    sin1, cos1, tan1 = np.sin(phi1), np.cos(phi1), np.tan(phi1)
    c1 = EP2 * cos1**2
    t1 = tan1**2
    n1 = A / np.sqrt(1 - E2 * sin1**2)
    r1 = A * (1 - E2) / (1 - E2 * sin1**2) ** 1.5
    d = x / (n1 * K0)

    lat = phi1 - (n1 * tan1 / r1) * (
        d**2 / 2
        - (5 + 3 * t1 + 10 * c1 - 4 * c1**2 - 9 * EP2) * d**4 / 24
        + (61 + 90 * t1 + 298 * c1 + 45 * t1**2 - 252 * EP2 - 3 * c1**2) * d**6 / 720
    )
    lon = LON0 + (
        d
        - (1 + 2 * t1 + c1) * d**3 / 6
        + (5 - 2 * c1 + 28 * t1 - 3 * c1**2 + 8 * EP2 + 24 * t1**2) * d**5 / 120
    ) / cos1
    return np.degrees(lon), np.degrees(lat)


def lonlat_to_utm(lon: np.ndarray, lat: np.ndarray):
    lon, lat = np.radians(lon), np.radians(lat)
    n = A / np.sqrt(1 - E2 * np.sin(lat) ** 2)
    t = np.tan(lat) ** 2
    c = EP2 * np.cos(lat) ** 2
    a = np.cos(lat) * (lon - LON0)
    m = A * (
        (1 - E2 / 4 - 3 * E2**2 / 64 - 5 * E2**3 / 256) * lat
        - (3 * E2 / 8 + 3 * E2**2 / 32 + 45 * E2**3 / 1024) * np.sin(2 * lat)
        + (15 * E2**2 / 256 + 45 * E2**3 / 1024) * np.sin(4 * lat)
        - (35 * E2**3 / 3072) * np.sin(6 * lat)
    )
    easting = E0 + K0 * n * (
        a
        + (1 - t + c) * a**3 / 6
        + (5 - 18 * t + t**2 + 72 * c - 58 * EP2) * a**5 / 120
    )
    northing = N0 + K0 * (
        m
        + n
        * np.tan(lat)
        * (
            a**2 / 2
            + (5 - t + 9 * c + 4 * c**2) * a**4 / 24
            + (61 - 58 * t + t**2 + 600 * c - 330 * EP2) * a**6 / 720
        )
    )
    return easting, northing


def stretch(rgb: np.ndarray, valid: np.ndarray) -> np.ndarray:
    """Regangan persentil 2–98 per kanal pada piksel valid saja."""
    out = np.zeros(rgb.shape, dtype=np.uint8)
    for band in range(rgb.shape[2]):
        data = rgb[:, :, band][valid]
        lo, hi = np.percentile(data, (2, 98))
        if hi <= lo:
            hi = lo + 1
        scaled = np.clip((rgb[:, :, band] - lo) / (hi - lo), 0, 1)
        out[:, :, band] = (scaled * 255).astype(np.uint8)
    return out


def process(path: pathlib.Path):
    with tifffile.TiffFile(path) as tif:
        page = tif.pages[0]
        data = page.asarray()
        scale = page.tags[33550].value  # (dx, dy)
        tie = page.tags[33922].value  # (i, j, k, X, Y, Z)

    # Berkas baru dapat tersimpan planar (band terpisah): (3, H, W) -> (H, W, 3).
    if data.ndim == 3 and data.shape[0] == 3 and int(page.tags[284].value) == 2:
        data = np.moveaxis(data, 0, -1)
    data = data.astype(np.float64)

    if data.ndim != 3:
        raise ValueError(f"{path.name}: citra RGB harus 3 kanal, ditemukan {data.shape}")

    rows, cols = data.shape[:2]
    dx, dy = float(scale[0]), float(scale[1])
    x0, y0 = float(tie[3]), float(tie[4])

    # Deteksi CRS: koordinat kecil (derajat) berarti WGS84, bukan UTM.
    is_geo = abs(x0) <= 180.0 and abs(y0) <= 90.0

    # Nodata: nilai sentinel float besar, NaN, atau seluruh kanal nol.
    sentinel = ~np.isfinite(data) | (np.abs(data) > 1e30)
    valid = ~sentinel.any(axis=2) & (data.max(axis=2) > 0)

    if not valid.any():
        raise ValueError(f"{path.name}: tidak ada piksel valid")

    # Resampling bilinear ke grid lon/lat berukuran 2x sumber.
    out_w, out_h = cols * 2, rows * 2
    corner_x = np.array([x0, x0 + cols * dx, x0, x0 + cols * dx])
    corner_y = np.array([y0, y0, y0 - rows * dy, y0 - rows * dy])
    if is_geo:
        corner_lon, corner_lat = corner_x, corner_y
    else:
        corner_lon, corner_lat = utm_to_lonlat(corner_x, corner_y)
    west, east = float(corner_lon.min()), float(corner_lon.max())
    south, north = float(corner_lat.min()), float(corner_lat.max())

    lons = np.linspace(west, east, out_w)
    lats = np.linspace(north, south, out_h)
    grid_lon, grid_lat = np.meshgrid(lons, lats)
    if is_geo:
        grid_x, grid_y = grid_lon, grid_lat
    else:
        grid_x, grid_y = lonlat_to_utm(grid_lon, grid_lat)

    col = (grid_x - x0) / dx - 0.5
    row = (y0 - grid_y) / dy - 0.5
    c0 = np.floor(col).astype(int)
    r0 = np.floor(row).astype(int)
    fc = col - c0
    fr = row - r0

    inside = (c0 >= 0) & (c0 < cols - 1) & (r0 >= 0) & (r0 < rows - 1)
    rgba = np.zeros((out_h, out_w, 4), dtype=np.uint8)

    if inside.any():
        rr, cc = r0[inside], c0[inside]
        w00, w10 = (1 - fc[inside]) * (1 - fr[inside]), fc[inside] * (1 - fr[inside])
        w01, w11 = (1 - fc[inside]) * fr[inside], fc[inside] * fr[inside]
        ok00 = valid[rr, cc]
        ok10 = valid[rr, cc + 1]
        ok01 = valid[rr + 1, cc]
        ok11 = valid[rr + 1, cc + 1]
        weight = (
            w00 * ok00 + w10 * ok10 + w01 * ok01 + w11 * ok11
        )
        weight[weight == 0] = 1
        channels = []
        for band in range(3):
            value = (
                data[rr, cc, band] * w00 * ok00
                + data[rr, cc + 1, band] * w10 * ok10
                + data[rr + 1, cc, band] * w01 * ok01
                + data[rr + 1, cc + 1, band] * w11 * ok11
            ) / weight
            channels.append(value)
        sampled = np.stack(channels, axis=1)
        rgb = stretch(sampled.reshape(-1, 1, 3), np.ones((sampled.shape[0], 1), bool))
        rgb = rgb.reshape(-1, 3)
        alpha = np.clip(weight / np.maximum(weight, 1), 0, 1)
        # Piksel tanpa tetangga valid tetap transparan.
        alpha[(w00 + w10 + w01 + w11) == 0] = 0
        rgba[inside] = np.column_stack([rgb, (alpha * 255).astype(np.uint8)])

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = OUT_DIR / f"RGB_{path.stem.split('_')[1]}.png"
    Image.fromarray(rgba, "RGBA").save(out_path, optimize=True)

    return {
        "id": f"rgb-{path.stem.split('_')[1].lower()}",
        "kind": "rgb",
        "period": path.stem.split("_")[1],
        "label": f"Citra RGB {path.stem.split('_')[1]}",
        "src": f"/data/baseline/raster/{out_path.name}",
        "bounds": [[round(south, 6), round(west, 6)], [round(north, 6), round(east, 6)]],
        "width": out_w,
        "height": out_h,
        "sourceFile": f"tiff/{path.name}",
    }


def main():
    layers = []
    for tif in sorted(TIFF_DIR.glob("RGB_*.tif")):
        layer = process(tif)
        layers.append(layer)
        print(f"{tif.name} -> {layer['src']} {layer['width']}x{layer['height']}")

    payload = {
        "note": "PNG dihasilkan dari GeoTIFF RGB oleh scripts/build-raster-overlays.py (UTM 48S -> WGS84).",
        "layers": layers,
    }
    MANIFEST.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"manifest: {MANIFEST.relative_to(ROOT)} ({len(layers)} layer)")


if __name__ == "__main__":
    main()
