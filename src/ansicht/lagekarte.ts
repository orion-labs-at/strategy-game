import { ganzeProzent, GELAENDE, ROHSTOFF, STILLISTE, type GebaeudeTyp, type Karte, type Stadtstil, type Uebersicht } from '../schnittstelle';
import { fertigerStil } from './bauten';
import { aeussere, AUSLAND, gebieteVon, innere, MEER, schriftplaetze, zieheLinien, zieheUmriss, type Gebiete } from './grenzen';
import type { Kamera, Punkt } from './kamera';
import { freierPlatz, type Kasten } from './schilder';
import { laune, launenfarbe, LAUNEN, maleStimmung, zeichneGesicht } from './stimmungsbild';

const FARBE: Record<number, string> = {
  [GELAENDE.wasser]: '#7fa9b0', [GELAENDE.fluss]: '#6b9caa', [GELAENDE.strand]: '#e8d8ae',
  [GELAENDE.gras]: '#d9d3a6', [GELAENDE.wald]: '#a9b87c', [GELAENDE.gebirge]: '#b9ab93',
};
const VORKOMMENFARBE: Record<number, string> = { [ROHSTOFF.erz]: '#b0492a', [ROHSTOFF.oel]: '#6a3d7a', [ROHSTOFF.kohle]: '#1f2426' };
const ZEICHEN: Partial<Record<GebaeudeTyp, string>> = {
  sitz: 'R', wohnhaus: 'W', bauernhof: 'B', holzfaeller: 'H', steinbruch: 'S', erzmine: 'E', oelfoerderung: 'Ö', stahlwerk: 'St', fabrik: 'F', kraftwerk: 'K', flusskraftwerk: 'Fk', lagerhaus: 'L', vorposten: 'V',
  stadtkern: 'R', ruine: 'x', muehle: 'M', baeckerei: 'Bä', viehhof: 'Vh', schlachthof: 'Sh', zeche: 'Z',
};

/** Entschiedene Städte haben eine eigene Form, damit sie auch ohne Farbe auffallen: Fläche, Schrift, Rand, Wort in der Legende */
const STADTFORM: Record<Stadtstil, readonly [string, string, string, string]> = { alt: ['#b0452c', '#fff', '#f4ecd8', 'altes Stadtbild'], neu: ['#eef0ea', '#1d2422', '#1d2422', 'neues Stadtbild'] };
/** Giebelhaus oder zwei Blöcke mit flachem Dach, Mitte im Nullpunkt, etwa 2 breit */
function stadtform(stil: Stadtstil): Path2D {
  const p = new Path2D(), punkte = stil === 'alt' ? [[-1, 0.95], [-1, -0.15], [0, -1.2], [1, -0.15], [1, 0.95]] : [[-1.05, 0.95], [-1.05, -1.15], [-0.05, -1.15], [-0.05, -0.55], [1.05, -0.55], [1.05, 0.95]];
  punkte.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y));
  p.closePath();
  return p;
}

const SCHRIFT = 'Bahnschrift, "DIN Alternate", "Arial Narrow", Arial, sans-serif';

/**
 * Flache Karte wie auf Papier. Klein in der Ecke, mit M groß über das ganze Bild.
 * Sie dreht sich mit der Kamera, damit oben immer oben ist.
 */
export class Lagekarte {
  gross = false;
  private readonly c: CanvasRenderingContext2D;
  private readonly papier = document.createElement('canvas');
  private stand = '';
  private plaetze: Punkt[][] = [];
  /** Westdeutschland ist hochkant und wird deshalb weniger gestaucht als die alte Karte. */
  private stauch = 0.62;

  constructor(readonly leinwand: HTMLCanvasElement, private readonly kamera: Kamera) { this.c = leinwand.getContext('2d')!; }

  /** Neue oder geladene Partie: Zwei Stände können denselben Kartenstand tragen und doch verschiedene Wege haben. */
  vergiss(): void { this.stand = ''; }

  private male(karte: Karte, lage: Uebersicht, p: number, stimmung: boolean): void {
    const n = karte.breite, l = this.papier, { nr: staat, farbe, bezirke } = lage.staat, land = karte.staedte.length > 0;
    l.width = l.height = n * p;
    const c = l.getContext('2d')!, px = (v: number) => (v + 0.5) * p;
    const gebiete = gebieteVon(karte, staat);
    this.plaetze = land ? schriftplaetze(karte) : [];
    if (land) this.maleLand(c, karte, gebiete, staat, bezirke, stimmung, px, p);
    else for (let f = 0; f < n * n; f++) {
      const x = (f % n) * p, y = Math.floor(f / n) * p, g = karte.gelaende[f];
      c.fillStyle = FARBE[g]; c.fillRect(x, y, p, p);
      if (g === GELAENDE.wald) this.baeume(c, x, y, p); else if (g === GELAENDE.gebirge) this.zacken(c, x, y, p);
      if (karte.besitz[f] === staat) { c.globalAlpha = 0.2; c.fillStyle = farbe; c.fillRect(x, y, p, p); c.globalAlpha = 1; }
      if (karte.weg[f]) { c.fillStyle = '#8a6a3f'; c.fillRect(x + p * 0.22, y + p * 0.22, p * 0.56, p * 0.56); }
      this.vorkommen(c, karte, f, x, y, p);
    }
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(58, 44, 32, 0.75)'; c.lineWidth = Math.max(0.8, p * 0.1); c.stroke(zieheLinien(innere(gebiete), px));
    c.strokeStyle = farbe; c.lineWidth = Math.max(1.5, p * 0.2); c.stroke(zieheLinien(aeussere(gebiete), px));
  }

  /** Westdeutschland mit weichen Küsten: Flächen aus den Umrissen, Flüsse und Straßen als Linien */
  private maleLand(c: CanvasRenderingContext2D, karte: Karte, gebiete: Gebiete, staat: number, bezirke: Uebersicht['staat']['bezirke'], stimmung: boolean, px: (v: number) => number, p: number): void {
    const n = karte.breite, g = karte.gelaende, eigen = [...gebiete.umrisse].filter(([nr]) => nr >= 0).flatMap(([, u]) => u);
    const kette = (da: (f: number) => boolean) => {
      const l = new Path2D(), ort = (f: number) => [px(f % n), px(Math.floor(f / n))] as const;
      for (let f = 0; f < n * n; f++) if (da(f)) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
        const x = f % n + dx, y = Math.floor(f / n) + dy, t = y * n + x;
        // Schräg nur, wo es keinen geraden Weg gibt. Sonst entstehen kleine Dreiecke.
        if (x < 0 || x >= n || y >= n || !da(t) || (dx && dy && (da(f + dx) || da(f + dy * n)))) continue;
        l.moveTo(...ort(f)); l.lineTo(...ort(t));
      }
      return l;
    };
    c.lineCap = c.lineJoin = 'round';
    c.fillStyle = FARBE[GELAENDE.wasser]; c.fillRect(0, 0, n * p, n * p);
    c.fillStyle = '#d6cfba'; c.fill(zieheUmriss(gebiete.umrisse.get(AUSLAND) ?? [], px), 'evenodd');
    // Küste, damit sich Land und Meer auch ohne Farbe trennen
    c.strokeStyle = 'rgba(62, 92, 98, 0.55)'; c.lineWidth = Math.max(0.7, p * 0.09); c.stroke(zieheLinien(gebiete.zuege.filter(z => (z.links === MEER) !== (z.rechts === MEER) && Math.min(z.links, z.rechts) > -9), px));
    if (stimmung) maleStimmung(c, gebiete, bezirke, px, p);
    else {
      c.save();
      c.fillStyle = FARBE[GELAENDE.gras]; c.fill(zieheUmriss(eigen, px), 'evenodd'); c.clip(zieheUmriss(eigen, px), 'evenodd');
      for (const art of [GELAENDE.strand, GELAENDE.wald, GELAENDE.gebirge]) { c.fillStyle = c.strokeStyle = FARBE[art]; c.lineWidth = p * 0.95; c.stroke(kette(f => g[f] === art)); g.forEach((a, f) => { if (a === art) { c.beginPath(); c.arc(px(f % n), px(Math.floor(f / n)), p * 0.6, 0, 7); c.fill(); } }); }
      if (this.gross) g.forEach((a, f) => { const x = (f % n) * p, y = Math.floor(f / n) * p; if (a === GELAENDE.wald) this.baeume(c, x, y, p); else if (a === GELAENDE.gebirge) this.zacken(c, x, y, p); });
      c.restore();
    }
    const nass = (f: number) => g[f] === GELAENDE.fluss;
    c.strokeStyle = '#a9b9b6'; c.lineWidth = p * 0.4; c.stroke(kette(nass));
    c.save(); c.clip(zieheUmriss(eigen, px), 'evenodd'); c.strokeStyle = '#5d92a3'; c.lineWidth = p * 0.56; c.stroke(kette(nass)); c.restore();
    const strasse = new Set([...karte.strasse, ...karte.staedte.map(s => s.feld)]);
    if (!stimmung) {
      c.strokeStyle = 'rgba(138, 106, 63, 0.75)'; c.lineWidth = p * 0.16; c.stroke(kette(f => !!karte.weg[f] || strasse.has(f)));
      karte.rohstoff.forEach((r, f) => { if (r && karte.besitz[f] === staat) this.vorkommen(c, karte, f, (f % n) * p, Math.floor(f / n) * p, p); });
    }
    c.strokeStyle = '#7d5c33'; c.lineWidth = p * 0.32; c.stroke(kette(f => strasse.has(f)));
  }

  private baeume(c: CanvasRenderingContext2D, x: number, y: number, p: number): void { if (!this.gross) return; c.fillStyle = '#74895a'; for (const [a, b] of [[0.3, 0.35], [0.7, 0.7]]) { c.beginPath(); c.arc(x + a * p, y + b * p, p * 0.17, 0, 7); c.fill(); } }
  private zacken(c: CanvasRenderingContext2D, x: number, y: number, p: number): void { if (!this.gross) return; c.strokeStyle = '#7d705c'; c.lineWidth = p * 0.09; c.beginPath(); c.moveTo(x + p * 0.15, y + p * 0.8); c.lineTo(x + p * 0.5, y + p * 0.2); c.lineTo(x + p * 0.85, y + p * 0.8); c.stroke(); }
  private vorkommen(c: CanvasRenderingContext2D, karte: Karte, f: number, x: number, y: number, p: number): void { if (!karte.rohstoff[f] || karte.bebaut[f]) return; c.fillStyle = VORKOMMENFARBE[karte.rohstoff[f]]; c.beginPath(); c.arc(x + p / 2, y + p / 2, p * 0.32, 0, 7); c.fill(); }

  /** `stimmung` färbt die Bezirke wie die Kartenebene im 3D-Bild. */
  zeichne(karte: Karte, lage: Uebersicht, stimmung = false): void {
    const { c, leinwand: l, gross } = this, dichte = Math.min(2, window.devicePixelRatio || 1), land = karte.staedte.length > 0;
    const w = gross ? window.innerWidth : 196, h = gross ? window.innerHeight : 140, n = karte.breite;
    this.stauch = land ? 0.86 : 0.62;
    if (l.width !== Math.round(w * dichte) || l.height !== Math.round(h * dichte)) { l.width = Math.round(w * dichte); l.height = Math.round(h * dichte); l.style.width = `${w}px`; l.style.height = `${h}px`; }
    const stand = `${lage.startwert}:${karte.stand}:${gross}:${stimmung ? lage.staat.bezirke.map(b => ganzeProzent(b.zustimmung)).join() : ''}`;
    if (stand !== this.stand) { this.stand = stand; this.male(karte, lage, gross ? 16 : 6, stimmung); }
    c.setTransform(dichte, 0, 0, dichte, 0, 0);
    c.fillStyle = gross ? 'rgba(20, 31, 31, 0.97)' : '#1c2b2a';
    c.fillRect(0, 0, w, h);
    this.lage(w, h, n);
    c.imageSmoothingEnabled = gross || land;
    c.drawImage(this.papier, -0.5, -0.5, n, n);
    c.strokeStyle = '#101918'; c.lineWidth = 0.5; c.strokeRect(-0.5, -0.5, n, n);

    const klein = land && !gross;
    // Städte zuletzt, damit kein Betrieb ihre Form verdeckt
    const istKern = (g: { typ: GebaeudeTyp }) => g.typ === 'sitz' || g.typ === 'stadtkern';
    for (const g of [...lage.gebaeude.filter(g => !istKern(g)), ...lage.gebaeude.filter(istKern)]) {
      const kern = istKern(g), stil = kern ? fertigerStil(g) : null;
      // Auf der kleinen Karte zählen nur Städte und Stellen, an denen etwas nicht läuft.
      if ((klein || stimmung) && !kern && (stimmung || g.lage.art !== 'problem' || g.bau)) continue;
      if (stil) { this.stadt(g.x, g.y, stil, gross ? 1.05 : 1.75, g.typ === 'sitz' ? '★' : 'R'); continue; }
      const r = gross ? 0.62 : 1;
      c.fillStyle = g.bau || (g.stil?.bau ?? null) !== null ? '#e6b93a' : g.lage.art === 'problem' ? '#b8372d' : g.typ === 'sitz' ? lage.staat.farbe : g.typ === 'ruine' ? '#8d8273' : '#2b2a24';
      c.beginPath(); c.arc(g.x, g.y, kern && (land || g.typ === 'sitz') ? r * 1.35 : r, 0, 7); c.fill();
      if (klein && kern) { c.strokeStyle = '#f4ecd8'; c.lineWidth = 0.45; c.stroke(); }
      if (gross) {
        c.save(); c.translate(g.x, g.y); c.rotate(-this.winkel); c.scale(1, 1 / this.stauch);
        c.fillStyle = g.bau || (g.stil?.bau ?? null) !== null ? '#2b2a24' : '#fff'; c.font = `700 ${kern ? 1 : 0.72}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(ZEICHEN[g.typ] ?? '', 0, 0.04); c.restore();
      }
    }
    if (gross) {
      c.setTransform(dichte, 0, 0, dichte, 0, 0);
      if (land) this.namen(karte, lage, w, h, stimmung);
      this.legende(w, h, stimmung, land, land && lage.gebaeude.some(g => istKern(g) && fertigerStil(g)));
      return;
    }
    const a = this.kamera.ausschnitt();
    c.strokeStyle = '#fff'; c.lineWidth = 0.75;
    c.beginPath(); a.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.stroke();
  }

  /** Eine Stadt mit Gesicht. Die Form steht aufrecht, auch wenn die Karte gedreht liegt. */
  private stadt(x: number, y: number, stil: Stadtstil, r: number, zeichen: string): void {
    const c = this.c, [flaeche, schrift, rand] = STADTFORM[stil], form = stadtform(stil);
    c.save(); c.translate(x, y); c.rotate(-this.winkel); c.scale(r, r / this.stauch);
    c.lineJoin = 'round'; c.strokeStyle = rand; c.lineWidth = 0.42; c.stroke(form);
    c.fillStyle = flaeche; c.fill(form);
    if (this.gross) { c.fillStyle = schrift; c.font = '700 1.05px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(zeichen, 0, stil === 'alt' ? 0.28 : 0.24); }
    c.restore();
  }

  /** Städte und Bezirke beschriften, in der Stimmungsebene mit Gesicht und Prozent */
  private namen(karte: Karte, lage: Uebersicht, w: number, h: number, stimmung: boolean): void {
    const c = this.c, n = karte.breite, m = this.masse(w, h, n), s = Math.sin(this.winkel), k = Math.cos(this.winkel), belegt: Kasten[] = [];
    const ort = (x: number, y: number): Punkt => { const a = x - (n - 1) / 2, b = y - (n - 1) / 2; return { x: w / 2 + (a * k - b * s) * m, y: h / 2 + (a * s + b * k) * m * this.stauch }; };
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    // Städte mit Gesicht sind größer gezeichnet als offene.
    const gesicht = new Set(lage.gebaeude.filter(g => g.typ !== 'wohnhaus' && fertigerStil(g)).map(g => g.feld)), rand = (t: { feld: number }) => gesicht.has(t.feld) ? 1.4 : 1.05;
    for (const t of karte.staedte) belegt.push({ ...ort(t.x, t.y), w: m * (rand(t) * 2 - 0.2), h: m * (rand(t) * 2 - 0.3) });
    for (const t of [...karte.staedte]) {
      const p = ort(t.x, t.y), r = m * rand(t);
      c.font = `700 ${t.sitz ? 16 : 15}px ${SCHRIFT}`;
      const b = c.measureText(t.name).width + 8, q = freierPlatz(b, 19, [{ x: p.x, y: p.y - r - 9 }, { x: p.x, y: p.y + r + 10 }, { x: p.x + r - m * 0.05 + b / 2, y: p.y }, { x: p.x - r + m * 0.05 - b / 2, y: p.y }], belegt).kasten;
      belegt.push(q);
      c.lineWidth = 4.5; c.strokeStyle = 'rgba(246, 239, 220, 0.94)'; c.strokeText(t.name, q.x, q.y); c.fillStyle = '#1d1e1a'; c.fillText(t.name, q.x, q.y);
    }
    // Bezirksnamen lassen auch die Betriebe frei, wenn es geht.
    if (!stimmung) for (const g of lage.gebaeude) belegt.push({ ...ort(g.x, g.y), w: m * 1.2, h: m * 1.1 });
    lage.staat.bezirke.forEach((b, i) => {
      const wege = (this.plaetze[i] ?? []).map(p => ort(p.x, p.y));
      if (!wege.length) return;
      if (!stimmung) {
        c.font = `600 13px ${SCHRIFT}`;
        const text = b.name.toUpperCase().split('').join('\u2009'), q = freierPlatz(c.measureText(text).width + 6, 17, wege, belegt).kasten;
        belegt.push(q);
        c.lineWidth = 3.5; c.strokeStyle = 'rgba(240, 232, 205, 0.75)'; c.strokeText(text, q.x, q.y); c.fillStyle = '#6a4630'; c.fillText(text, q.x, q.y);
        return;
      }
      const text = `${ganzeProzent(b.zustimmung)} %`;
      c.font = `700 15px ${SCHRIFT}`; const wn = c.measureText(b.name).width;
      c.font = `700 19px ${SCHRIFT}`; const wz = c.measureText(text).width, bb = Math.max(wn, wz + 30) + 20, q = freierPlatz(bb, 50, wege, belegt).kasten;
      belegt.push(q);
      c.fillStyle = 'rgba(16, 25, 24, 0.92)'; c.beginPath(); c.roundRect(q.x - bb / 2, q.y - 25, bb, 50, 7); c.fill();
      c.fillStyle = '#f0ead9'; c.fillText(text, q.x + 13, q.y + 11); c.font = `700 15px ${SCHRIFT}`; c.fillText(b.name, q.x, q.y - 11);
      c.save(); c.translate(q.x - wz / 2 - 3, q.y + 10); zeichneGesicht(c, laune(b.zustimmung), 9.5, launenfarbe(b.zustimmung)); c.restore();
    });
  }

  private legende(w: number, h: number, stimmung: boolean, land: boolean, gesichter: boolean): void {
    if (stimmung) { this.stimmungslegende(w, h); return; }
    const c = this.c, punkte: [string, string, Stadtstil?][] = [[VORKOMMENFARBE[ROHSTOFF.kohle], 'Kohle'], [VORKOMMENFARBE[ROHSTOFF.erz], 'Erz'], [VORKOMMENFARBE[ROHSTOFF.oel], 'Öl'], ['#6b9caa', 'Fluss und Meer'], ['#a9b87c', 'Wald'], ['#b9ab93', 'Gebirge'], ['#e6b93a', 'im Bau'], ['#b8372d', 'steht still'], ...(land ? [['#8d8273', 'Trümmer']] as [string, string][] : []), ...(gesichter ? STILLISTE.map(s => [STADTFORM[s][0], STADTFORM[s][3], s] as [string, string, Stadtstil]) : [])];
    c.font = '14px Bahnschrift, "DIN Alternate", "Arial Narrow", Arial, sans-serif';
    c.textBaseline = 'middle'; c.textAlign = 'left';
    const breiten = punkte.map(([, t]) => c.measureText(t).width + 40), summe = (a: number, b: number) => a + b;
    // Passt nicht alles in eine Zeile, kommen die hinteren Einträge in eine zweite.
    const erste = breiten.reduce(summe, 0) < w - 16 ? punkte.length : Math.ceil(punkte.length / 2);
    for (const [von, bis, y] of [[0, erste, erste < punkte.length ? h - 66 : h - 44], [erste, punkte.length, h - 42]]) {
      let x = (w - breiten.slice(von, bis).reduce(summe, 0)) / 2;
      punkte.slice(von, bis).forEach(([farbe, text, stil], i) => {
        c.fillStyle = farbe; c.strokeStyle = '#a9b8b0'; c.lineWidth = 1;
        if (stil) { c.save(); c.translate(x + 7, y); c.scale(7.5, 7.5); c.lineWidth = 0.14; const f = stadtform(stil); c.fill(f); c.stroke(f); c.restore(); }
        else { c.beginPath(); c.arc(x + 8, y, 6, 0, 7); c.fill(); c.stroke(); }
        c.fillStyle = '#f0ead9'; c.fillText(text, x + 20, y + 1);
        x += breiten[von + i];
      });
    }
    c.fillStyle = '#a9b8b0'; c.textAlign = 'center'; c.fillText('Klicke auf einen Ort, um hinzuspringen. M schließt die Karte.', w / 2, h - 18);
  }

  private stimmungslegende(w: number, h: number): void {
    const c = this.c, breit = 150;
    c.font = `14px ${SCHRIFT}`; c.textBaseline = 'middle'; c.textAlign = 'left';
    ([30, 46, 66] as const).forEach((wert, i) => {
      const x = w / 2 + (i - 1.5) * breit + 14;
      c.save(); c.translate(x, h - 44); zeichneGesicht(c, laune(wert), 10, launenfarbe(wert)); c.restore();
      c.fillStyle = '#f0ead9'; c.fillText(LAUNEN[laune(wert)], x + 18, h - 43);
    });
    c.fillStyle = '#a9b8b0'; c.textAlign = 'center'; c.fillText('Striche heißen unzufrieden, Punkte gespalten, eine glatte Fläche zufrieden. M schließt die Karte.', w / 2, h - 18);
  }

  /** In `land` steht die Kamera etwas schräg zu Norden. Die Karte gleicht das aus, damit sie gerade liegt. */
  private get winkel(): number { return this.stauch > 0.7 ? this.kamera.drehung - this.kamera.grund : this.kamera.drehung; }

  /** Feld (0,0) bis (n,n) ins Bild legen: gedreht wie die Kamera und leicht gestaucht wie die Landschaft */
  private lage(w: number, h: number, n: number): void {
    const m = this.masse(w, h, n), c = this.c;
    c.translate(w / 2, h / 2);
    c.scale(m, m * this.stauch);
    c.rotate(this.winkel);
    c.translate(-(n - 1) / 2, -(n - 1) / 2);
  }

  private masse(w: number, h: number, n: number): number {
    const spanne = n * (Math.abs(Math.sin(this.winkel)) + Math.abs(Math.cos(this.winkel)));
    return Math.min((w - 8) / spanne, (h - (this.gross ? 150 : 6)) / (spanne * this.stauch));
  }

  /** Bildpunkt auf der Karte zu Feldkoordinaten */
  feldBei(sx: number, sy: number, n: number): Punkt {
    const r = this.leinwand.getBoundingClientRect(), w = r.width, h = r.height, m = this.masse(w, h, n);
    const x = (sx - r.left - w / 2) / m, y = (sy - r.top - h / 2) / (m * this.stauch), s = Math.sin(-this.winkel), c = Math.cos(-this.winkel);
    return { x: x * c - y * s + (n - 1) / 2, y: x * s + y * c + (n - 1) / 2 };
  }
}
