/**
 * Halaman Metodologi: konten statis, penanda bagian aktif saat digulir,
 * penyelarasan judul dokumen, smooth scroll, dan peta batas AOI.
 */

import '../../main.js';
import '../../css/pages/methodology.css';

import L from 'leaflet';
import { createBaseMap, fitToLayer } from '../../js/maps/mapFactory.js';
import { loadAoiGeoJson, AOI_STYLE } from '../../js/data/aoiData.js';
import { createLegend } from '../../js/maps/mapLegend.js';

const links = [...document.querySelectorAll('.toc a')];
const sections = links
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);

if ('IntersectionObserver' in window && sections.length) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => {
          const isActive = link.getAttribute('href') === `#${entry.target.id}`;
          link.classList.toggle('is-active', isActive);
          if (isActive) link.style.color = '';
        });
      });
    },
    { rootMargin: '-20% 0px -70% 0px', threshold: 0 },
  );

  sections.forEach((section) => observer.observe(section));
}

// Smooth scroll untuk tautan internal (termasuk daftar isi dan tombol)
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (event) => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', anchor.getAttribute('href'));
  });
});

// Peta batas Area of Interest (AOI) dari GeoJSON hasil konversi Shapefile.
const studyAreaMapEl = document.getElementById('study-area-map');
let studyAreaMap = null;

if (studyAreaMapEl) {
  studyAreaMap = createBaseMap(studyAreaMapEl);

  loadAoiGeoJson().then((result) => {
    if (!studyAreaMap || result.status !== 'ready' || !result.geojson?.features?.length) {
      return;
    }

    const aoiLayer = L.geoJSON(result.geojson, {
      style: () => AOI_STYLE,
      onEachFeature: (feature, layer) => {
        const props = feature.properties ?? {};
        layer.bindPopup(
          `<strong>Area of Interest (AOI)</strong><br />Muara Cisadane` +
            (props.Shape_Area ? `<br />Luas (m²): ${Number(props.Shape_Area).toLocaleString('id-ID')}` : ''),
        );
      },
    }).addTo(studyAreaMap);

    const legend = createLegend(
      [{ label: 'Area of Interest (AOI)', color: '#F2A541' }],
      { title: 'Legenda' },
    );
    legend.addTo(studyAreaMap);

    fitToLayer(studyAreaMap, aoiLayer);
  });

  window.addEventListener('resize', () => studyAreaMap?.invalidateSize());
}


const stageDetails = {};
stageDetails[1] = {
  html: `<h3>01. Persiapan</h3>
  <h4>Kegiatan</h4>
  <ul><li>Studi literatur.</li><li>Penentuan Area of Interest (AOI).</li><li>Pengumpulan data penelitian.</li><li>Penyusunan pedoman wawancara.</li><li>Pemeriksaan kelengkapan dan karakteristik data.</li></ul>
  <h4>Data yang dikumpulkan</h4>
  <ul><li>Citra Sentinel-2 Level-2A.</li><li>Batas wilayah penelitian.</li><li>Data curah hujan ERA5-Land.</li><li>Data UAV berupa ortomosaik dan DEM.</li><li>Data wawancara.</li><li>Dokumentasi lapangan.</li><li>Literatur ilmiah.</li></ul>
  <h4>Luaran</h4><p>Data penelitian yang siap digunakan untuk tahap pengolahan dan analisis.</p>`
};
stageDetails[2] = {
  html: `<h3>02. Pra-pengolahan Citra Sentinel-2</h3>
  <h4>Kegiatan</h4>
  <ul><li>Pemeriksaan reflektansi permukaan.</li><li>Pemeriksaan metadata citra.</li><li>Pemotongan citra berdasarkan AOI.</li><li>Penyesuaian dan penyelarasan resolusi raster.</li><li>Penyelarasan ukuran piksel dan posisi kisi.</li><li>Masking daratan, awan, dan bayangan awan.</li><li>Pemisahan piksel valid dan tidak teramati.</li></ul>
  <h4>Parameter</h4>
  <ul><li>Citra Sentinel-2 Level-2A.</li><li>Resolusi analisis 20 meter.</li><li>Sistem koordinat WGS 84 / UTM Zona 48S.</li><li>Scene Classification Layer (SCL).</li></ul>
  <h4>Luaran</h4><p>Citra Sentinel-2 yang telah diproses dan siap digunakan dalam perhitungan indeks spektral.</p>`
};

stageDetails[3] = {
  html: `<h3>03. Perhitungan Indeks Spektral</h3>
  <h4>Kegiatan</h4>
  <p>Perhitungan tiga indeks spektral menggunakan Raster Calculator pada ArcGIS Pro.</p>
  <ul><li>Floating Debris Index (FDI) sebagai indeks utama identifikasi anomali spektral material terapung.</li><li>Normalized Difference Vegetation Index (NDVI) sebagai indeks pendukung karakteristik vegetasi.</li><li>Normalized Difference Water Index (NDWI) sebagai indeks pendukung interpretasi badan air dan batas perairan.</li></ul>
  <h4>Luaran</h4><p>Raster FDI, NDVI, dan NDWI untuk masing-masing periode pengamatan.</p>`
};
stageDetails[4] = {
  html: `<h3>04. Klasifikasi dan Identifikasi Sebaran FMD</h3>
  <h4>Kegiatan</h4>
  <ul><li>Penerapan ambang batas operasional FDI &gt; 0,10.</li><li>Pemilihan piksel perairan yang memenuhi persyaratan kualitas pengamatan.</li><li>Identifikasi piksel yang memenuhi kriteria kandidat FMD.</li><li>Pembedaan piksel kandidat, piksel valid yang tidak memenuhi ambang, dan piksel tidak valid atau tidak teramati.</li></ul>
  <h4>Luaran</h4><p>Peta identifikasi dan klasifikasi kandidat Floating Marine Debris (FMD) untuk enam periode pengamatan.</p>
  <div class="note">Hasil identifikasi merupakan kandidat berdasarkan anomali spektral dan bukan konfirmasi jenis material secara langsung.</div>`
};

stageDetails[5] = {
  html: `<h3>05. Pemeriksaan Visual Menggunakan UAV</h3>
  <h4>Kegiatan</h4>
  <ul><li>Interpretasi ortomosaik.</li><li>Pengamatan kondisi permukaan kawasan muara.</li><li>Pengamatan karakteristik vegetasi.</li><li>Pengamatan batas daratan dan perairan.</li><li>Interpretasi Digital Elevation Model (DEM).</li><li>Pengamatan variasi ketinggian wilayah penelitian.</li></ul>
  <h4>Luaran</h4><p>Informasi visual mengenai kondisi fisik kawasan Muara Cisadane.</p>
  <div class="note">Data UAV digunakan sebagai referensi visual kondisi fisik wilayah dan bukan sebagai validasi langsung hasil identifikasi FMD pada seluruh periode Sentinel-2.</div>`
};
stageDetails[6] = {
  html: `<h3>06. Analisis Spasial-Temporal</h3>
  <h4>Kegiatan</h4>
  <p>Analisis dilakukan terhadap hasil klasifikasi enam periode pengamatan, meliputi:</p>
  <ol><li>Distribusi spasial kandidat FMD.</li><li>Perhitungan luas nominal kandidat FMD.</li><li>Analisis perubahan luas nominal antarperiode.</li><li>Analisis frekuensi kemunculan kandidat FMD pada lokasi piksel yang sama.</li></ol>
  <h4>Luaran</h4>
  <ul><li>Peta distribusi kandidat FMD.</li><li>Tabel luas nominal.</li><li>Grafik perubahan luas.</li><li>Peta frekuensi kemunculan.</li></ul>`
};

stageDetails[7] = {
  html: `<h3>07. Analisis Curah Hujan</h3>
  <h4>Kegiatan</h4>
  <ul><li>Pengolahan data curah hujan ERA5-Land.</li><li>Perhitungan akumulasi curah hujan 7 hari sebelum pengambilan citra.</li><li>Perhitungan akumulasi curah hujan 30 hari sebelum pengambilan citra.</li><li>Perbandingan kondisi curah hujan pada enam periode pengamatan.</li></ul>
  <h4>Luaran</h4><p>Informasi kondisi curah hujan sebagai data pendukung interpretasi lingkungan.</p>
  <div class="note">Data curah hujan tidak digunakan untuk membuktikan hubungan sebab-akibat terhadap perubahan distribusi kandidat FMD.</div>`
};
stageDetails[8] = {
  html: `<h3>08. Analisis Data Wawancara</h3>
  <h4>Kegiatan</h4>
  <ul><li>Transkripsi hasil wawancara.</li><li>Membaca dan memahami data wawancara secara menyeluruh.</li><li>Pengodean pernyataan yang relevan.</li><li>Pengelompokan kode berdasarkan tema.</li><li>Interpretasi berdasarkan pengalaman dan perspektif informan.</li><li>Penyusunan uraian deskriptif dan kutipan yang relevan.</li></ul>
  <h4>Tema yang dianalisis</h4>
  <ul><li>Keberadaan dan transportasi sampah.</li><li>Kondisi sosial-ekonomi.</li><li>Perubahan lingkungan pesisir.</li><li>Keterlibatan masyarakat.</li><li>Pengelolaan sampah.</li></ul>
  <h4>Informan</h4>
  <ul><li>3 masyarakat pesisir.</li><li>2 nelayan.</li><li>2 perwakilan UPTD Bendung Cisadane.</li></ul>
  <h4>Luaran</h4><p>Temuan kualitatif mengenai perspektif sosial-lingkungan di Muara Cisadane.</p>`
};

stageDetails[9] = {
  html: `<h3>09. Integrasi Hasil Penelitian</h3>
  <h4>Kegiatan</h4>
  <p>Menggabungkan dan membandingkan hasil pendekatan kuantitatif dan kualitatif.</p>
  <h4>Komponen integrasi</h4>
  <ul><li>Distribusi spasial kandidat FMD dengan persepsi lokasi keberadaan sampah.</li><li>Perubahan luas nominal dengan pengalaman masyarakat mengenai kondisi sampah.</li><li>Pola kemunculan kandidat FMD dengan persepsi mengenai lokasi penumpukan sampah.</li></ul>
  <h4>Luaran</h4><p>Interpretasi terpadu mengenai dinamika spasial-temporal kandidat FMD dengan mempertimbangkan perspektif sosial-lingkungan.</p>
  <div class="note">Integrasi dilakukan secara deskriptif dan tidak digunakan untuk membuktikan hubungan sebab-akibat.</div>`
};
stageDetails[10] = {
  html: `<h3>10. Penyajian Hasil melalui Dashboard</h3>
  <h4>Kegiatan</h4>
  <p>Penyajian hasil pengolahan dan analisis melalui dashboard sistem informasi geospasial berbasis web.</p>
  <h4>Teknologi</h4>
  <ul><li>HTML.</li><li>CSS.</li><li>JavaScript.</li><li>Leaflet.js.</li><li>GeoJSON.</li></ul>
  <h4>Dashboard memiliki enam modul sesuai Tabel 3.10 skripsi</h4>
  <ol><li>Overview.</li><li>Sebaran FMD.</li><li>Indeks Spektral.</li><li>Analisis Temporal.</li><li>Curah Hujan ERA5-Land.</li><li>Dokumentasi Penelitian.</li></ol>
  <h4>Luaran</h4><p>Dashboard sistem informasi geospasial yang menyajikan hasil penelitian secara interaktif.</p>
  <p>Setelah penyajian hasil, penelitian dilanjutkan dengan penyusunan kesimpulan dan rekomendasi.</p>`
};

const flowDetailHost = document.querySelector('[data-flow-detail]');
const flowStages = [...document.querySelectorAll('.flow-stage')];

function renderStageDetail(stageId) {
  if (!flowDetailHost) return;
  const detail = stageDetails[stageId];
  if (!detail) return;
  flowDetailHost.innerHTML = detail.html;
  flowStages.forEach((button) => {
    const isActive = button.dataset.stage === String(stageId);
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-expanded', String(isActive));
  });
}

flowStages.forEach((button) => {
  button.addEventListener('click', () => {
    renderStageDetail(button.dataset.stage);
  });
});

if (flowStages.length) {
  renderStageDetail(flowStages[0].dataset.stage);
}
