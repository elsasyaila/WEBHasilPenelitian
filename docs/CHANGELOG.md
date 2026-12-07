# Changelog

Catat perubahan fitur, struktur data, dan versi aplikasi.

## 2026-11-21 — Dokumentasi penelitian terhubung Supabase

- Halaman `/field-documentation/` menjadi galeri dokumentasi penelitian tanpa
  filter atau pengelompokan periode/tanggal.
- Unggah banyak foto sekaligus (JPG, JPEG, PNG, WEBP, GIF, AVIF, BMP) dengan
  keterangan opsional per foto, pratinjau, penampil ukuran penuh, dan hapus.
- Foto disimpan permanen di Supabase Storage (bucket `documentation`) dengan
  metadata di tabel `documentation`; migrasi dan policy ada di
  `supabase/migrations/20261121000001_documentation.sql`.
- Tanpa kredensial Supabase, `npm run dev` memakai API lokal yang menyimpan
  berkas ke `data/documentation/` dan metadata ke `data/documentation/index.json`
  (persisten di komputer, tidak untuk deploy). Build statis tanpa Supabase tetap
  menonaktifkan unggahan.
- Tampilan galeri dibuat lebih minimalis: tanggal unggah, ukuran berkas, teks
  penyimpanan, dan banner penyimpanan lokal tidak lagi ditampilkan. Kedua
  informasi tetap tersimpan di database.
- Galeri dibagi menjadi dua jenis: **Foto sampah** (tanpa keterangan) dan
  **Foto acak** (keterangan opsional). Jenis dipilih saat mengunggah dan
  disimpan pada kolom `category`.
- Penampil foto tidak lagi memakai panel putih; keterangan tampil sebagai
  lapisan tipis di atas foto, dengan tombol tutup dan hapus di sudut.

## 2026-11-21 — Basemap satelit dan kontrol layer

- Semua peta memakai citra satelit Esri World Imagery sebagai basemap.
- Citra RGB asli dari `RGB_J17.tif` dan `RGB_O17.tif` dikonversi ke PNG
  berkoordinat WGS84 (`scripts/build-raster-overlays.py`) dan ditampilkan
  sebagai layer dasar di halaman Sebaran FMD dan Indeks Spektral.
- Panel layer pada peta: aktif/nonaktif dan slider transparansi untuk citra RGB
  dan hasil pengolahan; periode tanpa citra diberi keterangan, bukan data dummy.
- Poligon indeks kembali memakai renderer SVG agar tepat menempel pada citra.
