#!/usr/bin/env python3
"""
Erzeugt src/werte/westdeutschland.ts: die Karte der Partie „Westdeutschland 1950“ mit 60 × 60 Feldern.

Quelle: Natural Earth (gemeinfrei, https://www.naturalearthdata.com), heutige Provinzen in 1:10 Mio.,
Rhein, Donau, Elbe, Oder und Seen in 1:50 Mio. Kleinere Flüsse, Berge, Wälder und Vorkommen fehlen dort.
Sie stehen unten als wenige Stützpunkte nach Allgemeinwissen, bewusst grob.

Aufruf:  python3 werkzeug/westdeutschland.py <Ordner mit den ZIP-Dateien> src/werte/westdeutschland.ts [Bild.png]
Braucht: pip install pyshp numpy pillow scipy   (nur zum Erzeugen, das Spiel selbst braucht nichts davon)
ZIPs:    ne_10m_admin_1_states_provinces, ne_50m_rivers_lake_centerlines, ne_50m_lakes
Bricht mit einer Meldung ab und schreibt nichts, wenn die Karte eine Bedingung des Spiels verletzt.
"""
import math, sys
import numpy as np
import shapefile
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

N, FEINHEIT, KM = 60, 12, 15.2      # Felder je Seite, Rasterzellen je Feld, Kilometer je Feld
MITTE = (9.9, 51.1)                 # Länge und Breite der Kartenmitte (flächentreue Azimutalprojektion)
STARTWERT = 1950                    # für das Rauschen an Wald- und Gebirgsrändern
ANTEIL = {'^': 0.085, 'w': 0.21}   # Zielwerte für Gebirge und Wald in Westdeutschland

BEZIRKE = ['Norddeutschland', 'Ruhrgebiet', 'Rheinland', 'Hessen', 'Schwaben', 'Bayern']
# Heutiges Land -> Bezirk. Nordrhein-Westfalen teilt sich wie in europa.py bei 51,15° Nord.
LAENDER = {'DE-NI': 0, 'DE-HB': 0, 'DE-HH': 0, 'DE-SH': 0, 'DE-RP': 2, 'DE-HE': 3, 'DE-BW': 4, 'DE-BY': 5}
TEILUNG = 51.15
NORD, RUHR, RHEINLAND, HESSEN, SCHWABEN, BAYERN = range(6)
MEER, SEE, AUSLAND = -3, -2, -1

# Buchten und Mündungen, die auf dem Raster sonst zulaufen: Linie und Breite in Feldern
BUCHTEN = [
  ([(7.95, 53.85), (8.15, 53.65), (8.25, 53.42)], 0.9),              # Jade
  ([(8.4, 53.85), (8.58, 53.6), (8.5, 53.4)], 0.8),                  # Unterweser
  ([(8.3, 54.05), (8.75, 53.9), (9.1, 53.84), (9.45, 53.68)], 1.4),  # Unterelbe bis Stade
  ([(9.05, 47.72), (9.3, 47.62), (9.72, 47.52)], 1.25),              # Bodensee
]
SEEN = {'Bodensee', 'IJsselmeer'}

# Rhein, Donau, Elbe und Oder kommen aus den Daten. Diese Stützpunkte ergänzen sie, jeweils von der Quelle zur Mündung.
DONAU_AB = 9.4                      # Der Quelllauf westlich davon ist nur ein Bach
# Wo ein Fluss die Grenze ist, gehört er zu keinem Bezirk
GRENZFLUSS = {'Rhein': lambda lon, lat: lat < 48.95, 'Elbe': lambda lon, lat: lon > 10.6, 'Mosel': lambda lon, lat: lon < 6.7, 'Salzach und Inn': lambda lon, lat: True}
STUETZPUNKTE = {
  'Weser': [(9.45, 51.6), (9.45, 51.95), (9.3, 52.15), (8.95, 52.25), (9.05, 52.6), (9.2, 52.85), (8.85, 53.03), (8.55, 53.2), (8.5, 53.4)],
  'Main': [(10.9, 49.93), (10.25, 49.98), (9.95, 49.78), (9.25, 49.75), (8.95, 50.05), (8.65, 50.1), (8.3, 50.0)],
  'Neckar': [(9.35, 48.66), (9.2, 48.95), (9.15, 49.2), (9.0, 49.42), (8.5, 49.5)],
  'Mosel': [(6.1, 48.9), (6.2, 49.2), (6.36, 49.5), (6.65, 49.78), (7.1, 50.0), (7.6, 50.36)],
  'Isar': [(11.5, 47.82), (11.55, 48.1), (11.95, 48.45), (12.5, 48.62), (12.95, 48.8)],
}
AUSLANDSFLUESSE = {
  'Salzach und Inn': [(12.9, 47.25), (13.15, 47.55), (13.05, 47.9), (12.9, 48.2), (13.35, 48.35), (13.5, 48.57)],
  'Maas': [(5.5, 48.9), (4.9, 49.7), (4.87, 50.3), (5.55, 50.62), (5.75, 51.2), (6.05, 51.55), (5.6, 51.78), (4.9, 51.72)],
  'Saale': [(11.75, 50.5), (11.6, 50.95), (11.95, 51.4), (11.9, 51.95)],
  'Moldau': [(14.0, 48.75), (14.4, 49.0), (14.25, 49.6), (14.4, 50.1), (14.48, 50.35)],
}

# Höhenzüge: Höhe, Breite in km, Verlauf. Die höchsten Felder werden Gebirge, die Hänge Wald.
BERGE = {
  'Allgäuer und Bayerische Alpen': (1.8, 19, [(9.9, 47.38), (10.35, 47.38), (10.9, 47.45), (11.4, 47.5), (12.0, 47.6), (12.6, 47.63), (13.0, 47.55)]),
  'Schwarzwald': (1.0, 19, [(7.95, 47.75), (8.1, 48.05), (8.3, 48.45), (8.42, 48.7)]),
  'Schwäbische Alb': (0.92, 13, [(8.75, 48.05), (9.15, 48.3), (9.6, 48.5), (10.1, 48.72)]),
  'Bayerischer Wald': (1.05, 17, [(12.75, 49.25), (13.2, 49.0), (13.6, 48.85), (13.9, 48.65)]),
  'Oberpfälzer Wald': (0.8, 13, [(12.4, 49.85), (12.6, 49.5)]),
  'Fichtelgebirge': (1.1, 14, [(11.8, 50.05), (12.0, 50.0)]),
  'Fränkische Alb': (0.78, 13, [(10.8, 48.87), (11.35, 48.97), (11.65, 49.15), (11.5, 49.6), (11.25, 49.9)]),
  'Odenwald': (0.88, 13, [(8.8, 49.7), (8.95, 49.5)]),
  'Spessart': (0.82, 14, [(9.4, 50.1), (9.45, 49.9)]),
  'Rhön': (1.0, 14, [(9.95, 50.5), (10.05, 50.35)]),
  'Vogelsberg': (0.85, 12, [(9.25, 50.52)]),
  'Taunus': (0.95, 11, [(8.0, 50.15), (8.45, 50.25)]),
  'Westerwald': (0.88, 14, [(7.75, 50.6), (8.1, 50.68)]),
  'Rothaargebirge und Sauerland': (1.05, 17, [(8.2, 50.95), (8.45, 51.18), (8.25, 51.3), (8.65, 51.35)]),
  'Eifel': (1.0, 18, [(6.3, 50.5), (6.55, 50.25), (6.95, 50.35)]),
  'Hunsrück': (0.95, 13, [(6.85, 49.65), (7.15, 49.75), (7.5, 49.92)]),
  'Teutoburger Wald': (0.72, 8, [(7.85, 52.22), (8.4, 52.05), (8.85, 51.88), (8.95, 51.6)]),
  'Weserbergland': (0.8, 12, [(9.2, 52.1), (9.55, 51.95), (9.6, 51.75)]),
  'Harz': (1.5, 15, [(10.25, 51.82), (10.55, 51.78), (11.0, 51.65)]),
  # Ausland
  'Alpen': (2.4, 60, [(7.5, 46.5), (9.0, 46.75), (10.4, 47.0), (11.5, 47.1), (12.8, 47.2), (14.5, 47.3), (16.0, 47.3)]),
  'Vogesen': (1.05, 17, [(6.95, 47.85), (7.1, 48.2), (7.2, 48.6)]),
  'Jura': (1.0, 15, [(6.6, 46.95), (7.3, 47.3), (8.0, 47.42)]),
  'Ardennen': (0.9, 24, [(4.8, 49.95), (5.6, 50.1), (6.1, 50.3)]),
  'Böhmerwald': (1.1, 17, [(12.8, 49.55), (13.3, 49.2), (13.9, 48.9), (14.5, 48.6)]),
  'Thüringer Wald': (1.0, 13, [(10.45, 50.8), (10.8, 50.6), (11.2, 50.45)]),
  'Erzgebirge': (1.05, 15, [(12.4, 50.35), (13.0, 50.5), (13.7, 50.75)]),
  'Riesengebirge': (1.1, 15, [(14.9, 50.85), (15.6, 50.75), (16.3, 50.55)]),
  'Böhmisch-Mährische Höhe': (0.85, 20, [(15.3, 49.2), (15.9, 49.6)]),
}
# Wälder im Flachland und an niedrigen Hügeln, dort entsteht nie Gebirge
WAELDER = {
  'Lüneburger Heide': (0.95, 20, [(9.75, 53.1), (10.1, 52.95), (10.6, 52.75)]),
  'Pfälzerwald': (1.0, 16, [(7.75, 49.45), (7.8, 49.15)]),
  'Reichswald': (1.4, 9, [(11.3, 49.45), (11.25, 49.3)]),
  'Steigerwald und Haßberge': (0.9, 12, [(10.45, 49.75), (10.6, 50.1)]),
  'Frankenwald': (0.95, 12, [(11.4, 50.35), (11.65, 50.3)]),
  'Reinhardswald und Kaufunger Wald': (0.8, 11, [(9.5, 51.5), (9.75, 51.28)]),
  'Bergisches Land': (0.8, 12, [(7.35, 51.2), (7.6, 51.0)]),
  'Schwäbischer Wald': (0.95, 11, [(9.6, 49.0), (9.9, 49.05)]),
  'Ebersberger Forst': (0.8, 9, [(11.95, 48.1), (12.6, 48.05)]),
  'Hohe Mark': (0.8, 8, [(7.05, 51.78)]),
  'Emsland': (0.7, 9, [(7.45, 52.8)]),
  'Holstein': (0.95, 9, [(9.75, 54.1), (10.4, 53.6)]),
  'Schleswig': (1.1, 8, [(9.35, 54.5)]),
  'Oberschwaben': (0.9, 9, [(9.85, 47.9)]),
  'Westliche Wälder und Hallertau': (0.9, 8, [(10.6, 48.3), (10.65, 48.4)]),
  'Dürnbucher Forst': (0.9, 9, [(11.75, 48.72)]),
  # Ausland
  'Veluwe': (0.95, 12, [(5.85, 52.25)]),
  'Mark Brandenburg': (0.9, 22, [(12.7, 52.1), (13.6, 51.9), (14.2, 51.6)]),
  'Schorfheide und Mecklenburg': (0.85, 18, [(12.8, 53.3), (13.6, 53.0)]),
  'Altmark': (0.8, 12, [(11.3, 52.45)]),
  'Lothringen': (0.8, 18, [(5.6, 48.9), (6.3, 48.4)]),
}

# Offene Becken zwischen den Höhen, dort bleibt es Grasland: Stärke, Breite in km, Verlauf
EBENEN = {
  'Wetterau': (0.6, 14, [(8.7, 50.55), (8.9, 50.3)]),
  'Schwalm und Kasseler Becken': (0.6, 13, [(9.25, 50.95), (9.4, 51.25)]),
  'Münsterland': (0.4, 25, [(7.6, 51.95)]),
  'Oberrhein': (0.4, 10, [(8.45, 49.8), (8.45, 49.2), (7.9, 48.4)]),
}

# Vorkommen: Zeichen, Bezirk, Zahl der Felder, Verlauf
VORKOMMEN = {
  'Ruhrrevier': ('k', RUHR, 16, [(6.55, 51.5), (7.1, 51.55), (7.5, 51.57), (8.05, 51.68)]),
  'Aachener Revier': ('k', RHEINLAND, 4, [(6.2, 50.87), (6.4, 50.9)]),
  'Helmstedt': ('k', NORD, 3, [(10.95, 52.2)]),
  'Borken': ('k', HESSEN, 3, [(9.3, 51.05)]),
  'Oberbayern': ('k', BAYERN, 2, [(11.05, 47.8)]),
  'Salzgitter': ('e', NORD, 6, [(10.35, 52.12)]),
  'Siegerland': ('e', RHEINLAND, 4, [(8.0, 50.85)]),
  'Lahn-Dill': ('e', HESSEN, 3, [(8.4, 50.62)]),
  'Oberpfalz': ('e', BAYERN, 3, [(11.85, 49.45)]),
  'Ostalb': ('e', SCHWABEN, 2, [(9.95, 48.75)]),
  'Emsland': ('o', NORD, 3, [(7.15, 52.65)]),
  'Celle': ('o', NORD, 3, [(10.1, 52.65)]),
}
# Was jeder Bezirk mindestens und höchstens hat, prüft pruefe()
MENGEN = {('k', RUHR): (14, 18), ('k', RHEINLAND): (3, 4), ('k', NORD): (2, 3), ('k', HESSEN): (2, 3), ('k', BAYERN): (2, 2),
          ('e', NORD): (5, 6), ('e', RHEINLAND): (4, 4), ('e', HESSEN): (3, 3), ('e', BAYERN): (3, 3), ('e', SCHWABEN): (2, 2), ('o', NORD): (6, 6)}

# Name, Lage und Verschiebung in Feldern (für Mindestabstand und Ufer), Bezirk. Die erste Stadt ist der Regierungssitz.
STAEDTE = [
  ('Bonn', 7.1, 50.73, (-1, 1), RHEINLAND), ('Hamburg', 10.0, 53.55, (0, -1), NORD), ('Bremen', 8.8, 53.08, (0, 0), NORD), ('Hannover', 9.72, 52.37, (0, 0), NORD),
  ('Essen', 7.01, 51.45, (1, 0), RUHR), ('Köln', 6.95, 50.94, (-1, 0), RHEINLAND), ('Frankfurt', 8.68, 50.1, (0, -1), HESSEN), ('Stuttgart', 9.18, 48.78, (-1, 0), SCHWABEN),
  ('Nürnberg', 11.08, 49.45, (0, 0), BAYERN), ('München', 11.57, 48.13, (-1, 0), BAYERN),
]
ABSTAND, WIESE = 3, 22


def lage(lon, lat):
  """Längen- und Breitengrad in Feldern, (0, 0) ist die linke obere Ecke der Karte"""
  l, p, l0, p0 = map(math.radians, (lon, lat, *MITTE))
  k = math.sqrt(2 / (1 + math.sin(p0) * math.sin(p) + math.cos(p0) * math.cos(p) * math.cos(l - l0)))
  x = 6371 * k * math.cos(p) * math.sin(l - l0)
  y = 6371 * k * (math.cos(p0) * math.sin(p) - math.sin(p0) * math.cos(p) * math.cos(l - l0))
  return N / 2 + x / KM, N / 2 - y / KM


def grad(x, y):
  """Umkehrung von lage()"""
  x, y = (x - N / 2) * KM, (N / 2 - y) * KM
  r = math.hypot(x, y) or 1e-9
  c, p0 = 2 * math.asin(r / (2 * 6371)), math.radians(MITTE[1])
  lon = math.atan2(x * math.sin(c), r * math.cos(p0) * math.cos(c) - y * math.sin(p0) * math.sin(c))
  return MITTE[0] + math.degrees(lon), math.degrees(math.asin(math.cos(c) * math.sin(p0) + y * math.sin(c) * math.cos(p0) / r))


def ringe(shape):
  t = list(shape.parts) + [len(shape.points)]
  for a, b in zip(t, t[1:]):
    yield shape.points[a:b]


def male(shape):
  """Feine Maske einer Fläche samt Löchern oder None, wenn sie außerhalb liegt"""
  if not shape.points or shape.bbox[2] < 1 or shape.bbox[0] > 19 or shape.bbox[3] < 45 or shape.bbox[1] > 57: return None
  bild = Image.new('L', (N * FEINHEIT,) * 2, 0); d = ImageDraw.Draw(bild)
  for r in ringe(shape):
    aussen = sum((b[0] - a[0]) * (b[1] + a[1]) for a, b in zip(r, r[1:])) > 0
    q = [tuple(v * FEINHEIT - 0.5 for v in lage(*p[:2])) for p in r]
    if len(q) > 2: d.polygon(q, fill=1 if aussen else 0)
  m = np.array(bild, bool)
  return m if m.any() else None


def anteil(maske):
  """Anteil je Feld aus einer feinen Maske"""
  return maske.reshape(N, FEINHEIT, N, FEINHEIT).mean((1, 3))


def abstandsfeld(punkte):
  """Abstand jeder Feldmitte von einem Linienzug, in Kilometern"""
  y, x = np.mgrid[0:N, 0:N] + 0.5
  q = [lage(*p) for p in punkte]; q = q if len(q) > 1 else q * 2
  weit = np.full((N, N), 1e9)
  for (ax, ay), (bx, by) in zip(q, q[1:]):
    l = (bx - ax) ** 2 + (by - ay) ** 2 or 1
    t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l, 0, 1)
    weit = np.minimum(weit, np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
  return weit * KM


def huegel(zuege):
  return np.max([h * np.exp(-(abstandsfeld(p) / b) ** 2) for h, b, p in zuege.values()], 0)


def rauschen(rng, weich):
  r = ndimage.gaussian_filter(rng.standard_normal((N, N)), weich, mode='wrap')
  return r / r.std()


# ---------- Flüsse ----------

def verkette(teile):
  """Fügt die Teilstücke eines Flusses an ihren nächsten Enden zusammen"""
  teile = [list(t) for t in teile]
  while len(teile) > 1:
    d, i, j, a, b = min((math.dist(teile[i][a], teile[j][b]), i, j, a, b) for i in range(len(teile)) for j in range(i) for a in (0, -1) for b in (0, -1))
    if d > 0.5: break
    p, q = teile[i], teile[j]
    teile = [t for k, t in enumerate(teile) if k not in (i, j)] + [(p if a else p[::-1]) + (q[::-1] if b else q)]
  return max(teile, key=len)


def duenne(p, fein):
  """Douglas-Peucker"""
  if len(p) < 3: return p
  (ax, ay), (bx, by) = p[0], p[-1]; l = math.hypot(bx - ax, by - ay) or 1e-9
  w = [abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / l for x, y in p[1:-1]]
  i = max(range(len(w)), key=w.__getitem__)
  return [p[0], p[-1]] if w[i] < fein else duenne(p[:i + 2], fein)[:-1] + duenne(p[i + 1:], fein)


def felder(punkte):
  """Lauf eines Flusses als Kette von Feldern, ein Feld breit, verbunden über Kanten oder Ecken"""
  p = duenne([lage(*q[:2]) for q in punkte], 0.35); kette = []
  for (ax, ay), (bx, by) in zip(p, p[1:]):
    n = max(1, int(math.hypot(bx - ax, by - ay) * 20))
    for i in range(n + 1):
      f = (math.floor(ax + (bx - ax) * i / n), math.floor(ay + (by - ay) * i / n))
      if f in kette: kette = kette[:kette.index(f) + 1]
      else: kette.append(f)
  i = 0
  while i < len(kette):   # Abkürzen, sobald ein späteres Feld schon angrenzt
    j = max(j for j in range(i, min(len(kette), i + 7)) if nah(kette[i], kette[j]))
    if j > i + 1: del kette[i + 1:j]
    i += 1
  return [f for f in kette if 0 <= f[0] < N and 0 <= f[1] < N]


nah = lambda a, b: max(abs(a[0] - b[0]), abs(a[1] - b[1])) <= 1


def lies_fluesse(ordner):
  teile = {'Rhein': [], 'Donau': [], 'Elbe': [], 'Oder': []}
  art = {'Rhin': 'Rhein', 'Rhine': 'Rhein', 'Waal': 'Rhein'}
  for s in shapefile.Reader(f'{ordner}/ne_50m_rivers_lake_centerlines.zip', encoding='utf-8').iterShapeRecords():
    name = art.get(s.record['name'], s.record['name'])
    if name in teile and s.shape.points: teile[name] += [[p[:2] for p in r] for r in ringe(s.shape)]
  laeufe = {n: verkette(t) for n, t in teile.items()}
  for n, quelle in {'Rhein': (8.75, 46.68), 'Donau': (8.22, 48.05), 'Elbe': (15.58, 50.69), 'Oder': (17.62, 49.74)}.items():
    if math.dist(laeufe[n][0], quelle) > math.dist(laeufe[n][-1], quelle): laeufe[n].reverse()
  laeufe['Donau'] = [p for p in laeufe['Donau'] if p[0] > DONAU_AB]
  laeufe['Elbe'] += [(9.8, 53.55), (9.5, 53.65)]
  return {**laeufe, **STUETZPUNKTE, **AUSLANDSFLUESSE}


def grabe(laeufe, wasser):
  """Name des Flusses je Feld. Nebenflüsse enden, sobald sie einen anderen Fluss berühren, Mündungen am Wasser."""
  fluss = {}
  for name, punkte in laeufe.items():
    kette = felder(punkte); neu = []
    for i, f in enumerate(kette):
      if wasser[f[1], f[0]]:
        if i > len(kette) / 2: break
        continue
      beruehrt = any(nah(f, g) for g in fluss)
      if beruehrt and i < len(kette) / 3: neu = []; continue
      if f not in fluss: neu.append(f)
      if beruehrt: break
    fluss.update({f: name for f in neu})
  return fluss


# ---------- Karte ----------

def lies_gebiete(ordner):
  """Feines Raster (Bezirk, AUSLAND, SEE oder MEER) und die Maske der offen gehaltenen Buchten"""
  karte = np.full((N * FEINHEIT,) * 2, MEER, np.int8)
  for s in shapefile.Reader(f'{ordner}/ne_10m_admin_1_states_provinces.zip', encoding='utf-8').iterShapeRecords():
    m = male(s.shape)
    if m is None: continue
    land = s.record['iso_3166_2']
    if land == 'DE-NW':
      ys, xs = np.nonzero(m)
      for y, x in zip(ys, xs): karte[y, x] = RHEINLAND if grad(x / FEINHEIT, y / FEINHEIT)[1] < TEILUNG else RUHR
    else: karte[m] = LAENDER.get(land, AUSLAND)
  for s in shapefile.Reader(f'{ordner}/ne_50m_lakes.zip', encoding='utf-8').iterShapeRecords():
    if s.record['name'] in SEEN:
      m = male(s.shape)
      if m is not None: karte[m] = SEE
  bild = Image.new('L', karte.shape[::-1], 0); d = ImageDraw.Draw(bild)
  for punkte, breite in BUCHTEN:
    d.line([tuple(v * FEINHEIT for v in lage(*p)) for p in punkte], fill=1, width=round(breite * FEINHEIT), joint='curve')
  m = np.array(bild, bool); y = np.nonzero(m)[0]
  karte[m] = np.where(y > N * FEINHEIT / 2, SEE, MEER)   # Im Süden liegt nur der Bodensee.
  return karte, m


def lege_gebiete(fein, buchten):
  """Bezirk je Feld, AUSLAND, SEE oder MEER. Danach hängt jeder Bezirk zusammen."""
  land = anteil(fein >= AUSLAND)
  teile = np.array([anteil(fein == i) for i in range(6)] + [anteil(fein == AUSLAND)])
  feld = teile.argmax(0); feld[feld == 6] = AUSLAND
  nass = np.where(anteil(fein == SEE) > anteil(fein == MEER), SEE, MEER)
  feld = np.where(land > 0.5, feld, nass)
  # Kleine Inseln fallen weg, dazu alles Deutsche ohne Verbindung zum Festland.
  marken, n = ndimage.label(feld >= AUSLAND)
  for i in range(1, n + 1):
    if (marken == i).sum() < 4: feld[marken == i] = MEER
  # Einzelne Kerben in der Küste schließen sich, Jade, Weser und Elbe bleiben offen.
  kerbe = (feld == MEER) & (anteil(buchten) < 0.3) & (ndimage.convolve((feld >= AUSLAND).astype(int), [[0, 1, 0], [1, 0, 1], [0, 1, 0]], mode='constant') >= 3)
  for y, x in np.argwhere(kerbe): m = np.zeros((N, N), bool); m[y, x] = True; fuelle(feld, m)
  for b in range(6): raeume(feld, feld == b)
  marken, n = ndimage.label(feld < AUSLAND, np.ones((3, 3)))
  for i in range(1, n + 1):
    m = marken == i
    if m.sum() < 3: fuelle(feld, m)
  return feld


def raeume(feld, maske):
  """Behält nur das größte Stück der Maske, der Rest fällt an die Nachbarn"""
  marken, n = ndimage.label(maske)
  for i in sorted(range(1, n + 1), key=lambda i: (marken == i).sum())[:-1]: fuelle(feld, marken == i)


def fuelle(feld, maske):
  rand = feld[ndimage.binary_dilation(maske) & ~maske]; rand = rand[rand >= AUSLAND]
  feld[maske] = np.bincount(rand + 1).argmax() - 1 if len(rand) else MEER


def begehbar(karte, bezirk):
  return (bezirk >= 0) & (karte != '~') & (karte != '^')


def baue(ordner):
  rng = np.random.default_rng(STARTWERT)
  gebiet = lege_gebiete(*lies_gebiete(ordner))
  bezirk = np.where(gebiet >= 0, gebiet, AUSLAND)
  nass, meer = gebiet < AUSLAND, gebiet == MEER
  fluss = grabe(lies_fluesse(ordner), nass)
  for (x, y), name in fluss.items():
    if name in GRENZFLUSS and GRENZFLUSS[name](*grad(x + 0.5, y + 0.5)): bezirk[y, x] = AUSLAND
  for b in range(6): raeume(bezirk, bezirk == b)
  staedte = [(n, math.floor(lage(lo, la)[0]) + dx, math.floor(lage(lo, la)[1]) + dy, b) for n, lo, la, (dx, dy), b in STAEDTE]

  karte = np.full((N, N), '.', '<U1'); karte[nass] = '~'
  karte[~nass & ndimage.binary_dilation(meer)] = ':'
  imfluss = np.zeros((N, N), bool)
  for x, y in fluss: imfluss[y, x] = True
  karte[imfluss] = '='

  y, x = np.mgrid[0:N, 0:N]
  lichtung = np.max([np.exp(-(np.hypot(x - sx, y - sy) / 2.6) ** 2) for _, sx, sy, _ in staedte], 0)
  tal = ndimage.binary_dilation(imfluss)
  berge = huegel(BERGE)
  hoch = berge + 0.13 * rauschen(rng, 0.7) - lichtung - 0.12 * tal
  baeume = np.maximum(berge * 0.95, huegel(WAELDER)) + 0.27 * rauschen(rng, 0.8) + 0.08 * rauschen(rng, 2.5) - 0.9 * lichtung - huegel(EBENEN) - 0.08 * tal
  frei = karte == '.'; deutsch = frei & (bezirk >= 0); flaeche = (bezirk >= 0).sum()
  schwelle = np.sort(hoch[deutsch])[-round(ANTEIL['^'] * flaeche)]
  karte[frei & (hoch >= schwelle)] = '^'
  marken, n = ndimage.label(karte == '^', np.ones((3, 3)))
  for i in range(1, n + 1):
    if (marken == i).sum() < 2: karte[marken == i] = '.'
  frei = karte == '.'
  schwelle = np.sort(baeume[frei & (bezirk >= 0)])[-round(ANTEIL['w'] * flaeche)]
  karte[frei & (baeume >= schwelle)] = 'w'
  # Täler ohne Ausgang wären für den Spieler nicht erreichbar.
  marken, n = ndimage.label(begehbar(karte, bezirk))
  for i in sorted(range(1, n + 1), key=lambda i: (marken == i).sum())[:-1]:
    if (marken == i).sum() < 5: karte[marken == i] = '^'

  schatz = np.full((N, N), ' ', '<U1'); streu = rauschen(rng, 0.6)
  for zeichen, b, zahl, punkte in VORKOMMEN.values():
    wert = abstandsfeld(punkte) / KM + 0.45 * streu
    gut = (bezirk == b) & np.isin(karte, ['.', 'w']) & (schatz == ' ') & (np.min([np.hypot(x - sx, y - sy) for _, sx, sy, _ in staedte], 0) > 1.5)
    dran = gut.copy()
    for _ in range(zahl):
      if not dran.any(): break
      f = np.unravel_index(np.where(dran, wert, 1e9).argmin(), wert.shape); schatz[f] = zeichen
      dran = gut & (schatz == ' ') & ndimage.binary_dilation(schatz == zeichen, np.ones((3, 3)))
  return karte, bezirk, schatz, staedte, fluss


def umkreis(x, y, r):
  return [(a, b) for b in range(max(0, y - r), min(N, y + r + 1)) for a in range(max(0, x - r), min(N, x + r + 1)) if (a - x) ** 2 + (b - y) ** 2 <= r * r + 0.5]


def pruefe(karte, bezirk, schatz, staedte, fluss):
  """Alles, was das Spiel von der Karte verlangt. Gibt die Verstöße als Sätze zurück."""
  fehler = []
  soll = lambda gut, satz: None if gut else fehler.append(satz)
  wir = bezirk >= 0; flaeche = wir.sum(); teil = lambda z: (wir & (karte == z)).sum() / flaeche
  soll(not (wir & (karte == '~')).any(), 'Wasser gehört zu keinem Bezirk')
  soll(not (wir[:2].any() or wir[-2:].any() or wir[:, :2].any() or wir[:, -2:].any()), 'Westdeutschland braucht 2 Felder Rand')
  soll(ndimage.label(wir)[1] == 1, 'Westdeutschland hängt nicht zusammen')
  marken, n = ndimage.label(begehbar(karte, bezirk))
  soll(n == 1, f'{n - 1} Täler sind vom Gebirge eingeschlossen: {[tuple(int(v) for v in np.argwhere(marken == i)[0][::-1]) for i in range(1, n + 1)]}')
  for z, von, bis, name in [('.', 0.58, 0.66, 'Gras'), ('w', 0.18, 0.24, 'Wald'), ('^', 0.06, 0.10, 'Gebirge'), ('=', 0.03, 0.09, 'Fluss')]:
    soll(von <= teil(z) <= bis, f'{name} {teil(z):.1%}, erlaubt sind {von:.0%} bis {bis:.0%}')
  voll = karte == '='
  soll(not (voll[1:, 1:] & voll[:-1, 1:] & voll[1:, :-1] & voll[:-1, :-1]).any(), 'Ein Fluss ist zwei Felder breit')
  for name in sorted(set(fluss.values())):
    m = np.zeros((N, N), bool)
    for (a, b), k in fluss.items(): m[b, a] = k == name
    nass = ndimage.label(m | (karte == '~'), np.ones((3, 3)))[0]
    soll(len(set(nass[m])) == 1, f'{name} ist unterbrochen')
  for i, name in enumerate(BEZIRKE):
    m = bezirk == i
    soll(ndimage.label(m)[1] == 1, f'{name} hängt nicht zusammen')
    for z, zahl in [('.', 20), ('w', 5), ('^', 2)]: soll((m & (karte == z)).sum() >= zahl, f'{name}: zu wenig „{z}“, nur {(m & (karte == z)).sum()}')
    bruch = max(sum(karte[b, a] == '^' for a, b in umkreis(int(x), int(y), 2)) for y, x in np.argwhere(m & np.isin(karte, ['.', 'w'])))
    soll(bruch >= 3, f'{name}: kein guter Platz für einen Steinbruch')
    soll((m & np.isin(schatz, ['k', 'e'])).any(), f'{name} hat weder Kohle noch Erz')
    for z in 'keo':
      von, bis = MENGEN.get((z, i), (0, 0)); zahl = (m & (schatz == z)).sum()
      soll(von <= zahl <= bis, f'{name}: {zahl} Felder „{z}“, erlaubt sind {von} bis {bis}')
  soll(not ((schatz != ' ') & ~(wir & np.isin(karte, ['.', 'w']))).any(), 'Ein Vorkommen liegt im Ausland oder auf unbebaubarem Boden')
  for name, (z, b, zahl, punkte) in VORKOMMEN.items():
    mitte = abstandsfeld(punkte) < 4 * KM
    plaetze = sum(sum(schatz[q, p] == z for p, q in umkreis(int(x), int(y), 2)) >= 2 for y, x in np.argwhere(mitte & wir & np.isin(karte, ['.', 'w'])))
    soll(plaetze >= 4, f'{name}: nur {plaetze} gute Plätze für eine Grube')
  soll([s[0] for s in staedte] == [s[0] for s in STAEDTE], 'Es fehlen Städte')
  for i, (name, x, y, b) in enumerate(staedte):
    soll(karte[y, x] == '.', f'{name} liegt nicht auf Grasland, sondern auf „{karte[y, x]}“')
    soll(bezirk[y, x] == b, f'{name} liegt nicht in {BEZIRKE[b]}')
    soll(schatz[y, x] == ' ', f'{name} liegt auf einem Vorkommen')
    wiese = sum(karte[q, p] == '.' and bezirk[q, p] >= 0 and (p, q) != (x, y) for p, q in umkreis(x, y, 4))
    soll(wiese >= WIESE, f'{name} hat nur {wiese} freie Felder Grasland im Umkreis von 4')
    for andere, p, q, _ in staedte[:i]: soll(math.hypot(x - p, y - q) >= ABSTAND, f'{name} liegt zu nah an {andere}')
  return fehler


def schreibe(ziel, karte, bezirk, schatz, staedte):
  zeilen = lambda f: ''.join(f"    '{''.join(z)}',\n" for z in f)
  with open(ziel, 'w', encoding='utf-8') as d:
    d.write('/**\n * Westdeutschland 1950 auf 60 × 60 Feldern. Erzeugt von werkzeug/westdeutschland.py, nicht von Hand ändern.\n * Grundlage: Natural Earth, gemeinfrei. Kleine Flüsse, Berge, Wälder und Vorkommen sind grob nachgezeichnet.\n */\n')
    d.write(f"export const WESTDEUTSCHLAND = {{\n  /** Kantenlänge eines Felds */\n  kilometer: {KM},\n  /** Reihenfolge = Nummer des Bezirks */\n  bezirke: [{', '.join(repr(b) for b in BEZIRKE)}],\n")
    d.write(f"  /** Zeile 0 liegt im Norden. ~ Meer oder See, = Fluss, : Strand, . Grasland, w Wald, ^ Gebirge */\n  gelaende: [\n{zeilen(karte)}  ] as readonly string[],\n")
    d.write(f"  /** Bezirk 0 bis 5, leer für Ausland und Wasser */\n  bezirk: [\n{zeilen(np.where(bezirk >= 0, bezirk.astype('<U2'), ' '))}  ] as readonly string[],\n")
    d.write(f"  /** k Kohle, e Erz, o Öl */\n  rohstoff: [\n{zeilen(schatz)}  ] as readonly string[],\n")
    d.write('  staedte: [\n' + ''.join(f"    {{ name: '{n}', x: {x}, y: {y}{', sitz: true' if i == 0 else ''} }},\n" for i, (n, x, y, _) in enumerate(staedte)))
    d.write('  ] as readonly { name: string; x: number; y: number; sitz?: true }[],\n} as const;\n')


def male_bild(ziel, karte, bezirk, schatz, staedte, p=20):
  farbe = {'~': (120, 165, 200), '=': (60, 120, 190), ':': (232, 214, 160), '.': (168, 196, 120), 'w': (74, 122, 66), '^': (134, 120, 108)}
  bild = Image.new('RGB', (N * p, N * p)); d = ImageDraw.Draw(bild)
  try: schrift = ImageFont.truetype('DejaVuSans.ttf', 16)
  except OSError: schrift = ImageFont.load_default(16)   # ohne Umlaute
  for y in range(N):
    for x in range(N):
      f = farbe[karte[y, x]]
      if bezirk[y, x] < 0 and karte[y, x] != '~': f = tuple(round(v * 0.55 + 200 * 0.45) for v in f)
      d.rectangle([x * p, y * p, x * p + p - 1, y * p + p - 1], fill=f)
      if schatz[y, x] != ' ':
        d.ellipse([x * p + 3, y * p + 3, x * p + p - 4, y * p + p - 4], fill={'k': (25, 25, 25), 'e': (190, 70, 30), 'o': (110, 40, 130)}[schatz[y, x]])
  for y in range(N - 1):
    for x in range(N - 1):
      if bezirk[y, x] != bezirk[y, x + 1]: d.line([(x + 1) * p, y * p, (x + 1) * p, (y + 1) * p], fill=(150, 20, 20), width=2)
      if bezirk[y, x] != bezirk[y + 1, x]: d.line([x * p, (y + 1) * p, (x + 1) * p, (y + 1) * p], fill=(150, 20, 20), width=2)
  for n, x, y, _ in staedte:
    d.rectangle([x * p + 3, y * p + 3, x * p + p - 4, y * p + p - 4], fill=(255, 255, 255), outline=(0, 0, 0), width=2)
    d.text((x * p + p + 2, y * p - 2), n, fill=(0, 0, 0), font=schrift, stroke_width=3, stroke_fill=(255, 255, 255))
  bild.save(ziel)


def main(ordner, ziel, bild=None):
  karte, bezirk, schatz, staedte, fluss = baue(ordner)
  if bild: male_bild(bild, karte, bezirk, schatz, staedte)
  wir = bezirk >= 0
  print('Felder:', int(wir.sum()), {z: f'{(wir & (karte == z)).sum() / wir.sum():.1%}' for z in '.w^=:'})
  for i, b in enumerate(BEZIRKE): print(f'{b}: {int((bezirk == i).sum())}', {z: int(((bezirk == i) & (karte == z)).sum()) for z in '.w^=:'}, {z: int(((bezirk == i) & (schatz == z)).sum()) for z in 'keo'})
  print('Flüsse:', {n: int(sum(bezirk[y, x] >= 0 for (x, y), k in fluss.items() if k == n)) for n in dict.fromkeys(fluss.values())})
  for n, x, y, _ in staedte: print(n, (x, y), 'Wiese', sum(karte[q, p] == '.' and wir[q, p] and (p, q) != (x, y) for p, q in umkreis(x, y, 4)))
  fehler = pruefe(karte, bezirk, schatz, staedte, fluss)
  if fehler: sys.exit('Karte nicht geschrieben:\n- ' + '\n- '.join(fehler))
  schreibe(ziel, karte, bezirk, schatz, staedte)
  print('geschrieben:', ziel)


if __name__ == '__main__':
  if len(sys.argv) < 3: sys.exit(__doc__)
  main(*sys.argv[1:4])
