#!/usr/bin/env python3
"""Convert the Cisadane AOI shapefile (EPSG:3857) to GeoJSON (EPSG:4326).

Reads SHP/SHX/DBF/PRJ/CPG from public/data/baseline/BatasPenelitian and writes
public/data/baseline/geojson/AOI_Muara_Cisadane.geojson without changing geometry.
"""
import json
import math
import os
import struct

SRC_DIR = "public/data/baseline/BatasPenelitian"
OUT_FILE = "public/data/baseline/geojson/AOI_Muara_Cisadane.geojson"
BASENAME = "AOI_Muara_Cisadane"
RADIUS = 6378137.0

def read_prj():
    with open(os.path.join(SRC_DIR, BASENAME + ".prj"), "r", encoding="utf-8") as f:
        return f.read().strip()

def mercator_to_wgs84(x, y):
    lon = (x / RADIUS) * (180.0 / math.pi)
    lat = (math.pi / 2.0 - 2.0 * math.atan(math.exp(-y / RADIUS))) * (180.0 / math.pi)
    return [lon, lat]

def parse_shp(path):
    with open(path, "rb") as f:
        header = f.read(100)
        file_code = struct.unpack(">i", header[0:4])[0]
        if file_code != 9994:
            raise ValueError(f"Invalid shapefile code: {file_code}")
        shape_type = struct.unpack("<i", header[32:36])[0]
        # Shape type 15 = PolygonZ (ArcGIS Web Mercator).
        if shape_type != 15:
            raise ValueError(f"Unsupported shape type: {shape_type}")

        features_geom = []
        while True:
            rec_header = f.read(8)
            if len(rec_header) == 0:
                break
            if len(rec_header) < 8:
                raise ValueError("Truncated record header")
            _rec_num, content_len_words = struct.unpack(">ii", rec_header)
            content = f.read(content_len_words * 2)
            if len(content) < content_len_words * 2:
                raise ValueError("Truncated record content")

            rec_shape_type = struct.unpack("<i", content[0:4])[0]
            if rec_shape_type == 0:
                features_geom.append(None)
                continue
            if rec_shape_type != 15:
                raise ValueError(f"Unsupported record shape type: {rec_shape_type}")

            off = 4
            _xmin, _ymin, _xmax, _ymax = struct.unpack("<dddd", content[off:off + 32])
            off += 32
            num_parts = struct.unpack("<i", content[off:off + 4])[0]
            off += 4
            num_points = struct.unpack("<i", content[off:off + 4])[0]
            off += 4
            parts = list(struct.unpack(f"<{num_parts}i", content[off:off + 4 * num_parts]))
            off += 4 * num_parts
            flat = struct.unpack(f"<{2 * num_points}d", content[off:off + 16 * num_points])
            off += 16 * num_points
            points = [(flat[i * 2], flat[i * 2 + 1]) for i in range(num_points)]

            # Z array (ignored for 2D GeoJSON, but consumed to keep offsets correct).
            _zmin, _zmax = struct.unpack("<dd", content[off:off + 16])
            off += 16
            _zs = struct.unpack(f"<{num_points}d", content[off:off + 8 * num_points])
            off += 8 * num_points
            # Optional M array.
            remaining = len(content) - off
            if remaining >= 16 + 8 * num_points:
                _mmin, _mmax = struct.unpack("<dd", content[off:off + 16])
                off += 16
                _ms = struct.unpack(f"<{num_points}d", content[off:off + 8 * num_points])
                off += 8 * num_points

            # Build rings from parts.
            rings = []
            for part_index, start in enumerate(parts):
                end = parts[part_index + 1] if part_index + 1 < len(parts) else num_points
                ring = [mercator_to_wgs84(points[i][0], points[i][1]) for i in range(start, end)]
                rings.append(ring)
            # First ring is exterior; the rest are holes (none expected here).
            polygon_coords = [rings[0]] + rings[1:]
            features_geom.append(("Polygon", polygon_coords))

    return features_geom

def parse_shx(path):
    """Read the SHX index to verify record offsets (component is part of SHP)."""
    with open(path, "rb") as f:
        header = f.read(100)
        file_code = struct.unpack(">i", header[0:4])[0]
        if file_code != 9994:
            raise ValueError(f"Invalid SHX code: {file_code}")
        file_length_words = struct.unpack(">i", header[24:28])[0]
        num_records = (file_length_words * 2 - 100) // 8
        offsets = []
        for _ in range(num_records):
            record = f.read(8)
            if len(record) < 8:
                break
            offset_words, content_len_words = struct.unpack(">ii", record)
            offsets.append((offset_words * 2, content_len_words))
    return offsets


def parse_dbf(path):
    with open(path, "rb") as f:
        header = f.read(32)
        num_records = struct.unpack("<I", header[4:8])[0]
        header_len = struct.unpack("<H", header[8:10])[0]
        record_len = struct.unpack("<H", header[10:12])[0]

        # Field descriptors.
        fields = []
        f.seek(32)
        while True:
            desc = f.read(32)
            if not desc or desc[0:1] in (b"\x0d", b"\x00"):
                break
            name = desc[0:11].split(b"\x00")[0].decode("utf-8", "replace").strip()
            ftype = desc[11:12].decode("ascii", "replace")
            length = desc[16]
            decimals = desc[17]
            fields.append({"name": name, "type": ftype, "length": length, "decimals": decimals})

        f.seek(header_len)
        records = []
        for _ in range(num_records):
            record = f.read(record_len)
            if not record or record[0:1] == b"\x2a":
                # deleted record
                records.append(None)
                continue
            offset = 1  # deletion flag
            values = {}
            for field in fields:
                raw = record[offset:offset + field["length"]]
                offset += field["length"]
                text = raw.decode("utf-8", "replace").strip()
                if field["type"] in ("N", "F"):
                    try:
                        values[field["name"]] = float(text) if text else None
                    except ValueError:
                        values[field["name"]] = text
                elif field["type"] == "D":
                    values[field["name"]] = text
                else:
                    values[field["name"]] = text
            records.append(values)
    return fields, records

def main():
    shp_path = os.path.join(SRC_DIR, BASENAME + ".shp")
    shx_path = os.path.join(SRC_DIR, BASENAME + ".shx")
    dbf_path = os.path.join(SRC_DIR, BASENAME + ".dbf")
    prj = read_prj()

    shx_offsets = parse_shx(shx_path)
    geometries = parse_shp(shp_path)
    _fields, records = parse_dbf(dbf_path)

    features = []
    for index, (geom_type, coords) in enumerate(geometries):
        if geom_type is None:
            continue
        props = {}
        if index < len(records) and records[index]:
            props.update(records[index])
        props["name"] = "Area of Interest (AOI) Muara Cisadane"
        props["source_file"] = BASENAME + ".shp"
        props["source_crs"] = "EPSG:3857"
        props["output_crs"] = "EPSG:4326"
        feature = {
            "type": "Feature",
            "properties": props,
            "geometry": {"type": geom_type, "coordinates": coords},
        }
        features.append(feature)

    geojson = {
        "type": "FeatureCollection",
        "name": "AOI_Muara_Cisadane",
        "crs": {
            "type": "name",
            "properties": {"name": "urn:ogc:def:crs:OGC:1.3:CRS84"},
        },
        "metadata": {
            "source_shp": BASENAME + ".shp",
            "source_components": [".shp", ".shx", ".dbf", ".prj", ".cpg"],
            "shx_record_offsets": shx_offsets,
            "source_crs": "EPSG:3857",
            "source_crs_wkt": prj,
            "output_crs": "EPSG:4326",
            "conversion": "Web Mercator (EPSG:3857) to WGS84 (EPSG:4326), geometry unchanged",
        },
        "features": features,
    }

    os.makedirs(os.path.dirname(OUT_FILE), exist_ok=True)
    with open(OUT_FILE, "w", encoding="utf-8") as f:
        json.dump(geojson, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"Wrote {OUT_FILE} ({len(features)} feature(s))")

if __name__ == "__main__":
    main()