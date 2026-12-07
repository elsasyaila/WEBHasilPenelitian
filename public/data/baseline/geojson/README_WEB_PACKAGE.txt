PAKET WEB CISADANE

Isi file:
- RGB_J17.tif, RGB_O17.tif, RGB_J21.tif, RGB_O21.tif, RGB_J26.tif, RGB_O26.tif
  -> GeoTIFF 3 band hasil formula RGB Natural Color: B04 (Red), B03 (Green), B02 (Blue).

- NDVI_J17.tif ... NDVI_O26.tif
  -> GeoTIFF single-band float32 hasil rumus NDVI = (B08 - B04) / (B08 + B04)

- NDWI_J17.tif ... NDWI_O26.tif
  -> GeoTIFF single-band float32 hasil rumus NDWI = (B03 - B08) / (B03 + B08)

- NDVI_J17.geojson ... NDVI_O26.geojson
  -> GeoJSON klasifikasi untuk tampilan web dengan properti warna.
     Warna NDVI:
     1 #70A800, 2 #D0FF73, 3 #FEFF73, 4 #FF5500, 5 #FE0000

- NDWI_J17.geojson ... NDWI_O26.geojson
  -> GeoJSON klasifikasi untuk tampilan web dengan properti warna.
     Warna NDWI:
     1 #70A800, 2 #FEFF73, 3 #FF5500, 4 #FE0000

Catatan:
- GeoTIFF NDVI/NDWI bersifat numerik dan siap untuk analisis.
- GeoJSON NDVI/NDWI sudah membawa atribut `color`, `label`, dan `class_id` untuk styling di web.
- Semua GeoTIFF mempertahankan CRS sumber (umumnya EPSG:32748).
- Semua GeoJSON dikonversi ke EPSG:4326 agar mudah dipakai pada web map.