#!/usr/bin/env python3
"""
Erzeugt src/werte/europa.ts: die Europakarte mit den Grenzen von 1950.

Quelle: Natural Earth (gemeinfrei, https://www.naturalearthdata.com), heutige Provinzen in 1:10 Mio.,
Flüsse und Seen in 1:50 Mio. Die Provinzen werden hier zu den Regionen und Staaten von 1950 zusammengefasst.

Aufruf:  python3 werkzeug/europa.py <Ordner mit den drei ZIP-Dateien> src/werte/europa.ts
Braucht: pip install pyshp numpy pillow scipy   (nur zum Erzeugen, das Spiel selbst braucht nichts davon)
ZIPs:    ne_10m_admin_1_states_provinces, ne_50m_rivers_lake_centerlines, ne_50m_lakes
"""
import math, re, sys
import numpy as np
import shapefile
from PIL import Image, ImageDraw
from scipy import ndimage

BREITE, HOEHE, FEINHEIT = 204, 161, 4   # Karteneinheiten und Zellen je Einheit
KM = 26.0                               # Kilometer je Einheit
MITTE = (20.0, 52.0)                    # Länge und Breite der Kartenmitte (flächentreue Azimutalprojektion)
LINKS, OBEN = -2600.0, 2300.0           # Kartenrand in km von der Mitte
B, H = BREITE * FEINHEIT, HOEHE * FEINHEIT

# ---------- Staaten und Regionen von 1950 ----------
# Region: Ort der Beschriftung (Länge, Breite) und Provinzen. "XXX" = ganzes Land, "XX-YY" = eine Provinz,
# "XXX:Name" = Teil eines Landes nach Region, "@Süd" und "@Nord" teilen Nordrhein-Westfalen bei 51,15° Nord.
FR = lambda s: ['FR-' + n for n in s.split()]
RU = lambda s: ['RU-' + n for n in s.split()]
UA = lambda s: ['UA-' + n for n in s.split()]
PL = lambda s: ['PL-' + n for n in s.split()]
SE = lambda s: ['SE-' + n for n in s.split()]
REGIONEN = {
  'Rheinland': (7.1, 50.45, ['DE-RP', 'DE-NW@Süd']),
  'Ruhrgebiet': (7.6, 51.75, ['DE-NW@Nord']),
  'Norddeutschland': (9.3, 53.0, ['DE-NI', 'DE-HB', 'DE-HH', 'DE-SH']),
  'Hessen': (9.2, 50.6, ['DE-HE']),
  'Schwaben': (9.1, 48.5, ['DE-BW']),
  'Bayern': (11.7, 48.8, ['DE-BY']),

  'Pariser Becken': (2.4, 48.6, FR('75 77 78 91 92 93 94 95 45 28 60 02 89 10')),
  'Nordfrankreich': (2.7, 50.3, FR('59 62 80 08')),
  'Bretagne': (-1.2, 48.2, FR('22 29 35 56 14 50 61 27 76 44 49 53 72 85')),
  'Lothringen': (6.2, 48.7, FR('54 55 57 88 67 68 51 52 90') + ['DE-SL']),
  'Burgund': (3.6, 47.0, FR('21 58 71 39 25 70 18 36 41 37 03')),
  'Rhône-Alpen': (4.6, 45.4, FR('01 07 15 26 38 42 43 63 69 73 74 48')),
  'Aquitanien': (0.2, 44.6, FR('16 17 19 23 24 33 40 47 64 79 86 87 09 12 31 32 46 65 81 82')),
  'Provence': (5.6, 43.7, FR('04 05 06 13 83 84 30 34 11 66 2A 2B') + ['MCO']),

  'London': (-0.3, 51.35, ['GBR:Greater London', 'GBR:South East']),
  'Ostengland': (0.6, 52.5, ['GBR:East']),
  'Midlands': (-1.6, 52.7, ['GBR:East Midlands', 'GBR:West Midlands']),
  'Nordengland': (-2.0, 54.2, ['GBR:North West', 'GBR:North East', 'GBR:Yorkshire and the Humber', 'IMN']),
  'Wales': (-3.7, 52.2, ['GBR:Wales']),
  'Südwestengland': (-3.2, 50.9, ['GBR:South West', 'GGY', 'JEY']),
  'Schottland': (-4.1, 56.6, ['GBR:Scotland']),
  'Nordirland': (-6.7, 54.6, ['GBR:Northern Ireland']),

  'Moskau': (37.4, 55.6, RU('MOS MOW TUL KLU RYA VLA TVE SMO YAR KOS IVA ORL BRY KRS BEL LIP')),
  'Leningrad': (31.5, 59.4, RU('LEN SPE NGR PSK KR')),
  'Nordrussland': (43.0, 62.6, RU('MUR ARK KO NEN VLG')),
  'Baltikum': (24.6, 57.0, ['LTU', 'LVA', 'EST', 'RU-KGD']),
  'Weißrussland': (27.9, 53.4, ['BLR']),
  'Ukraine': (30.0, 50.0, UA('05 07 18 21 26 30 32 35 46 53 56 59 61 68 71 74 77')),
  'Donbass': (37.0, 48.4, UA('09 12 14 23 63') + RU('ROS')),
  'Schwarzmeerküste': (32.0, 46.8, UA('48 51 65 40 43') + ['MDA']),
  'Wolga': (46.5, 52.0, RU('SAM SAR VGG ULY TA AST KL NIZ CU ME MO PNZ TAM VOR')),
  'Kaukasus': (44.6, 42.9, RU('KDA AD STA KC KB SE IN CE DA') + ['GEO', 'ARM', 'AZE']),
  'Ural': (56.0, 57.2, RU('PER SVE CHE BA UD ORE KIR KGN KHM YAN TYU X01~')),
  'Kasachstan': (52.0, 48.4, ['KAZ', 'UZB', 'TKM']),

  'Warschau': (20.7, 52.1, PL('MZ LD')),
  'Schlesien': (17.5, 50.7, PL('DS OP SL')),
  'Großpolen': (17.0, 52.4, PL('WP LB KP')),
  'Pommern': (16.6, 54.0, PL('PM ZP')),
  'Masuren': (22.2, 53.7, PL('WN PD')),
  'Kleinpolen': (21.6, 50.4, PL('MA SK PK LU')),

  'Serbien': (20.9, 44.0, ['RS-00'] + ['RS-%02d' % i for i in range(8, 25)]),
  'Wojwodina': (20.0, 45.5, ['RS-%02d' % i for i in range(1, 8)]),
  'Kroatien': (16.2, 45.4, ['HRV']),
  'Slowenien': (14.7, 46.1, ['SVN']),
  'Bosnien': (17.8, 44.2, ['BIH']),
  'Mazedonien': (21.2, 41.9, ['MKD', 'KOS', 'MNE']),

  'Wien': (16.0, 48.2, ['AT-9', 'AT-3', 'AT-1']),
  'Oberösterreich': (13.7, 47.95, ['AT-4', 'AT-5']),
  'Steiermark': (14.8, 47.1, ['AT-6', 'AT-2']),
  'Tirol': (11.2, 47.2, ['AT-7', 'AT-8']),

  'Mälaren': (17.4, 59.5, SE('AB C D U')),
  'Westküste': (12.7, 58.1, SE('O N')),
  'Småland': (15.2, 57.0, SE('M K G F H E I')),
  'Bergslagen': (14.5, 60.4, SE('S T W X')),
  'Norrland': (16.6, 63.7, SE('Y Z AC')),
  'Lappland': (20.4, 66.8, SE('BD')),

  'Norwegen': (9.5, 61.3, ['NOR']), 'Finnland': (26.0, 62.6, ['FIN', 'ALD']), 'Dänemark': (9.3, 56.0, ['DNK', 'FRO']), 'Island': (-18.7, 64.9, ['ISL']), 'Irland': (-7.9, 53.2, ['IRL']),
  'Niederlande': (5.6, 52.3, ['NLD']), 'Belgien': (4.6, 50.7, ['BEL']), 'Luxemburg': (6.1, 49.75, ['LUX']), 'Schweiz': (8.1, 46.9, ['CHE', 'LIE']),
  'DDR': (12.7, 52.2, ['DE-BB', 'DE-BE', 'DE-MV', 'DE-SN', 'DE-ST', 'DE-TH']), 'Tschechoslowakei': (16.4, 49.4, ['CZE', 'SVK']), 'Ungarn': (19.4, 47.1, ['HUN']),
  'Rumänien': (25.0, 45.8, ['ROU']), 'Bulgarien': (25.2, 42.7, ['BGR']), 'Albanien': (20.1, 41.0, ['ALB']), 'Griechenland': (22.3, 39.3, ['GRC']),
  'Italien': (12.2, 43.0, ['ITA', 'SMR', 'VAT']), 'Spanien': (-3.7, 40.2, ['ESP', 'AND', 'GIB']), 'Portugal': (-8.0, 39.6, ['PRT']), 'Türkei': (33.0, 39.2, ['TUR']),
  'Zypern': (33.1, 35.0, ['CYP', 'CYN', 'WSB', 'ESB', 'CNM']), 'Marokko': (-5.5, 34.2, ['MAR']), 'Algerien': (3.0, 35.8, ['DZA']), 'Tunesien': (9.6, 35.8, ['TUN']),
  'Syrien': (38.0, 35.6, ['SYR']), 'Irak': (43.0, 35.6, ['IRQ']), 'Iran': (48.0, 36.6, ['IRN']), 'Libanon': (36.0, 34.2, ['LBN']),
}
# Meerengen, die auf dem Raster offen bleiben müssen: Schiffe fahren hindurch.
ENGEN = [
  [(-6.2, 35.95), (-5.6, 35.95), (-5.0, 36.0)],                                             # Gibraltar
  [(25.6, 39.9), (26.2, 40.08), (26.7, 40.4), (27.5, 40.65), (28.8, 40.85), (29.0, 41.05), (29.2, 41.4)],  # Dardanellen und Bosporus
  [(12.4, 56.4), (12.7, 56.0), (12.75, 55.6), (12.7, 55.2)],                                # Öresund
  [(1.0, 50.7), (1.5, 51.0), (2.0, 51.3)],                                                  # Ärmelkanal
  [(36.6, 44.9), (36.6, 45.25), (36.5, 45.6)],                                              # Kertsch
  [(15.55, 37.9), (15.65, 38.3)],                                                           # Messina
]
SEEN = {'Ladoga', 'Onega', 'Vänern', 'Vättern', 'Peipus', 'Saimaa', 'Inarijärvi', 'Inari', 'Balaton', 'Van', 'Urmia', 'Tuz', 'Il’men', 'Ilmen', 'Beloye'}
FLUESSE = {
  'Rhein': r'Rhine|Rhein', 'Donau': r'Danube|Donau|Dunav|Duna\b|Dunaj', 'Elbe': r'Elbe|Labe', 'Oder': r'\bOder|Odra', 'Weichsel': r'Vistula|Wis', 'Dnjepr': r'Dnieper|Dnepr|Dnipro',
  'Don': r'^Don$', 'Wolga': r'Volga', 'Rhône': r'Rh[oô]ne', 'Loire': r'^Loire', 'Seine': r'^Seine', 'Po': r'^Po$', 'Themse': r'Thames', 'Dnjestr': r'Dniester|Nistru|Dnister',
  'Düna': r'Daugava|Western Dvina|Zapadnaya', 'Dwina': r'Northern Dvina|Severnaya Dvina|Sukhona', 'Ebro': r'Ebro', 'Tajo': r'Tagus|Tajo|Tejo', 'Kama': r'^Kama', 'Weser': r'Weser', 'Memel': r'Nemunas|Neman',
  'Theiß': r'Tisza|Tisa', 'Save': r'^Sava', 'Drau': r'Drau|Drava', 'Garonne': r'Garonne', 'Duero': r'Duero|Douro', 'Main': r'^Main$', 'Inn': r'^Inn$', 'Ural': r'^Ural|Zhayyq', 'Petschora': r'Pechora', 'Oka': r'^Oka$',
}


def lage(lon, lat):
  """Längen- und Breitengrad in Karteneinheiten"""
  l, p, l0, p0 = map(math.radians, (lon, lat, *MITTE))
  k = math.sqrt(2 / (1 + math.sin(p0) * math.sin(p) + math.cos(p0) * math.cos(p) * math.cos(l - l0)))
  x = 6371 * k * math.cos(p) * math.sin(l - l0)
  y = 6371 * k * (math.cos(p0) * math.sin(p) - math.sin(p0) * math.cos(p) * math.cos(l - l0))
  return (x - LINKS) / KM, (OBEN - y) / KM


def grad(x, y):
  """Umkehrung von lage(), nur für die Breite gebraucht"""
  x, y = x * KM + LINKS, OBEN - y * KM
  r = math.hypot(x, y) or 1e-9
  c, p0 = 2 * math.asin(min(1, r / (2 * 6371))), math.radians(MITTE[1])
  return math.degrees(math.asin(math.cos(c) * math.sin(p0) + y * math.sin(c) * math.cos(p0) / r))


def ringe(shape):
  t = list(shape.parts) + [len(shape.points)]
  for a, b in zip(t, t[1:]):
    yield shape.points[a:b]


def male(shape):
  """Maske einer Fläche samt Löchern oder None, wenn sie außerhalb liegt"""
  if not shape.points or shape.bbox[2] < -32 or shape.bbox[0] > 80 or shape.bbox[3] < 28 or shape.bbox[1] > 78: return None
  bild = Image.new('L', (B, H), 0); d = ImageDraw.Draw(bild)
  for r in ringe(shape):
    aussen = sum((b[0] - a[0]) * (b[1] + a[1]) for a, b in zip(r, r[1:])) > 0
    q = [tuple(v * FEINHEIT - 0.5 for v in lage(*p[:2])) for p in r]
    if len(q) > 2: d.polygon(q, fill=1 if aussen else 0)
  m = np.array(bild, bool)
  return m if m.any() else None


def duenne(p, fein):
  """Douglas-Peucker"""
  if len(p) < 3: return p
  (ax, ay), (bx, by) = p[0], p[-1]; l = math.hypot(bx - ax, by - ay) or 1e-9
  w = [abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / l for x, y in p[1:-1]]
  i = max(range(len(w)), key=w.__getitem__)
  return [p[0], p[-1]] if w[i] < fein else duenne(p[:i + 2], fein)[:-1] + duenne(p[i + 1:], fein)


def main(ordner, ziel):
  namen = list(REGIONEN)
  wer = {c: i for i, n in enumerate(namen) for c in REGIONEN[n][2]}
  karte = np.full((H, B), -1, np.int16)
  offen, benutzt = set(), set()
  quelle = shapefile.Reader(f'{ordner}/ne_10m_admin_1_states_provinces.zip', encoding='utf-8')
  for s in quelle.iterShapeRecords():
    r = s.record; a3, iso = r['adm0_a3'], r['iso_3166_2']
    teil = f"GBR:{r['geonunit'] if r['geonunit'] != 'England' else r['region']}" if a3 == 'GBR' else ''
    schluessel = next((k for k in (iso, a3, teil) if k in wer or f'{k}@Süd' in wer), None)
    m = male(s.shape)
    if m is None: continue
    if schluessel is None: offen.add(f"{a3} {iso} {r['name']} {teil}"); continue
    if schluessel in wer: karte[m] = wer[schluessel]; benutzt.add(schluessel)
    else:
      ys, xs = np.nonzero(m)
      for y, x in zip(ys, xs): karte[y, x] = wer[f"{schluessel}@{'Süd' if grad(x / FEINHEIT, y / FEINHEIT) < 51.15 else 'Nord'}"]
      benutzt |= {f'{schluessel}@Süd', f'{schluessel}@Nord'}
  print('ohne Region:', sorted(offen)); print('nicht gefunden:', sorted(set(wer) - benutzt))

  for s in shapefile.Reader(f'{ordner}/ne_50m_lakes.zip', encoding='utf-8').iterShapeRecords():
    if s.record['name'] and any(n.lower() in s.record['name'].lower() for n in SEEN):
      m = male(s.shape)
      if m is not None and m.sum() > 6: karte[m] = -2
  bild = Image.fromarray(np.zeros((H, B), np.uint8)); d = ImageDraw.Draw(bild)
  for e in ENGEN: d.line([tuple(v * FEINHEIT for v in lage(*p)) for p in e], fill=1, width=7)
  karte[np.array(bild, bool)] = -1

  # Splitter: winzige Inseln fallen weg, winzige Löcher schließen sich. Wasser ohne Verbindung zum Meer ist ein See.
  land, n = ndimage.label(karte >= 0, np.ones((3, 3)))
  gross = ndimage.sum(np.ones_like(karte), land, range(n + 1))
  karte[(karte >= 0) & (gross[land] < 7)] = -1
  meer, n = ndimage.label(karte == -1)
  haupt = meer[2, 2]
  for i in range(1, n + 1):
    if i == haupt: continue
    m = meer == i
    if m.sum() > 60: karte[m] = -2
    else:
      rand = karte[ndimage.binary_dilation(m) & ~m]; rand = rand[rand >= 0]
      karte[m] = np.bincount(rand).argmax() if len(rand) else -2
  for i in range(len(namen)):
    teile, n = ndimage.label(karte == i)
    print(f'{namen[i]}: {int((karte == i).sum())}', end='; ') if (karte == i).sum() < 260 else None
    for t in range(1, n + 1):
      m = teile == t
      if m.sum() < 7:
        rand = karte[ndimage.binary_dilation(m) & ~m]; karte[m] = np.bincount(rand + 2).argmax() - 2
  print()

  fluesse = []
  for s in shapefile.Reader(f'{ordner}/ne_50m_rivers_lake_centerlines.zip', encoding='utf-8').iterShapeRecords():
    if not s.shape.points: continue
    name = next((k for k, q in FLUESSE.items() if re.search(q, f"{s.record['name'] or ''}") or re.search(q, f"{s.record['name_en'] or ''}")), None)
    if not name: continue
    for r in ringe(s.shape):
      teil, stueck = [], []
      for p in r:
        x, y = lage(*p[:2]) if -32 < p[0] < 80 and 28 < p[1] < 78 else (-1, -1)
        if 0 < x < BREITE and 0 < y < HOEHE and karte[int(y * FEINHEIT), int(x * FEINHEIT)] != -1: stueck.append((x, y))
        elif stueck: teil.append(stueck + ([(x, y)] if x > 0 else [])); stueck = []
      if stueck: teil.append(stueck)
      fluesse += [(name, duenne(t, 0.12)) for t in teil if len(t) > 1 and math.dist(t[0], t[-1]) > 1]
  print('Flüsse:', sorted({f[0] for f in fluesse}), 'fehlen:', sorted(set(FLUESSE) - {f[0] for f in fluesse}))

  flach, laeufe, i = karte.ravel(), [], 0
  grenzen = np.flatnonzero(np.diff(flach)) + 1
  for a, b in zip([0, *grenzen], [*grenzen, len(flach)]):
    w = int(flach[a]) + 2; laeufe.append(chr(65 + w // 26) + chr(65 + w % 26) + np.base_repr(b - a, 36).lower())
  zahl = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
  orte = {n: tuple(zahl(v) for v in lage(*REGIONEN[n][:2])) for n in namen}
  for i, n in enumerate(namen):
    x, y = (float(v) for v in orte[n])
    if karte[int(y * FEINHEIT), int(x * FEINHEIT)] != i: print('Beschriftung liegt nicht in der Region:', n, orte[n])
  with open(ziel, 'w', encoding='utf-8') as f:
    f.write('/**\n * Europakarte mit den Grenzen von 1950. Erzeugt von werkzeug/europa.py, nicht von Hand ändern.\n * Grundlage: Natural Earth, gemeinfrei.\n */\n')
    f.write(f'export const EUROPA = {{\n  breite: {BREITE}, hoehe: {HOEHE},\n  /** Rasterzellen je Einheit. Eine Einheit sind {KM:.0f} km. */\n  feinheit: {FEINHEIT},\n')
    f.write('  /** Regionen in der Reihenfolge ihrer Nummern im Raster, mit dem Ort ihrer Beschriftung */\n  orte: {\n')
    f.write(''.join(f"    '{n}': [{x}, {y}],\n" for n, (x, y) in orte.items()))
    f.write('  } as const satisfies Record<string, readonly [number, number]>,\n')
    f.write('  /** Flussläufe von der Quelle zur Mündung als x, y, x, y … */\n  fluesse: [\n')
    f.write(''.join(f"    ['{n}', [{', '.join(zahl(v) for p in t for v in p)}]],\n" for n, t in fluesse))
    f.write('  ] as readonly (readonly [string, readonly number[]])[],\n')
    f.write("  /** Raster, zeilenweise in Läufen: zwei Großbuchstaben für den Wert (AA = See, AB = Meer, danach die Regionen), dann die Länge zur Basis 36 */\n")
    f.write(f"  zellen: '{''.join(laeufe)}',\n}};\n")
  print(len(laeufe), 'Läufe,', sum(map(len, laeufe)), 'Zeichen')
  return karte


if __name__ == '__main__':
  k = main(sys.argv[1], sys.argv[2])
  if len(sys.argv) > 3:
    rng = np.random.default_rng(4); f = rng.integers(90, 240, (len(REGIONEN) + 2, 3), np.uint8); f[0] = (90, 130, 190); f[1] = (150, 190, 210)
    b = Image.fromarray(f[k + 2]).resize((B * 2, H * 2), 0); d = ImageDraw.Draw(b)
    for n, (lo, la, _) in REGIONEN.items(): x, y = lage(lo, la); d.text((x * FEINHEIT * 2 - 12, y * FEINHEIT * 2 - 5), n, fill=(0, 0, 0)); d.ellipse([x * 8 - 2, y * 8 - 2, x * 8 + 2, y * 8 + 2], fill=(200, 0, 0))
    b.save(sys.argv[3])
