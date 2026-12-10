#!/usr/bin/env python3
"""
Baut die Berlin-Karte aus echten OpenStreetMap-Daten.

Eingabe:  berlin-latest.osm.pbf (Geofabrik)
Ausgabe:  public/osm/tiles/<ix>_<iz>.json   (500 m x 500 m Kacheln, Detail)
          src/data/osm/overview.json         (Bezirke, Hauptstraßen, große Gewässer/Grünflächen)

Maßstab: 1 Welteinheit = 1 Meter. Projektion: lokale equirektangulare Projektion
um LAT0/LON0 (identisch zu src/data/berlinMapGeo.js -> geoToWorld).
x = Osten, z = Süden (Three.js: -z ist Norden).

Aufruf (Python mit osmium + shapely):
  python tools/build_osm.py /pfad/zu/berlin-latest.osm.pbf
Daten: (c) OpenStreetMap-Mitwirkende, ODbL.
"""
import json
import math
import os
import sys
from collections import defaultdict

import numpy as np
import osmium
import shapely
from shapely import wkb
from shapely.geometry import box, Polygon, MultiPolygon, LineString, MultiLineString, GeometryCollection

LAT0 = 52.515
LON0 = 13.40
PHI = math.radians(LAT0)
M_PER_DEG_LAT = 111132.92 - 559.82 * math.cos(2 * PHI) + 1.175 * math.cos(4 * PHI)
M_PER_DEG_LON = 111412.84 * math.cos(PHI) - 93.5 * math.cos(3 * PHI)
TILE = 500.0

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TILE_DIR = os.path.join(ROOT, 'public', 'osm', 'tiles')
OVERVIEW = os.path.join(ROOT, 'src', 'data', 'osm', 'overview.json')

DISTRICT_IDS = {
    'Mitte': 'mitte',
    'Friedrichshain-Kreuzberg': 'friedrichshain_kreuzberg',
    'Neukölln': 'neukoelln',
    'Charlottenburg-Wilmersdorf': 'charlottenburg_wilmersdorf',
    'Tempelhof-Schöneberg': 'tempelhof_schoeneberg',
    'Pankow': 'pankow',
    'Lichtenberg': 'lichtenberg',
    'Reinickendorf': 'reinickendorf',
    'Spandau': 'spandau',
    'Steglitz-Zehlendorf': 'steglitz_zehlendorf',
    'Treptow-Köpenick': 'treptow_koepenick',
    'Marzahn-Hellersdorf': 'marzahn_hellersdorf',
}

# Straßenklassen: code, Standardbreite in Metern (Fahrbahn), motorisiert
ROAD_CLASSES = {
    'motorway': (0, 22.0, True), 'motorway_link': (0, 8.0, True),
    'trunk': (1, 18.0, True), 'trunk_link': (1, 7.0, True),
    'primary': (2, 16.0, True), 'primary_link': (2, 7.0, True),
    'secondary': (3, 13.0, True), 'secondary_link': (3, 6.0, True),
    'tertiary': (4, 10.0, True), 'tertiary_link': (4, 6.0, True),
    'residential': (5, 7.5, True), 'unclassified': (5, 7.0, True),
    'living_street': (6, 5.5, True), 'service': (6, 4.0, True),
    'pedestrian': (7, 6.0, False), 'footway': (8, 2.2, False),
    'path': (8, 2.0, False), 'cycleway': (8, 2.0, False), 'steps': (8, 2.0, False),
    'track': (8, 3.0, False), 'bridleway': (8, 2.0, False),
}
OVERVIEW_ROAD_MAX_CLASS = 4  # motorway .. tertiary

RAIL_TYPES = {'rail': 0, 'light_rail': 1, 'subway': 2, 'tram': 3}

WATER_TAGS = {('natural', 'water'), ('waterway', 'riverbank'), ('landuse', 'reservoir'),
              ('landuse', 'basin'), ('waterway', 'dock')}
GREEN_TAGS = {
    ('leisure', 'park'): 0, ('leisure', 'garden'): 0, ('leisure', 'playground'): 0,
    ('leisure', 'pitch'): 3, ('leisure', 'sports_centre'): 3, ('leisure', 'golf_course'): 0,
    ('landuse', 'grass'): 0, ('landuse', 'meadow'): 0, ('landuse', 'village_green'): 0,
    ('landuse', 'recreation_ground'): 0, ('landuse', 'cemetery'): 2, ('landuse', 'allotments'): 2,
    ('landuse', 'forest'): 1, ('natural', 'wood'): 1, ('natural', 'scrub'): 1,
    ('natural', 'heath'): 0, ('natural', 'grassland'): 0, ('landuse', 'farmland'): 4,
    ('amenity', 'grave_yard'): 2, ('aeroway', 'aerodrome'): 5,
}

SMALL_BUILDINGS = {'garage', 'garages', 'shed', 'carport', 'hut', 'kiosk', 'roof', 'cabin',
                   'container', 'toilets', 'bunker', 'greenhouse', 'transformer_tower'}
HOUSE_BUILDINGS = {'house', 'detached', 'semidetached_house', 'terrace', 'bungalow', 'farm',
                   'static_caravan', 'villa'}
HALL_BUILDINGS = {'industrial', 'warehouse', 'retail', 'supermarket', 'commercial', 'hangar',
                  'manufacture', 'service', 'sports_hall', 'train_station', 'parking'}
# Farbklassen (im Client auf Fassadenfarben abgebildet)
BTYPE = {'residential': 0, 'apartments': 0, 'yes': 0, 'house': 1, 'detached': 1,
         'semidetached_house': 1, 'terrace': 1, 'commercial': 2, 'office': 2, 'retail': 2,
         'industrial': 3, 'warehouse': 3, 'church': 4, 'cathedral': 4, 'chapel': 4,
         'public': 5, 'government': 5, 'school': 5, 'university': 5, 'hospital': 5,
         'civic': 5, 'train_station': 5, 'garage': 6, 'garages': 6, 'shed': 6}

wkbfab = osmium.geom.WKBFactory()


def project_arr(arr):
    out = np.empty_like(arr)
    out[:, 0] = (arr[:, 0] - LON0) * M_PER_DEG_LON
    out[:, 1] = -(arr[:, 1] - LAT0) * M_PER_DEG_LAT
    return out


def to_world(geom):
    return shapely.transform(geom, project_arr)


def parse_float(v):
    if v is None:
        return None
    try:
        s = v.replace(',', '.').strip().split(' ')[0].rstrip('m')
        return float(s)
    except Exception:
        return None


def tile_of(x, z):
    return int(math.floor(x / TILE)), int(math.floor(z / TILE))


def tile_box(ix, iz):
    return box(ix * TILE, iz * TILE, (ix + 1) * TILE, (iz + 1) * TILE)


def ring_dm(coords, ox, oz):
    """Ring/Linie -> flache Liste in Dezimetern relativ zum Kachelursprung (ohne Doppelendpunkt)."""
    pts = list(coords)
    if len(pts) > 1 and pts[0] == pts[-1]:
        pts = pts[:-1]
    flat = []
    for x, z in pts:
        flat.append(int(round((x - ox) * 10)))
        flat.append(int(round((z - oz) * 10)))
    return flat


def polys_of(geom):
    if geom.is_empty:
        return []
    if isinstance(geom, Polygon):
        return [geom]
    if isinstance(geom, (MultiPolygon, GeometryCollection)):
        out = []
        for g in geom.geoms:
            out.extend(polys_of(g))
        return out
    return []


def lines_of(geom):
    if geom.is_empty:
        return []
    if isinstance(geom, LineString):
        return [geom]
    if isinstance(geom, (MultiLineString, GeometryCollection)):
        out = []
        for g in geom.geoms:
            out.extend(lines_of(g))
        return out
    return []


class Tiles:
    def __init__(self):
        self.t = defaultdict(lambda: {'b': [], 'r': [], 'w': [], 'g': [], 'l': [], 'n': [], 't': [], '_names': {}})

    def get(self, ix, iz):
        return self.t[(ix, iz)]

    def name_idx(self, tile, name):
        if not name:
            return -1
        idx = tile['_names'].get(name)
        if idx is None:
            idx = len(tile['n'])
            tile['n'].append(name)
            tile['_names'][name] = idx
        return idx


tiles = Tiles()
overview = {'districts': {}, 'roads': [], 'water': [], 'green': [], 'rail': [], 'berlin': None}
stats = defaultdict(int)


def add_polygon_clipped(kind, geom, extra, simplify_tol):
    """Fläche (Wasser/Grün) auf Kacheln zuschneiden."""
    geom = geom.simplify(simplify_tol, preserve_topology=True)
    if geom.is_empty:
        return
    minx, minz, maxx, maxz = geom.bounds
    ix0, iz0 = tile_of(minx, minz)
    ix1, iz1 = tile_of(maxx, maxz)
    single = ix0 == ix1 and iz0 == iz1
    prepared = None
    for ix in range(ix0, ix1 + 1):
        for iz in range(iz0, iz1 + 1):
            if single:
                part = geom
            else:
                if prepared is None:
                    shapely.prepare(geom)
                    prepared = True
                tb = tile_box(ix, iz)
                if not geom.intersects(tb):
                    continue
                try:
                    part = geom.intersection(tb)
                except Exception:
                    part = geom.buffer(0).intersection(tb)
            ox, oz = ix * TILE, iz * TILE
            for p in polys_of(part):
                if p.area < 4:
                    continue
                rings = [ring_dm(p.exterior.coords, ox, oz)] + [ring_dm(r.coords, ox, oz) for r in p.interiors if len(r.coords) > 3]
                rec = rings if extra is None else [extra, rings]
                tiles.get(ix, iz)[kind].append(rec)


def add_line_split(kind, line, make_rec):
    """Linie (Straße/Bahn) an Kachelgrenzen anhand der Segmentmitte aufteilen."""
    coords = list(line.coords)
    if len(coords) < 2:
        return
    chunks = []
    cur_tile = None
    cur = []
    for i in range(len(coords) - 1):
        a, b = coords[i], coords[i + 1]
        t = tile_of((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if t != cur_tile:
            if cur:
                chunks.append((cur_tile, cur))
            cur_tile = t
            cur = [a]
        cur.append(b)
    if cur:
        chunks.append((cur_tile, cur))
    for (ix, iz), pts in chunks:
        tile = tiles.get(ix, iz)
        tile[kind].append(make_rec(tile, ring_dm_line(pts, ix * TILE, iz * TILE)))


def ring_dm_line(pts, ox, oz):
    flat = []
    for x, z in pts:
        flat.append(int(round((x - ox) * 10)))
        flat.append(int(round((z - oz) * 10)))
    return flat


ROOF_SHAPES = {'flat': 0, 'gabled': 1, 'hipped': 2, 'pyramidal': 3, 'skillion': 4, 'dome': 5,
               'mansard': 6, 'half-hipped': 2, 'gambrel': 6, 'onion': 5, 'round': 1}
MATERIALS = {'brick': 1, 'glass': 2, 'concrete': 3, 'plaster': 4, 'stone': 5, 'sandstone': 5,
             'wood': 6, 'metal': 7, 'steel': 7, 'clinker': 1}


def building_extras(tags):
    ex = {}
    lv = parse_float(tags.get('building:levels'))
    if lv is not None and 0 < lv < 100:
        ex['lv'] = lv
    for k, key in (('building:colour', 'c'), ('roof:colour', 'rc')):
        v = tags.get(k)
        if v:
            ex[key] = v.strip().lower()
    rs = tags.get('roof:shape')
    if rs in ROOF_SHAPES:
        ex['rs'] = ROOF_SHAPES[rs]
    rh = parse_float(tags.get('roof:height'))
    if rh is not None and 0 < rh < 30:
        ex['rh'] = rh
    m = tags.get('building:material') or tags.get('building:facade:material')
    if m in MATERIALS:
        ex['m'] = MATERIALS[m]
    sd = tags.get('start_date') or tags.get('construction_date')
    if sd:
        try:
            y = int(str(sd).strip()[:4])
            if 1200 < y < 2100:
                ex['y'] = y
        except Exception:
            pass
    return ex


def building_height(tags):
    btype = tags.get('building', 'yes')
    h = parse_float(tags.get('height'))
    levels = parse_float(tags.get('building:levels'))
    roof_levels = parse_float(tags.get('roof:levels')) or 0
    min_h = parse_float(tags.get('min_height'))
    min_level = parse_float(tags.get('building:min_level'))
    if h is None:
        if levels is not None:
            h = levels * 3.2 + roof_levels * 2.0 + (1.0 if levels >= 2 else 0.3)
        elif btype in SMALL_BUILDINGS:
            h = 3.0
        elif btype in HOUSE_BUILDINGS:
            h = 8.0
        elif btype in HALL_BUILDINGS:
            h = 9.0
        elif btype in ('church', 'cathedral'):
            h = 22.0
        else:
            h = 14.0
    h = max(2.5, min(h, 400.0))
    if min_h is None and min_level is not None:
        min_h = min_level * 3.2
    min_h = max(0.0, min_h or 0.0)
    if min_h >= h - 1:
        min_h = 0.0
    return h, min_h, BTYPE.get(btype, 0)


class Handler(osmium.SimpleHandler):
    def area(self, a):
        tags = a.tags
        try:
            if 'building' in tags and tags.get('building') not in ('no', 'construction', 'demolished'):
                self.building(a, tags)
                return
            if tags.get('boundary') == 'administrative' and tags.get('admin_level') in ('4', '9'):
                self.boundary(a, tags)
                return
            water = any((k, tags.get(k)) in WATER_TAGS for k in ('natural', 'waterway', 'landuse'))
            if water:
                geom = to_world(wkb.loads(wkbfab.create_multipolygon(a), hex=True))
                if not geom.is_valid:
                    geom = geom.buffer(0)
                add_polygon_clipped('w', geom, None, 1.0)
                if geom.area > 4000:
                    overview['water'].append(geom)
                stats['water'] += 1
                return
            for k in ('leisure', 'landuse', 'natural', 'amenity', 'aeroway'):
                v = tags.get(k)
                if v is not None and (k, v) in GREEN_TAGS:
                    kind = GREEN_TAGS[(k, v)]
                    geom = to_world(wkb.loads(wkbfab.create_multipolygon(a), hex=True))
                    if not geom.is_valid:
                        geom = geom.buffer(0)
                    add_polygon_clipped('g', geom, kind, 1.0)
                    if geom.area > 40000 and kind != 5:
                        overview['green'].append((kind, geom))
                    stats['green'] += 1
                    return
        except Exception as e:  # defekte Geometrien überspringen
            stats['area_err'] += 1

    def building(self, a, tags):
        geom = to_world(wkb.loads(wkbfab.create_multipolygon(a), hex=True))
        h, min_h, btype = building_height(tags)
        for p in polys_of(geom):
            if p.area < 6:
                continue
            p = p.simplify(0.25, preserve_topology=True)
            if p.is_empty or not isinstance(p, Polygon):
                continue
            c = p.representative_point()
            ix, iz = tile_of(c.x, c.y)
            ox, oz = ix * TILE, iz * TILE
            rings = [ring_dm(p.exterior.coords, ox, oz)] + [ring_dm(r.coords, ox, oz) for r in p.interiors if len(r.coords) > 3]
            rec = [round(h, 1), round(min_h, 1), btype, rings]
            ex = building_extras(tags)
            if ex:
                rec.append(ex)
            tiles.get(ix, iz)['b'].append(rec)
            stats['buildings'] += 1

    def boundary(self, a, tags):
        name = tags.get('name')
        geom = to_world(wkb.loads(wkbfab.create_multipolygon(a), hex=True))
        if tags.get('admin_level') == '4' and name == 'Berlin':
            overview['berlin'] = geom
            return
        did = DISTRICT_IDS.get(name)
        if did:
            overview['districts'][did] = geom

    def node(self, n):
        if n.tags.get('natural') != 'tree':
            return
        x = (n.location.lon - LON0) * M_PER_DEG_LON
        z = -(n.location.lat - LAT0) * M_PER_DEG_LAT
        ix, iz = tile_of(x, z)
        th = parse_float(n.tags.get('height'))
        th = int(round(th)) if th and 2 < th < 45 else 0
        tiles.get(ix, iz)['t'].extend([int(round((x - ix * TILE) * 10)), int(round((z - iz * TILE) * 10)), th])
        stats['trees'] += 1

    def way(self, w):
        tags = w.tags
        hw = tags.get('highway')
        rw = tags.get('railway')
        if hw is None and rw is None:
            return
        if tags.get('area') == 'yes':
            return
        if tags.get('tunnel') in ('yes', 'building_passage', 'culvert') or tags.get('location') == 'underground':
            tunnel = True
        else:
            tunnel = False
        try:
            if hw in ROAD_CLASSES:
                if tunnel:
                    return
                code, default_w, motor = ROAD_CLASSES[hw]
                width = parse_float(tags.get('width'))
                lanes = parse_float(tags.get('lanes'))
                if width is None or width > 60 or width < 1:
                    width = lanes * 3.25 if (lanes and code <= 6) else default_w
                    if lanes and code <= 6 and tags.get('oneway') != 'yes' and lanes == 1:
                        width = max(width, 5.5)
                width = max(width, default_w * 0.6)
                line = to_world(wkb.loads(wkbfab.create_linestring(w), hex=True))
                name = tags.get('name')
                bridge = 1 if tags.get('bridge') not in (None, 'no') else 0
                add_line_split('r', line, lambda tile, flat: [code, tiles.name_idx(tile, name), round(width, 1), bridge, flat])
                if code <= OVERVIEW_ROAD_MAX_CLASS and not hw.endswith('_link'):
                    overview['roads'].append((code, name, line))
                stats['roads'] += 1
            elif rw in RAIL_TYPES and tags.get('service') is None:
                if tunnel:
                    return
                line = to_world(wkb.loads(wkbfab.create_linestring(w), hex=True))
                rt = RAIL_TYPES[rw]
                elevated = 1 if tags.get('bridge') not in (None, 'no') or tags.get('layer') in ('1', '2') else 0
                add_line_split('l', line, lambda tile, flat: [rt, elevated, flat])
                if rt <= 2:
                    overview['rail'].append((rt, line))
                stats['rail'] += 1
        except Exception:
            stats['way_err'] += 1


def world_flat(coords, prec=1):
    out = []
    pts = list(coords)
    if len(pts) > 1 and pts[0] == pts[-1]:
        pts = pts[:-1]
    for x, z in pts:
        out.append(round(x, prec))
        out.append(round(z, prec))
    return out


def poly_records(geom, tol, min_area):
    recs = []
    g = geom.simplify(tol, preserve_topology=True)
    for p in polys_of(g):
        if p.area < min_area:
            continue
        rings = [world_flat(p.exterior.coords, 0)] + [world_flat(r.coords, 0) for r in p.interiors if Polygon(r).area > min_area]
        recs.append(rings)
    return recs


def main():
    pbf = sys.argv[1]
    h = Handler()
    print('Lese', pbf, '...', flush=True)
    h.apply_file(pbf, locations=True, idx='flex_mem')
    print(dict(stats), flush=True)

    # Berlin-Grenze: nur Kacheln innerhalb (mit Rand) behalten
    berlin = overview['berlin']
    if berlin is None:
        berlin = shapely.union_all(list(overview['districts'].values()))
    berlin_buf = berlin.buffer(400)
    shapely.prepare(berlin_buf)

    os.makedirs(TILE_DIR, exist_ok=True)
    for f in os.listdir(TILE_DIR):
        os.remove(os.path.join(TILE_DIR, f))
    keys = []
    total = 0
    for (ix, iz), t in tiles.t.items():
        if not berlin_buf.intersects(tile_box(ix, iz)):
            continue
        if not (t['b'] or t['r'] or t['w'] or t['g'] or t['l'] or t['t']):
            continue
        del t['_names']
        data = json.dumps(t, separators=(',', ':'), ensure_ascii=False)
        with open(os.path.join(TILE_DIR, f'{ix}_{iz}.json'), 'w', encoding='utf-8') as fh:
            fh.write(data)
        total += len(data)
        keys.append(f'{ix}_{iz}')
    print(f'{len(keys)} Kacheln, {total / 1e6:.1f} MB', flush=True)

    # Übersicht
    out = {'tile': TILE, 'lat0': LAT0, 'lon0': LON0, 'tiles': sorted(keys), 'districts': {}}
    for did, geom in overview['districts'].items():
        polys = poly_records(geom, 12, 50000)
        out['districts'][did] = polys
    out['berlin'] = poly_records(berlin, 25, 1e6)

    roads = []
    for code, name, line in overview['roads']:
        if not berlin_buf.intersects(line):
            continue
        s = line.simplify(4)
        roads.append([code, world_flat(s.coords, 0)])
    out['roads'] = roads

    water = []
    for g in overview['water']:
        if not berlin_buf.intersects(g):
            continue
        water.extend(poly_records(g, 6, 3000))
    out['water'] = water

    green = []
    for kind, g in overview['green']:
        if not berlin_buf.intersects(g):
            continue
        for rec in poly_records(g, 10, 30000):
            green.append([kind, rec])
    out['green'] = green

    rail = []
    for rt, line in overview['rail']:
        if not berlin_buf.intersects(line):
            continue
        rail.append([rt, world_flat(line.simplify(6).coords, 0)])
    out['rail'] = rail

    os.makedirs(os.path.dirname(OVERVIEW), exist_ok=True)
    data = json.dumps(out, separators=(',', ':'), ensure_ascii=False)
    with open(OVERVIEW, 'w', encoding='utf-8') as fh:
        fh.write(data)
    print(f'Übersicht: {len(data) / 1e6:.2f} MB, Bezirke: {sorted(out["districts"].keys())}')


if __name__ == '__main__':
    main()
