# Data Dictionary

Skema di bawah dibaca langsung dari berkas di `public/data/baseline/geojson/`
(CRS84, koordinat `[longitude, latitude]`). Semua layer berupa `FeatureCollection`
dengan geometri `Polygon`; warna tiap fitur sudah tersimpan sebagai properti.

## Klasifikasi FMD — `FMD_<periode>.geojson`

| Properti | Tipe | Keterangan |
| --- | --- | --- |
| `kelas_fmd` | number | Kode kelas klasifikasi FMD |
| `kelas` | string | Label kelas, mis. "Kandidat FMD" |
| `fillColor` | string | Warna isi poligon (magenta `#C000A0`) |
| `fillOpacity` | number | Opasitas isi |

Tersedia 6 periode: J17, O17, J21, O21, J26, O26.

## Indeks spektral — `FDI_<periode>.geojson`, `NDVI_<periode>.geojson`, `NDWI_<periode>.geojson`

| Properti | Tipe | Keterangan |
| --- | --- | --- |
| `fdi` / `ndvi` / `ndwi` | number | Nilai indeks per sel (kecuali berkas berkelas) |
| `kelas_indeks` | number | Kode kelas untuk `NDVI_O26` dan `NDWI_O26` |
| `fillColor` | string | Warna klasifikasi dari berkas |
| `fillOpacity` | number | Opasitas isi |

Ketersediaan: FDI 6 periode, NDWI 6 periode, NDVI 5 periode (J21 tidak ada).
`NDVI_O26` dan `NDWI_O26` memakai `kelas_indeks` sehingga tidak memiliki nilai
numerik untuk rata-rata.

## Citra RGB — `tiff/RGB_<periode>.tif`

GeoTIFF 3 kanal, resolusi 10 m, tersimpan dalam UTM zona 48S (EPSG:32748).
Hanya J17 dan O17 yang tersedia. Berkas ini tidak dirender langsung oleh
browser; `scripts/build-raster-overlays.py` (butuh Python + `tifffile` + Pillow)
melakukan regangan persentil 2–98, transparansi nodata, dan resampling bilinear
ke grid WGS84, lalu menulis:

- `public/data/baseline/raster/RGB_<periode>.png`
- `src/js/data/rasterManifest.json` (path, bounds, ukuran)

Jalankan ulang setelah GeoTIFF berubah:

```bash
python scripts/build-raster-overlays.py
```

## Dokumentasi penelitian — tabel `documentation`

Metadata foto yang diunggah dari halaman `/field-documentation/`. Berkas asli
tersimpan di bucket Supabase Storage `documentation`; URL publik dibentuk dari
`storage_path`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `id` | uuid | Primary key, dibuat otomatis. |
| `category` | text | Default `foto`. |
| `caption` | text | Keterangan opsional dari pengguna. |
| `file_name` | text | Nama berkas asli saat diunggah. |
| `storage_bucket` | text | Default `documentation`. |
| `storage_path` | text | Path unik di dalam bucket, mis. `2026/11/<uuid>.jpg`. |
| `mime_type` | text | MIME type berkas. |
| `file_size` | bigint | Ukuran berkas dalam byte. |
| `uploaded_at` | timestamptz | Waktu unggah (UTC, ditampilkan dalam WIB). |

Skema dan policy RLS dibuat oleh
`supabase/migrations/20261121000001_documentation.sql`. Tidak ada kolom periode
atau tanggal kegiatan: galeri sengaja tidak dikelompokkan.

## Nilai turunan

`src/js/data/baselineSummary.json` dibuat oleh `scripts/build-baseline-summary.mjs`:

- `features`: jumlah fitur pada berkas.
- `area_m2`: jumlah luas poligon, dihitung dengan shoelace pada proyeksi
  ekuirektangular lokal (perkiraan, bukan hasil survei).
- `value`: min / rata-rata / maksimum properti indeks.
- `quantiles`: lima sampel nilai + warna (posisi 2/25/50/75/98 persen) untuk legenda.

Regenerasi setelah berkas GeoJSON berubah:

```bash
node scripts/build-baseline-summary.mjs
```
