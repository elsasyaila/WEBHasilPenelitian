# CISADANE RESEARCH DASHBOARD
## Product brief, technical blueprint, and vibecoding guide

> Dokumen ini adalah spesifikasi kerja utama (*source of truth*) untuk membangun dashboard penelitian skripsi **PEMETAAN DAN ANALISIS SPASIAL-TEMPORAL FLOATING MARINE DEBRIS DI MUARA CISADANE MENGGUNAKAN CITRA SENTINEL-2**.
>
> Tujuan: dashboard penelitian yang profesional, multi-halaman, interaktif, dapat diperbarui melalui upload dari antarmuka dashboard, menyimpan seluruh versi data dan dokumentasi di database/storage, serta kompatibel dengan deployment Vercel.

---

# 1. Tujuan dan prinsip utama

Bangun dashboard sebagai **aplikasi web multi-halaman**, bukan satu halaman panjang. Setiap halaman memiliki fokus analisis tersendiri, tetapi memakai navigasi, filter periode, gaya visual, dan sumber data yang konsisten.

Prinsip wajib:

1. **Tidak mengarang hasil penelitian.** Angka, peta, grafik, dan narasi harus berasal dari file yang diunggah atau data baseline yang tersedia.
2. **Tidak menghitung ulang hasil GIS tanpa instruksi.** CSV/GeoJSON hasil ArcGIS Pro atau Google Colab diperlakukan sebagai output analisis. Dashboard bertugas membaca, memvisualisasikan, dan mengelola versinya.
3. **Pisahkan kandidat FMD dari kepastian sampah plastik.** FDI menonjolkan anomali material terapung; hasil klasifikasi disebut *kandidat FMD*, bukan bukti pasti sampah plastik.
4. **NDVI dan NDWI adalah indeks pendukung.** NDVI membantu membedakan vegetasi; NDWI membantu membatasi/mengenali area perairan, bukan pendeteksi sampah.
5. **Curah hujan ERA5-Land adalah konteks lingkungan**, bukan bukti sebab-akibat. Gunakan grafik ERA5 yang sudah tersedia; jangan membuat atau mengambil data hujan baru tanpa instruksi.
6. **Semua upload memiliki histori.** File lama tidak ditimpa atau dihapus saat ada versi baru. Sistem mencatat waktu upload, nama file, kategori, periode, pengguna, ukuran, dan status versi.
7. **Upload dilakukan dari dashboard.** Pengguna tidak perlu mengubah kode untuk menambahkan CSV, GeoJSON, atau PNG.
8. **Tetap dukung file baseline lokal.** File yang sengaja ditempatkan di `public/data/baseline/` dapat dipanggil langsung oleh JavaScript sebagai data awal/read-only. File yang diunggah melalui dashboard disimpan ke Supabase Storage dan dicatat di database.
9. **Jangan menampilkan data yang belum diverifikasi sebagai data final.** Sediakan status `draft`, `verified`, dan `archived`.
10. **Tampilkan sumber dan waktu pembaruan** pada setiap halaman visualisasi.

---

# 2. Konteks penelitian yang harus dipertahankan

## 2.1 Identitas penelitian

- Judul kerja: *PEMETAAN DAN ANALISIS SPASIAL-TEMPORAL FLOATING MARINE DEBRIS DI MUARA CISADANE MENGGUNAKAN CITRA SENTINEL-2*.
- Wilayah kajian: Mulut Muara Cisadane, Kabupaten Tangerang, Banten.
- Periode citra: enam periode:
  - Juli 2017 (`J17`)
  - Oktober 2017 (`O17`)
  - Juli 2021 (`J21`)
  - Oktober 2021 (`O21`)
  - Juli 2026 (`J26`)
  - Oktober 2026 (`O26`)
- Sumber pengolahan: ArcGIS Pro dan Google Colab.
- Data spasial utama: GeoJSON hasil ekspor.
- Basemap peta: citra satelit Esri World Imagery.
- Citra RGB asli tersedia sebagai GeoTIFF (`RGB_J17`, `RGB_O17`), dikonversi ke PNG WGS84 oleh `scripts/build-raster-overlays.py`.
- Teknologi visualisasi peta: Leaflet.js.
- Grafik: Chart.js.
- Pembacaan CSV: PapaParse atau parser CSV setara.

## 2.2 Jenis output penelitian

Dashboard harus dapat menampung dan memvisualisasikan:

- Peta RGB/citra dasar (jika tersedia dan diunggah).
- Peta NDWI.
- Peta NDVI.
- Peta FDI.
- Peta klasifikasi kandidat FMD untuk enam periode.
- Peta frekuensi kemunculan kandidat FMD.
- Peta perubahan/distribusi spasial-temporal jika output final tersedia.
- Grafik jumlah piksel kandidat FMD.
- Grafik luas kandidat FMD.
- Grafik perbandingan antarperiode.
- Grafik curah hujan ERA5-Land akumulasi 7 hari dan 30 hari.
- Dokumentasi lapangan/UAV.
- Dokumentasi wawancara masyarakat pesisir.
- Ringkasan konteks sosial-lingkungan berdasarkan wawancara.

**Catatan penting:** jangan mengisi halaman dengan data contoh yang terlihat seperti hasil penelitian. Jika file belum diunggah, tampilkan *empty state* yang jelas, misalnya “Data belum tersedia — unggah file untuk menampilkan visualisasi”.

## 2.3 Konteks interpretasi

- FDI digunakan untuk menonjolkan anomali material terapung, bukan memastikan identitas sampah plastik.
- NDVI digunakan sebagai indeks pendukung untuk membedakan vegetasi.
- NDWI membantu identifikasi/pembatasan area perairan.
- Curah hujan ERA5-Land membantu memberi konteks kondisi lingkungan. Oktober tidak otomatis dianggap sebagai musim hujan; interpretasi harus mengikuti nilai aktual tiap tahun.
- Wawancara dapat memberi konteks bahwa sampah terapung dapat muncul di luar musim hujan, lebih terlihat ketika banjir, serta berkaitan dengan permukiman dan perilaku membuang sampah.
- Sedimentasi baru dan perkembangan kawasan/proyek PIK 2 dapat disajikan sebagai konteks perubahan bentang pesisir. Dashboard tidak boleh menyatakan PIK 2 sebagai penyebab langsung perubahan FMD karena kontribusi terpisah belum diukur.
- Pernyataan narasumber tidak boleh diubah menjadi angka pengukuran.

---

# 3. Rekomendasi arsitektur aplikasi

## 3.1 Arsitektur yang dipilih

Gunakan:

- **Frontend:** HTML, CSS, JavaScript modular dengan Vite sebagai development/build tool.
- **Hosting frontend:** Vercel.
- **Database:** Supabase Postgres.
- **File storage:** Supabase Storage.
- **Authentication:** Supabase Auth.
- **Peta:** Leaflet.js.
- **Grafik:** Chart.js.
- **CSV parser:** PapaParse.
- **GeoJSON:** API GeoJSON bawaan browser + Leaflet.
- **Opsional analisis geometri di browser:** Turf.js, hanya jika memang diperlukan dan tidak menggantikan hasil analisis GIS final.

### Mengapa perlu Supabase?

Vercel cocok untuk hosting frontend, tetapi file yang diunggah pengguna tidak boleh disimpan ke folder aplikasi atau filesystem lokal Vercel. File hasil upload harus disimpan di object storage persisten. Supabase menyediakan database, autentikasi, dan penyimpanan file dalam satu layanan.

**Aturan arsitektur:**
- `public/data/baseline/` = file baseline yang dimasukkan manual ke repository, dibaca langsung oleh JavaScript, tidak diubah dari dashboard.
- Supabase Storage = semua file yang diunggah melalui dashboard.
- Supabase Database = metadata file, histori versi, kategori, periode, status, dan referensi file.
- Frontend mengambil file aktif berdasarkan metadata database.
- File lama tetap tersimpan dan dapat dibuka dari halaman histori.

## 3.2 Alur data

```text
FILE BASELINE LOKAL
public/data/baseline/
        |
        v
JavaScript fetch() ----------------------+
                                          |
                                          v
                                  Normalisasi data
                                          |
                                          v
                                   Komponen visual
                                          |
                                          v
                                  Peta Leaflet / Chart.js


UPLOAD MELALUI DASHBOARD
CSV / GeoJSON / PNG
        |
        v
Validasi file di browser
        |
        v
Supabase Storage (file asli disimpan)
        |
        v
Supabase Database (metadata + versi + waktu upload)
        |
        v
Pilih versi aktif / tandai verified
        |
        v
Frontend mengambil file aktif
        |
        v
Parser CSV / GeoJSON / image URL
        |
        v
Peta Leaflet / Chart.js / galeri dokumentasi
```

## 3.3 Mode sumber data

Setiap halaman/komponen data harus mendukung dua sumber:

1. `baseline`: file lokal di `public/data/baseline/`.
2. `uploaded`: file yang sudah tersimpan di Supabase.

Buat satu modul `dataResolver.js` agar halaman visualisasi tidak perlu mengetahui detail lokasi file. Modul ini memilih sumber data berdasarkan konfigurasi dan versi aktif.

---

# 4. Struktur folder proyek

Gunakan struktur berikut. Jangan mencampur file halaman, komponen, konfigurasi, dan data.

```text
cisadane-research-dashboard/
│
├── README.md
├── package.json
├── package-lock.json
├── index.html
├── vite.config.js
├── vercel.json
├── .env.example
├── .gitignore
│
├── public/
│   ├── favicon.svg
│   ├── assets/
│   │   └── images/
│   │       ├── logo/
│   │       └── ui/
│   │
│   └── data/
│       └── baseline/
│           ├── csv/
│           ├── geojson/
│           └── images/
│
├── src/
│   ├── main.js
│   │
│   ├── css/
│   │   ├── reset.css
│   │   ├── variables.css
│   │   ├── layout.css
│   │   ├── components.css
│   │   ├── pages.css
│   │   └── responsive.css
│   │
│   ├── js/
│   │   ├── config/
│   │   │   ├── appConfig.js
│   │   │   ├── periods.js
│   │   │   └── dataCatalog.js
│   │   │
│   │   ├── services/
│   │   │   ├── supabaseClient.js
│   │   │   ├── authService.js
│   │   │   ├── storageService.js
│   │   │   ├── datasetService.js
│   │   │   ├── uploadService.js
│   │   │   └── historyService.js
│   │   │
│   │   ├── data/
│   │   │   ├── dataResolver.js
│   │   │   ├── csvParser.js
│   │   │   ├── geojsonLoader.js
│   │   │   ├── dataValidator.js
│   │   │   └── dataNormalizer.js
│   │   │
│   │   ├── maps/
│   │   │   ├── mapFactory.js
│   │   │   ├── fmdMap.js
│   │   │   ├── indexMap.js
│   │   │   ├── frequencyMap.js
│   │   │   └── mapLegend.js
│   │   │
│   │   ├── charts/
│   │   │   ├── chartFactory.js
│   │   │   ├── fmdAreaChart.js
│   │   │   ├── fmdPixelChart.js
│   │   │   ├── indexChart.js
│   │   │   └── rainfallChart.js
│   │   │
│   │   ├── components/
│   │   │   ├── sidebar.js
│   │   │   ├── topbar.js
│   │   │   ├── periodFilter.js
│   │   │   ├── statCard.js
│   │   │   ├── fileUploader.js
│   │   │   ├── uploadTable.js
│   │   │   ├── historyTimeline.js
│   │   │   ├── imageGallery.js
│   │   │   ├── emptyState.js
│   │   │   └── notification.js
│   │   │
│   │   └── utils/
│   │       ├── formatters.js
│   │       ├── dateUtils.js
│   │       ├── fileUtils.js
│   │       └── errorHandler.js
│   │
│   └── pages/
│       ├── overview/
│       │   ├── index.html
│       │   └── overview.js
│       ├── fmd/
│       │   ├── index.html
│       │   └── fmd.js
│       ├── indices/
│       │   ├── index.html
│       │   └── indices.js
│       ├── temporal/
│       │   ├── index.html
│       │   └── temporal.js
│       ├── rainfall/
│       │   ├── index.html
│       │   └── rainfall.js
│       ├── field-documentation/
│       │   ├── index.html
│       │   └── fieldDocumentation.js
│       ├── interview/
│       │   ├── index.html
│       │   └── interview.js
│       ├── data-management/
│       │   ├── index.html
│       │   └── dataManagement.js
│       └── methodology/
│           ├── index.html
│           └── methodology.js
│
├── supabase/
│   ├── migrations/
│   │   └── 001_initial_schema.sql
│   └── seed/
│       └── README.md
│
└── docs/
    ├── DATA_DICTIONARY.md
    ├── UPLOAD_GUIDE.md
    ├── DEPLOYMENT.md
    └── CHANGELOG.md
```

**Catatan:** folder `public/data/baseline/` hanya untuk file yang memang sengaja dimasukkan manual oleh developer. File upload dari dashboard tidak disimpan ke folder ini.

---

# 5. Sitemap dan pembagian halaman

Gunakan sidebar permanen di desktop dan navigasi drawer di mobile. Setiap halaman memiliki URL sendiri.

| Halaman | URL yang disarankan | Isi utama |
|---|---|---|
| Ringkasan | `/` | Ringkasan penelitian, indikator utama, status dataset, periode analisis |
| Sebaran FMD | `/fmd/` | Peta kandidat FMD, filter periode, legenda, grafik luas dan jumlah piksel |
| Indeks Spektral | `/indices/` | NDWI, NDVI, FDI; peta dan grafik per indeks |
| Analisis Temporal | `/temporal/` | Perbandingan enam periode, frekuensi deteksi, perubahan spasial-temporal |
| Curah Hujan | `/rainfall/` | Grafik ERA5-Land 7 hari dan 30 hari, konteks periode |
| Dokumentasi Lapangan | `/field-documentation/` | Galeri foto, dokumentasi UAV, lokasi/tanggal/keterangan |
| Wawancara | `/interview/` | Dokumentasi wawancara dan ringkasan tema hasil wawancara |
| Manajemen Data | `/data-management/` | Upload CSV/GeoJSON/PNG, daftar file, versi, histori, status |
| Metodologi | `/methodology/` | Alur kerja, sumber data, indeks, klasifikasi, keterbatasan, catatan interpretasi |

Jangan memaksakan semua grafik ke halaman ringkasan. Halaman ringkasan hanya menampilkan cuplikan dan tautan ke analisis lengkap.

---

# 6. Spesifikasi tiap halaman

## 6.1 Ringkasan penelitian

Tujuan: memberi gambaran cepat mengenai penelitian dan status output.

Komponen:
- Judul penelitian dan lokasi kajian.
- Enam chip/filter periode (`J17`, `O17`, `J21`, `O21`, `J26`, `O26`).
- Kartu ringkasan: jumlah periode dengan data, jumlah dataset aktif, jumlah dokumentasi, pembaruan terakhir.
- Grafik mini perbandingan luas kandidat FMD jika data luas tersedia.
- Peta mini area kajian atau thumbnail peta final.
- Ringkasan temuan yang diisi manual dan memiliki sumber/referensi.
- Tombol menuju halaman analisis terkait.

Jangan membuat angka statistik dari data yang belum tersedia.

## 6.2 Sebaran FMD

Ini adalah halaman utama peta dan **peta sebaran FMD harus satu halaman dengan grafik luasan interaktif**.

Layout desktop:
- Area kiri/utama: peta Leaflet besar.
- Panel kanan: filter periode, legenda, layer control, informasi layer.
- Bagian bawah peta: grafik luas dan jumlah piksel.
- Klik fitur/poligon pada peta menampilkan popup atribut yang benar-benar tersedia.

Fitur:
- Pemilih periode enam waktu.
- Layer kandidat FMD per periode.
- Layer frekuensi kemunculan jika GeoJSON final tersedia.
- Layer batas area kajian jika tersedia.
- Layer control untuk menyalakan/mematikan layer.
- Legend dinamis.
- Fit map to data.
- Popup atribut.
- Sinkronisasi filter peta dan grafik.
- Tombol unduh data yang sedang ditampilkan, bila diizinkan.
- Informasi nama file sumber dan versi dataset.

Grafik:
- Grafik batang luas kandidat FMD per periode.
- Grafik jumlah piksel per periode.
- Tooltip berisi nilai dan satuan.
- Klik batang periode akan mengubah periode peta.
- Jika luas dihitung dari jumlah piksel, gunakan resolusi yang tercatat pada metadata dataset. Jangan mengasumsikan resolusi jika metadata tidak ada.
- Tampilkan satuan luas secara eksplisit, misalnya m² atau ha, sesuai data sumber.

**Penting:** peta dan grafik harus membaca dataset yang sama agar angka dan sebaran tidak berbeda versi.

## 6.3 Indeks Spektral

Pisahkan visualisasi NDWI, NDVI, dan FDI melalui tab atau sub-navigation dalam halaman ini.

Untuk setiap indeks:
- Peta GeoJSON/raster-derived vector yang tersedia.
- Filter periode.
- Rentang nilai minimum–maksimum jika tersedia.
- Grafik distribusi nilai jika CSV mendukung.
- Keterangan fungsi indeks.
- Sumber data dan versi.

Jangan membuat peta raster palsu dari CSV ringkasan. Jika data yang tersedia hanya statistik CSV, tampilkan grafik statistik dan beri keterangan bahwa layer spasial belum tersedia.

## 6.4 Analisis temporal

Isi:
- Perbandingan enam periode.
- Grafik jumlah piksel kandidat FMD.
- Grafik luas kandidat FMD.
- Peta frekuensi deteksi jika tersedia.
- Peta perubahan antarperiode jika tersedia.
- Tabel ringkasan enam periode.
- Catatan interpretasi yang membedakan perubahan hasil klasifikasi dari perubahan kondisi lingkungan sebenarnya.

Semua grafik harus memiliki filter dan tooltip. Hindari menyebut tren meningkat/menurun jika dataset belum lengkap atau metode antarperiode tidak sebanding.

## 6.5 Curah hujan ERA5-Land

Isi:
- Grafik akumulasi curah hujan 7 hari.
- Grafik akumulasi curah hujan 30 hari.
- Filter enam periode.
- Tabel nilai sesuai CSV/grafik sumber.
- Catatan kondisi musim berdasarkan nilai aktual tiap tahun.

Jangan mengasumsikan seluruh Oktober adalah musim hujan. Jangan menyimpulkan curah hujan menyebabkan perubahan FMD. Sajikan sebagai variabel konteks.

## 6.6 Dokumentasi penelitian

Isi:
- Unggah satu atau banyak foto sekaligus (JPG, JPEG, PNG, WEBP, GIF, AVIF, BMP).
- Keterangan opsional untuk setiap foto sebelum diunggah.
- Galeri tunggal tanpa pengelompokan periode atau tanggal; foto terbaru tampil lebih dulu.
- Modal/lightbox saat foto diklik, lengkap dengan keterangan dan aksi hapus.
- Foto asli disimpan di Supabase Storage (bucket `documentation`); metadata masuk tabel `documentation`.
- Tidak ada penyimpanan sementara di browser: galeri dibaca ulang dari database setiap halaman dibuka.

Upload tidak boleh mensyaratkan perubahan kode atau penambahan path manual.

## 6.7 Wawancara masyarakat

Isi:
- Galeri dokumentasi wawancara.
- Informasi narasumber menggunakan kode anonim, kecuali identitas memang boleh dipublikasikan.
- Tanggal dan lokasi umum wawancara.
- Tema: sampah/interceptor, perubahan tangkapan, mangrove, sedimentasi, bank sampah/TPS3R, partisipasi masyarakat, dan tema lain sesuai transkrip aktual.
- Ringkasan per tema yang dapat diperbarui.
- Kutipan hanya jika berasal dari catatan/transkrip yang benar-benar tersedia.

Jangan mengubah persepsi atau perkiraan narasumber menjadi data kuantitatif.

## 6.8 Manajemen data

Ini adalah pusat upload dan histori.

Tab:
1. **Upload file**
2. **Dataset aktif**
3. **Histori pembaruan**
4. **Arsip**

Format yang didukung:
- `.csv`
- `.geojson` dan `.json` (hanya jika isinya valid GeoJSON)
- `.png`, `.jpg`, `.jpeg`, `.webp`

Metadata minimal:
- Nama dataset/judul file.
- Kategori data.
- Periode (`J17`, `O17`, `J21`, `O21`, `J26`, `O26`, `all`, atau `not-period-specific`).
- Deskripsi.
- Sumber/metode pengolahan.
- Status (`draft`, `verified`, `archived`).
- Catatan versi.

Kategori minimum:
- `fmd_classification`
- `fmd_area`
- `fmd_pixels`
- `fmd_frequency`
- `fdi`
- `ndvi`
- `ndwi`
- `rainfall_7day`
- `rainfall_30day`
- `rgb`
- `aoi`
- `field_photo`
- `uav_documentation`
- `interview_documentation`
- `other`

Perilaku upload:
- Validasi ekstensi, MIME type, ukuran, dan isi file.
- CSV: tampilkan preview beberapa baris dan daftar nama kolom sebelum konfirmasi.
- GeoJSON: validasi struktur `FeatureCollection`/`Feature` dan koordinat.
- PNG/JPG: tampilkan preview.
- Minta konfirmasi metadata sebelum upload final.
- Simpan file dengan nama unik, jangan menimpa file lama.
- Simpan metadata dan histori.
- Setelah upload, pengguna dapat memilih “Jadikan versi aktif”.
- Dataset aktif sebelumnya tetap disimpan sebagai versi terdahulu.
- Sediakan tombol lihat, unduh, aktifkan, dan arsipkan sesuai hak akses.
- Jangan menyediakan penghapusan permanen secara default.

## 6.9 Metodologi

Isi:
- Area dan periode penelitian.
- Sumber citra Sentinel-2.
- Ringkasan proses BOA/masking jika sesuai dokumen metode final.
- Rumus/definisi indeks yang benar-benar digunakan.
- FDI menggunakan band B8, B6, dan B11 (833/665/1610 nm) sesuai konfigurasi analisis final.
- NDVI menggunakan B8 dan B4.
- Resolusi pengolahan yang tercatat: 20 m, tetapi tampilkan sebagai metadata metode dan verifikasi terhadap dataset final.
- Definisi kandidat FMD.
- Peran NDWI, NDVI, FDI.
- Sumber curah hujan ERA5-Land.
- Validasi UAV/wawancara jika dokumentasinya tersedia.
- Keterbatasan interpretasi.

Jangan menampilkan formula atau parameter yang belum dikonfirmasi dari dokumen metode final.

---

# 7. Sistem upload dan penyimpanan versi

## 7.1 Alur upload CSV

1. Pengguna membuka Manajemen Data.
2. Memilih file CSV.
3. Sistem membaca header dan menampilkan preview.
4. Pengguna memilih kategori, periode, deskripsi, dan status awal.
5. Sistem memvalidasi kolom wajib berdasarkan kategori.
6. File asli diunggah ke Supabase Storage.
7. Metadata versi dicatat ke database.
8. Sistem menampilkan notifikasi berhasil/gagal.
9. Pengguna dapat menjadikan file sebagai versi aktif.
10. Halaman grafik mengambil file aktif dan memperbarui visualisasi.

**Jangan langsung menganggap semua CSV memiliki struktur kolom yang sama.** Buat konfigurasi skema per kategori di `dataCatalog.js`. Jika format belum dikenali, tampilkan pesan validasi dan jangan memaksakan grafik.

## 7.2 Alur upload GeoJSON

1. Pengguna memilih file GeoJSON.
2. Sistem mem-parse JSON.
3. Validasi tipe geometri, jumlah fitur, dan koordinat.
4. Preview layer pada peta kecil.
5. Pengguna mengisi kategori dan periode.
6. File asli disimpan di Supabase Storage.
7. Metadata dicatat di database.
8. Dataset dapat diaktifkan sebagai layer halaman peta.

Jika koordinat tidak valid atau CRS tidak sesuai GeoJSON standar longitude/latitude (WGS84/EPSG:4326), tampilkan error yang jelas. Jangan diam-diam mengubah koordinat.

## 7.3 Alur upload dokumentasi gambar

1. Pilih satu atau beberapa gambar.
2. Tampilkan preview.
3. Isi kategori, tanggal, lokasi umum, caption, dan kredit/sumber bila ada.
4. Upload ke bucket dokumentasi.
5. Simpan metadata dan URL/path storage.
6. Galeri mengambil dokumentasi dari database.

## 7.4 Histori versi

Tiap file upload menjadi record baru. Jangan update file lama secara destruktif.

Tampilan histori minimal:
- Nama file.
- Kategori.
- Periode.
- Versi.
- Tanggal dan waktu upload.
- Pengunggah.
- Status.
- Ukuran.
- Catatan perubahan.
- Penanda versi aktif.

Waktu disimpan dalam UTC di database dan ditampilkan mengikuti zona waktu `Asia/Jakarta`.

---

# 8. Rancangan database Supabase

Gunakan skema awal berikut. Implementasi SQL final dapat disesuaikan, tetapi konsep histori dan relasi harus dipertahankan.

## 8.1 Tabel `datasets`

Menyimpan identitas kelompok dataset.

Kolom yang disarankan:
- `id` UUID primary key.
- `dataset_key` text unik, contoh `fmd_area_j17`.
- `title` text.
- `category` text.
- `period` text nullable.
- `description` text nullable.
- `is_active` boolean.
- `created_at` timestamptz.
- `updated_at` timestamptz.

## 8.2 Tabel `dataset_versions`

Menyimpan setiap versi file; satu dataset dapat memiliki banyak versi.

Kolom:
- `id` UUID primary key.
- `dataset_id` UUID foreign key ke `datasets`.
- `version_number` integer.
- `original_filename` text.
- `storage_bucket` text.
- `storage_path` text.
- `mime_type` text.
- `file_size` bigint.
- `status` text (`draft`, `verified`, `archived`).
- `change_note` text nullable.
- `uploaded_by` UUID nullable/referensi auth user.
- `uploaded_at` timestamptz.
- `is_active` boolean.
- `schema_snapshot` jsonb nullable.
- `metadata` jsonb nullable.

Constraint: kombinasi `dataset_id` + `version_number` harus unik.

## 8.3 Tabel `documentation`

Untuk foto dokumentasi penelitian. Implementasi saat ini memakai kolom berikut
(tanpa periode/tanggal kegiatan agar galeri tidak dikelompokkan):

- `id` UUID primary key.
- `category` text, default `foto`.
- `caption` text, default kosong.
- `file_name` text.
- `storage_bucket` text, default `documentation`.
- `storage_path` text unik.
- `mime_type` text.
- `file_size` bigint.
- `uploaded_at` timestamptz.

## 8.4 Tabel `audit_logs`

Mencatat aktivitas penting.

Kolom:
- `id` UUID primary key.
- `actor_id` UUID nullable.
- `action` text.
- `entity_type` text.
- `entity_id` UUID nullable.
- `details` jsonb nullable.
- `created_at` timestamptz.

Aktivitas minimum: upload, activate version, verify, archive, update metadata.

## 8.5 Relasi versi aktif

Satu dataset hanya boleh memiliki satu versi aktif pada satu waktu. Perubahan versi aktif harus dilakukan dalam transaksi/operasi yang aman:
- nonaktifkan versi sebelumnya untuk dataset tersebut;
- aktifkan versi baru;
- catat audit log.

Jangan hanya mengandalkan state browser untuk menentukan versi aktif.

---

# 9. Keamanan dan hak akses

- Gunakan Supabase Auth.
- Untuk tahap awal, dashboard dapat dibatasi untuk satu akun admin/pemilik.
- Aktifkan Row Level Security (RLS) pada seluruh tabel.
- Pengguna publik hanya boleh membaca data yang memang dipublikasikan.
- Hanya admin terautentikasi yang boleh upload, mengaktifkan versi, mengubah metadata, atau mengarsipkan data.
- Bucket dokumentasi dan data privat sebaiknya private; gunakan signed URL jika perlu.
- Jangan pernah menaruh `service_role` key di frontend.
- Frontend hanya boleh memakai Supabase anon/publishable key dengan RLS yang benar.
- Validasi file di frontend dan, bila tersedia, ulangi validasi di backend/Edge Function.
- Batasi ukuran upload dan jenis file.
- Hindari menyimpan informasi pribadi sensitif narasumber di metadata publik.

---

# 10. Kontrak data dan kamus data

Buat `docs/DATA_DICTIONARY.md` sebelum membangun grafik final.

Untuk setiap CSV, catat:
- nama file;
- kategori;
- periode;
- kolom;
- tipe data;
- satuan;
- definisi;
- apakah nilai kosong diperbolehkan;
- sumber pengolahan;
- tanggal ekspor;
- status validasi.

Untuk GeoJSON, catat:
- nama file;
- kategori layer;
- periode;
- CRS;
- tipe geometri;
- daftar properti;
- satuan atribut;
- jumlah fitur;
- sumber ekspor.

**Jangan menebak nama kolom.** Setelah file asli tersedia, mapping kolom dilakukan di konfigurasi `dataCatalog.js`. Jika nama kolom tidak cocok, sistem harus memberi pesan yang menyebut kolom yang ditemukan dan kolom yang dibutuhkan.

Contoh konfigurasi konseptual (nama kolom hanya placeholder, bukan asumsi data sebenarnya):

```js
export const dataCatalog = {
  fmdArea: {
    category: "fmd_area",
    requiredColumns: ["<kolom_periode>", "<kolom_luas>"],
    mapping: {
      period: "<kolom_periode>",
      area: "<kolom_luas>"
    },
    unit: "<satuan_luas>"
  }
};
```

---

# 11. Standar visualisasi dan desain UI/UX

Arah desain:
- Profesional, ilmiah, modern, bersih.
- Nuansa pesisir/perairan: navy, biru laut, teal, putih, dan abu-abu netral.
- Hindari tampilan berlebihan, gradien mencolok, ornamen dekoratif, dan terlalu banyak kartu.
- Gunakan tipografi sans-serif yang mudah dibaca.
- Gunakan hierarki visual konsisten.
- Beri ruang kosong yang cukup.
- Semua grafik memiliki judul, satuan, legenda, tooltip, dan sumber data.
- Semua peta memiliki legenda, skala, atribusi basemap, dan kontrol layer yang relevan.
- Jangan menggunakan warna yang sama untuk kategori berbeda tanpa alasan.
- Pastikan kontras dan aksesibilitas.

Komponen global:
- Sidebar dengan nama dashboard dan menu.
- Topbar dengan judul halaman, status data, dan profil akun.
- Breadcrumb.
- Filter periode yang konsisten.
- Timestamp pembaruan.
- Loading state, empty state, error state.
- Toast/notification untuk upload dan perubahan status.

Responsive:
- Desktop: sidebar tetap, konten multi-kolom.
- Tablet: sidebar dapat diciutkan.
- Mobile: drawer navigation, grafik satu kolom, peta tetap dapat digunakan.
- Tabel histori memiliki scroll horizontal atau tampilan kartu pada layar kecil.

---

# 12. Aturan teknis grafik dan peta

## Grafik
- Gunakan Chart.js.
- Buat chart melalui factory agar konfigurasi konsisten.
- Hindari membuat chart duplikat ketika filter berubah; destroy instance lama sebelum render ulang.
- Semua grafik harus punya tooltip.
- Format angka dan desimal secara konsisten.
- Satuan harus terlihat.
- Klik elemen grafik dapat memicu filter halaman bila relevan.
- Jangan mengisi nilai kosong dengan nol kecuali makna nol memang benar menurut data.

## Peta
- Gunakan Leaflet.
- Gunakan GeoJSON asli dari file yang dipilih.
- Jangan mengubah geometri atau mengarang koordinat.
- Tambahkan layer control.
- Gunakan popup berdasarkan properti yang tersedia.
- Tampilkan pesan bila GeoJSON terlalu besar atau gagal dimuat.
- Untuk file besar, pertimbangkan penyederhanaan geometri saat proses GIS sebelum upload; jangan melakukan simplifikasi diam-diam di dashboard.
- Basemap harus memiliki atribusi yang sesuai.
- Jangan menampilkan peta seolah-olah memiliki presisi lokasi yang tidak didukung sumber.

---

# 13. Routing dan kompatibilitas Vercel

Gunakan Vite untuk build dan Vercel untuk hosting.

- Build command: `npm run build`
- Output directory: `dist`
- Development command: `npm run dev`

Untuk routing awal, gunakan halaman HTML terpisah seperti sitemap di atas agar mudah dipahami dan kompatibel dengan static hosting. Pastikan `vercel.json` memiliki rewrite yang sesuai bila diperlukan. Hindari bergantung pada server lokal saat aplikasi sudah di-deploy.

Environment variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Buat `.env.example`, jangan commit `.env`.

## 13.1 Setup penyimpanan dokumentasi

1. Buat project Supabase, lalu buka SQL Editor.
2. Jalankan `supabase/migrations/20261121000001_documentation.sql`. Migrasi ini membuat tabel `documentation`, bucket publik `documentation`, dan policy aksesnya.
3. Salin `.env.example` menjadi `.env`, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari Project Settings → API, lalu jalankan ulang `npm run dev`.
4. Untuk Vercel, tambahkan kedua variabel tersebut di Project Settings → Environment Variables lalu redeploy.

Galeri dokumentasi memiliki dua jenis: **Foto sampah** (tanpa keterangan) dan **Foto acak** (keterangan opsional). Jenis dipilih saat mengunggah dan disimpan pada kolom `category`.

Tanpa kredensial Supabase, `npm run dev` otomatis memakai penyimpanan lokal: berkas foto ditulis ke `data/documentation/` dan metadatanya ke `data/documentation/index.json`. Foto tetap ada setelah refresh maupun server dijalankan ulang, tetapi hanya di komputer pengembang — folder ini diabaikan Git dan tidak tersedia pada build statis. Hubungkan Supabase sebelum deploy agar dokumentasi dapat diakses dari perangkat lain.

Pada build statis tanpa Supabase (misalnya Vercel tanpa environment variables), galeri gagal dimuat dan unggahan dinonaktifkan — tidak ada foto yang disimpan ke browser saja.

Policy migrasi mengizinkan anon membaca, mengunggah, dan menghapus foto karena dashboard belum memakai autentikasi. Aktifkan Supabase Auth sebelum dashboard dibuka untuk publik luas.

Jangan menyimpan file upload ke `public/` saat runtime. Folder `public/` hanya untuk aset statis yang sudah menjadi bagian dari build.

---

# 14. Tahapan pengerjaan vibecoding

Kerjakan bertahap. Jangan meminta AI membuat seluruh aplikasi sekaligus dalam satu prompt.

## Fase 1 — Fondasi proyek
- Buat Vite vanilla HTML/CSS/JS.
- Buat struktur folder.
- Buat design tokens dan layout utama.
- Buat sidebar, topbar, breadcrumb, responsive navigation.
- Buat seluruh halaman sebagai kerangka dengan empty state.
- Pastikan semua route/link bekerja.

**Kriteria selesai:** semua halaman dapat dibuka dan desain global konsisten.

## Fase 2 — Visualisasi dengan data lokal
- Buat konfigurasi katalog data.
- Buat parser CSV.
- Buat loader GeoJSON.
- Buat halaman FMD dengan peta dan grafik luas.
- Buat halaman indeks, temporal, dan curah hujan.
- Gunakan file baseline yang benar-benar tersedia.
- Jika file belum tersedia, jangan membuat dummy result; gunakan empty state.

**Kriteria selesai:** file lokal yang valid dapat divisualisasikan tanpa mengubah komponen halaman.

## Fase 3 — Supabase dan autentikasi
- Buat project Supabase.
- Buat tabel dan bucket.
- Terapkan RLS.
- Hubungkan Supabase client.
- Buat login/logout dan proteksi halaman manajemen data.

**Kriteria selesai:** pengguna yang berwenang dapat login dan membaca metadata dataset.

## Fase 4 — Upload dan versioning
- Buat upload CSV, GeoJSON, PNG/JPG.
- Buat preview dan validasi.
- Simpan file ke Storage.
- Simpan metadata ke Database.
- Buat histori versi.
- Buat fitur aktivasi versi.
- Buat audit log.

**Kriteria selesai:** file yang diupload tetap ada setelah refresh, logout/login, dan deployment baru; versi sebelumnya tetap dapat diakses.

## Fase 5 — Integrasi data dinamis
- Buat data resolver untuk memilih baseline atau versi aktif Supabase.
- Hubungkan perubahan versi aktif ke peta/grafik.
- Pastikan grafik dan peta membaca versi yang sama.
- Tambahkan loading/error/empty state.

**Kriteria selesai:** mengaktifkan dataset baru memperbarui visualisasi tanpa mengubah kode.

## Fase 6 — Dokumentasi
- Buat galeri foto.
- Buat upload dokumentasi.
- Buat filter kategori/tanggal.
- Buat metadata caption dan lokasi umum.
- Buat halaman wawancara.

**Kriteria selesai:** dokumentasi dapat ditambahkan melalui dashboard dan tampil di galeri.

## Fase 7 — QA dan deployment
- Uji semua halaman di desktop/mobile.
- Uji file CSV valid/tidak valid.
- Uji GeoJSON valid/tidak valid.
- Uji upload gambar.
- Uji histori dan aktivasi versi.
- Uji RLS dan akses tanpa login.
- Deploy ke Vercel.
- Verifikasi environment variables dan bucket policy.

**Kriteria selesai:** aplikasi berfungsi di URL Vercel, data upload persisten, dan tidak ada secret key di frontend.

---

# 15. Daftar pengujian wajib

- [ ] Navigasi semua halaman berfungsi.
- [ ] Filter enam periode konsisten.
- [ ] Peta FMD dan grafik luas memakai dataset/version yang sama.
- [ ] Klik batang grafik mengubah periode peta.
- [ ] GeoJSON yang tidak valid ditolak dengan pesan yang jelas.
- [ ] CSV dengan kolom tidak sesuai ditolak atau diarahkan ke mapping, bukan ditampilkan secara keliru.
- [ ] Nilai kosong tidak otomatis diubah menjadi nol.
- [ ] File PNG/JPG dapat dipreview sebelum upload.
- [ ] Upload tersimpan setelah browser direfresh.
- [ ] Upload tetap tersedia setelah deployment ulang.
- [ ] Upload baru membuat versi baru, bukan menimpa file lama.
- [ ] Histori menampilkan tanggal dan waktu upload dalam WIB.
- [ ] Versi aktif hanya satu per dataset.
- [ ] Pengguna tanpa hak akses tidak dapat mengupload atau mengubah dataset.
- [ ] Semua grafik mencantumkan satuan dan sumber.
- [ ] Semua peta mencantumkan legenda dan atribusi basemap.
- [ ] Tidak ada angka atau narasi hasil penelitian yang dibuat-buat.
- [ ] Layout responsif.

---

# 16. Prompt induk untuk AI coding assistant

Salin prompt ini saat memulai vibecoding di Visual Studio Code. Lampirkan `README.md` ini sebagai spesifikasi utama.

```text
Bertindaklah sebagai senior frontend engineer dan software architect.
Bangun aplikasi dashboard penelitian Cisadane berdasarkan README.md ini.

ATURAN KERJA:
1. Baca seluruh README.md sebelum menulis kode.
2. Jangan membuat semua fitur sekaligus. Kerjakan per fase dan periksa hasil setiap fase.
3. Pertahankan struktur folder dan pemisahan modul.
4. Gunakan HTML, CSS, JavaScript modular, Vite, Leaflet, Chart.js, PapaParse, dan Supabase.
5. Target deployment adalah Vercel.
6. File baseline lokal dibaca dari public/data/baseline/.
7. File yang diupload melalui dashboard disimpan permanen di Supabase Storage dan metadata/versioning di Supabase Database.
8. Jangan menyimpan upload runtime ke filesystem Vercel.
9. Jangan pernah menimpa versi data lama.
10. Jangan mengarang angka, kolom CSV, koordinat, hasil analisis, atau dokumentasi.
11. Jika struktur file belum diketahui, buat mekanisme preview dan mapping kolom; jangan menebak.
12. Jika data belum tersedia, tampilkan empty state yang profesional.
13. Jaga agar peta FMD dan grafik luas selalu menggunakan versi dataset yang sama.
14. Terapkan autentikasi dan Row Level Security untuk operasi upload/perubahan data.
15. Setelah setiap fase, jelaskan file yang dibuat, cara menjalankan, cara menguji, dan apa yang belum selesai.

MULAI DARI FASE 1 SAJA:
- Periksa struktur folder.
- Siapkan Vite.
- Buat layout global dan seluruh halaman kosong sesuai sitemap.
- Buat navigasi antarhalaman.
- Buat desain responsif profesional.
- Jangan lanjut ke integrasi database sebelum fondasi UI selesai dan saya menyetujuinya.
```

---

# 17. Prompt untuk tahap berikutnya

## Prompt Fase 2 — visualisasi data

```text
Lanjutkan ke Fase 2 sesuai README.md. Periksa file yang benar-benar tersedia di public/data/baseline terlebih dahulu. Buat dataCatalog, csvParser, geojsonLoader, dataValidator, dan dataResolver. Implementasikan halaman Sebaran FMD dengan Leaflet dan grafik luas interaktif yang tersinkron. Jangan menebak nama kolom. Jika format CSV belum cocok, tampilkan preview dan minta mapping kolom. Jangan membuat data dummy yang terlihat seperti hasil penelitian.
```

## Prompt Fase 3–4 — database, upload, dan histori

```text
Lanjutkan integrasi Supabase sesuai README.md. Implementasikan autentikasi, schema database, Storage, RLS, upload CSV/GeoJSON/gambar, preview, metadata, versioning, aktivasi versi, dan audit log. File upload harus persisten di Supabase Storage, bukan filesystem Vercel. Versi lama tidak boleh ditimpa. Jangan menaruh service_role key di frontend.
```

## Prompt Fase 5–6 — data dinamis dan dokumentasi

```text
Hubungkan seluruh halaman visualisasi ke dataResolver agar bisa memakai baseline lokal atau versi aktif dari Supabase. Implementasikan galeri dokumentasi yang mengambil gambar dari Supabase Storage dan metadata dari database. Pastikan upload dokumentasi dapat dilakukan langsung dari dashboard tanpa mengubah kode.
```

## Prompt Fase 7 — deployment dan QA

```text
Lakukan audit aplikasi berdasarkan checklist README.md. Periksa routing Vercel, environment variables, keamanan RLS, persistensi file, histori versi, sinkronisasi peta/grafik, validasi file, responsive layout, dan error state. Perbaiki masalah yang ditemukan dan tulis panduan deployment.
```

---

# 18. Keputusan yang tidak boleh diubah tanpa persetujuan

1. Aplikasi berbentuk multi-halaman, bukan satu dashboard panjang.
2. Peta sebaran FMD dan grafik luasan berada dalam satu halaman yang saling terhubung.
3. Upload CSV, GeoJSON, dan dokumentasi gambar dilakukan dari UI dashboard.
4. File upload disimpan persisten di database/storage, bukan hanya di browser atau folder lokal.
5. Histori upload dipertahankan; versi baru tidak menghapus versi lama.
6. File baseline lokal tetap dapat dipanggil langsung oleh JavaScript.
7. Vercel digunakan untuk hosting frontend.
8. Supabase digunakan untuk database, storage, dan autentikasi.
9. Semua angka dan visualisasi harus bersumber dari data penelitian aktual.
10. Istilah *kandidat FMD* digunakan secara konsisten dan tidak disamakan dengan kepastian sampah plastik.

---

# 19. Hal yang perlu disiapkan sebelum implementasi visualisasi final

- [ ] CSV final jumlah piksel FMD enam periode.
- [ ] CSV final luas kandidat FMD enam periode.
- [ ] GeoJSON kandidat FMD per periode.
- [ ] GeoJSON frekuensi kemunculan, jika sudah final.
- [ ] GeoJSON batas area kajian/AOI.
- [ ] CSV statistik FDI enam periode.
- [ ] Data NDVI dan NDWI yang benar-benar tersedia.
- [ ] CSV/grafik ERA5-Land akumulasi 7 hari dan 30 hari.
- [ ] PNG peta layout final untuk dokumentasi/thumbnail.
- [ ] Foto dokumentasi UAV/lapangan.
- [ ] Dokumentasi wawancara yang boleh ditampilkan.
- [ ] Kamus data berisi nama kolom, satuan, dan definisi.
- [ ] Konfirmasi CRS setiap GeoJSON.
- [ ] Konfirmasi metadata resolusi dan metode perhitungan luas.

**Jangan menunda pembangunan kerangka UI hanya karena semua data belum terkumpul.** Fondasi halaman, navigasi, upload, database, dan histori dapat dibangun lebih dahulu. Visualisasi final dihubungkan ketika file dan kamus datanya sudah tersedia.
