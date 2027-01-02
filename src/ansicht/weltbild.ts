import type { Landschaft, Weltansicht, Weltkarte } from '../schnittstelle';
import { rgb as farbe } from './farben';
import { zeichneWare } from './warenbilder';

/** Bildpunkte je Zelle auf dem gemalten Kartenblatt */
const FEIN = 2;
const SCHRIFT = '"Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif', TINTE = '#33302a', PAPIER = [240, 231, 207], MEER = [158, 188, 187];

type Farbe = readonly number[];
const misch = (a: Farbe, b: Farbe, t: number): number[] => a.map((x, i) => x + (b[i] - x) * t);

/**
 * Weltkarte wie aus einem Schulatlas von 1950. Land, Küsten und Grenzen werden einmal je Partie gemalt,
 * Straßen, Ausbau und Handelswege kommen in jedem Bild frisch darüber.
 */
export class Weltbild {
  /** Kartenmitte in Einheiten und Bildpunkte je Einheit */
  x = 100; y = 80; zoom = 5;
  private readonly c: CanvasRenderingContext2D;
  private readonly papier = document.createElement('canvas');
  /** Region je Bildpunkt des Kartenblatts */
  private marke: Int16Array | null = null;
  private ferne: Uint8Array | null = null;
  /** Rahmen je Region auf dem Kartenblatt: links, oben, rechts, unten */
  private rahmen: [number, number, number, number][] = [];
  private gemalt = '';
  private readonly umrisse = new Map<string, { bild: HTMLCanvasElement; x: number; y: number }>();
  private readonly laender: { name: string; x: number; y: number; breite: number; land: string }[];

  constructor(readonly leinwand: HTMLCanvasElement, private readonly karte: Weltkarte) {
    this.c = leinwand.getContext('2d')!;
    this.laender = Object.entries(karte.laender).map(([land, { name }]) => {
      const r = karte.regionen.filter(x => x.land === land), xs = r.map(q => q.x);
      return { land, name, x: xs.reduce((a, b) => a + b, 0) / r.length, y: r.reduce((n, q) => n + q.y, 0) / r.length, breite: Math.max(...xs) - Math.min(...xs) + 11 };
    });
  }

  private get b(): number { return this.karte.breite * FEIN; }
  private get h(): number { return this.karte.hoehe * FEIN; }

  /* ---------- Kartenblatt ---------- */

  /** Glättet das grobe Raster: Jeder Bildpunkt gehört der Region, die um ihn herum überwiegt. */
  private vermiss(): Int16Array {
    if (this.marke) return this.marke;
    const { zellen, breite, hoehe } = this.karte, { b, h } = this, marke = this.marke = new Int16Array(b * h);
    const wer = [0, 0, 0, 0, 0, 0, 0, 0, 0], wie = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let zy = 0; zy < hoehe; zy++) for (let zx = 0; zx < breite; zx++) {
      const z = zellen[zy * breite + zx];
      let gleich = true;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = Math.min(breite - 1, Math.max(0, zx + dx)), ny = Math.min(hoehe - 1, Math.max(0, zy + dy)), n = zellen[ny * breite + nx];
        wer[(dy + 1) * 3 + dx + 1] = n;
        if (n !== z) gleich = false;
      }
      for (let py = 0; py < FEIN; py++) for (let px = 0; px < FEIN; px++) {
        let best = z;
        if (!gleich) {
          const u = (px + 0.5) / FEIN - 0.5, v = (py + 0.5) / FEIN - 0.5;
          let hoch = 0;
          wie.fill(0);
          for (let k = 0; k < 9; k++) {
            const dx = (k % 3) - 1 - u, dy = Math.floor(k / 3) - 1 - v, i = wer.indexOf(wer[k]);
            wie[i] += Math.exp(-(dx * dx + dy * dy) * 1.5);
            if (wie[i] > hoch) { hoch = wie[i]; best = wer[k]; }
          }
        }
        marke[(zy * FEIN + py) * b + zx * FEIN + px] = best;
      }
    }
    const rahmen = this.rahmen = this.karte.regionen.map((): [number, number, number, number] => [b, h, 0, 0]);
    for (let i = 0; i < b * h; i++) if (marke[i] >= 0) { const q = rahmen[marke[i]], x = i % b, y = (i - x) / b; q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x); q[3] = Math.max(q[3], y); }
    // Abstand zur Küste für die Wasserlinien, die ein Kupferstecher gezogen hätte
    const ferne = this.ferne = new Uint8Array(b * h).fill(255);
    for (let i = 0; i < b * h; i++) if (marke[i] >= 0) ferne[i] = 0;
    for (let y = 1; y < h; y++) for (let x = 1; x < b; x++) { const i = y * b + x; ferne[i] = Math.min(ferne[i], ferne[i - 1] + 3, ferne[i - b] + 3, ferne[i - b - 1] + 4, 255); }
    for (let y = h - 2; y >= 0; y--) for (let x = b - 2; x >= 0; x--) { const i = y * b + x; ferne[i] = Math.min(ferne[i], ferne[i + 1] + 3, ferne[i + b] + 3, ferne[i + b + 1] + 4, 255); }
    return marke;
  }

  private male(welt: Weltansicht): void {
    const { b, h, karte } = this, eigen = welt.staaten.find(s => s.eigen)!, schluessel = `${eigen.land}${eigen.farbe}`;
    if (schluessel === this.gemalt) return;
    this.gemalt = schluessel;
    const marke = this.vermiss(), ferne = this.ferne!, l = this.papier;
    l.width = b; l.height = h;
    const c = l.getContext('2d')!, bild = c.createImageData(b, h), d = bild.data;
    const toene = karte.regionen.map(r => {
      const land = karte.laender[r.land], ton = farbe(r.land === eigen.land ? eigen.farbe : land.farbe);
      return misch(ton, PAPIER, r.land === eigen.land ? 0.3 : land.offen ? 0.5 : 0.8);
    });
    const land = (m: number) => m < 0 ? '' : karte.regionen[m].land;
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
      const i = y * b + x, m = marke[i], rechts = x < b - 1 ? marke[i + 1] : m, unten = y < h - 1 ? marke[i + b] : m;
      let f: Farbe;
      if (m < 0) {
        const t = ferne[i] / 3, linie = m === -2 ? 0 : t < 5 ? 0 : t < 6.5 ? 0.3 : t < 11 ? 0 : t < 12.3 ? 0.2 : t < 18 ? 0 : t < 19 ? 0.11 : 0;
        f = misch(misch(MEER, [205, 218, 208], Math.max(0, 1 - t / 26) * 0.55), [70, 112, 118], linie);
      } else f = toene[m];
      if (m !== rechts || m !== unten) {
        const anders = m !== rechts ? rechts : unten;
        if (m < 0 || anders < 0) f = [72, 78, 70];
        else if (land(m) !== land(anders)) f = [110, 48, 38];
        else f = misch(f, [60, 50, 40], 0.35);
      } else if (m >= 0) {
        // Schmaler Farbsaum innen an der Staatsgrenze, wie mit Buntstift nachgezogen
        const w = 5, nah = [x >= w ? marke[i - w] : m, x < b - w ? marke[i + w] : m, y >= w ? marke[i - w * b] : m, y < h - w ? marke[i + w * b] : m].some(n => land(n) !== land(m));
        if (nah) f = misch(f, farbe(karte.regionen[m].land === eigen.land ? eigen.farbe : karte.laender[karte.regionen[m].land].farbe), 0.45);
      }
      // Körnung des Papiers, fest an den Ort gebunden
      const korn = ((Math.imul(x * 374761 + y * 668265, 1274126177) >>> 24) - 128) * 0.035;
      d[i * 4] = f[0] + korn; d[i * 4 + 1] = f[1] + korn; d[i * 4 + 2] = f[2] + korn; d[i * 4 + 3] = 255;
    }
    c.putImageData(bild, 0, 0);
    this.fluesse(c);
  }

  private fluesse(c: CanvasRenderingContext2D): void {
    const m = FEIN * this.karte.feinheit;
    c.lineCap = c.lineJoin = 'round';
    for (const [rand, ton] of [[1.8, '#e9e2c8'], [0, '#5f949f']] as const) for (const { stark, punkte } of this.karte.fluesse) {
      c.strokeStyle = ton; c.lineWidth = (stark ? 2.6 : 1.7) + rand;
      c.beginPath();
      punkte.forEach((p, i) => i ? c.lineTo(p.x * m, p.y * m) : c.moveTo(p.x * m, p.y * m));
      c.stroke();
    }
  }

  /** Aufhellung mit Umriss für eine Region, einmal gemalt und dann wiederverwendet */
  private umriss(nr: number, ton: string): { bild: HTMLCanvasElement; x: number; y: number } {
    const schluessel = `${nr}${ton}`, da = this.umrisse.get(schluessel);
    if (da) return da;
    const { b, h } = this, marke = this.vermiss(), r = this.rahmen[nr], m = FEIN * this.karte.feinheit;
    const x0 = Math.max(3, r[0]), x1 = Math.min(b - 3, r[2] + 1), y0 = Math.max(3, r[1]), y1 = Math.min(h - 3, r[3] + 1);
    const bild = document.createElement('canvas'), [fr, fg, fb] = farbe(ton);
    bild.width = x1 - x0; bild.height = y1 - y0;
    const c = bild.getContext('2d')!, daten = c.createImageData(bild.width, bild.height), d = daten.data;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * b + x, k = ((y - y0) * bild.width + x - x0) * 4;
      if (marke[i] !== nr) continue;
      let rand = false;
      for (let w = 1; w <= 3 && !rand; w++) rand = marke[i - w] !== nr || marke[i + w] !== nr || marke[i - w * b] !== nr || marke[i + w * b] !== nr;
      d[k] = fr; d[k + 1] = fg; d[k + 2] = fb; d[k + 3] = rand ? 255 : 46;
    }
    c.putImageData(daten, 0, 0);
    const neu = { bild, x: x0 / m, y: y0 / m };
    this.umrisse.set(schluessel, neu);
    return neu;
  }

  /* ---------- Ausschnitt ---------- */

  get breite(): number { return this.karte.breite / this.karte.feinheit; }
  get hoehe(): number { return this.karte.hoehe / this.karte.feinheit; }
  private get kleinster(): number { return Math.min(this.leinwand.clientWidth / this.breite, this.leinwand.clientHeight / this.hoehe); }

  /** Hält die Karte im Bild. Weiter hinaus als die ganze Welt geht es nicht. */
  begrenze(): void {
    const w = this.leinwand.clientWidth, h = this.leinwand.clientHeight, rand = (n: number, halb: number, ganz: number) => halb * 2 >= ganz ? ganz / 2 : Math.min(ganz - halb, Math.max(halb, n));
    this.zoom = Math.min(26, Math.max(this.kleinster, this.zoom));
    this.x = rand(this.x, w / this.zoom / 2, this.breite);
    this.y = rand(this.y, h / this.zoom / 2, this.hoehe);
  }
  zeigeWelt(): void { this.zoom = 0; this.begrenze(); }
  zeigeOrte(orte: readonly { x: number; y: number }[], luft = 11): void {
    const xs = orte.map(o => o.x), ys = orte.map(o => o.y), l = Math.min(...xs) - luft, r = Math.max(...xs) + luft, o = Math.min(...ys) - luft, u = Math.max(...ys) + luft;
    this.x = (l + r) / 2; this.y = (o + u) / 2;
    this.zoom = Math.min(16, this.leinwand.clientWidth / (r - l), this.leinwand.clientHeight / (u - o));
    this.begrenze();
  }
  zoome(faktor: number, sx = this.leinwand.clientWidth / 2, sy = this.leinwand.clientHeight / 2): void {
    const vor = this.ort(sx, sy);
    this.zoom *= faktor; this.zoom = Math.min(26, Math.max(this.kleinster, this.zoom));
    const nach = this.ort(sx, sy);
    this.x += vor.x - nach.x; this.y += vor.y - nach.y;
    this.begrenze();
  }
  ziehe(dx: number, dy: number): void { this.x -= dx / this.zoom; this.y -= dy / this.zoom; this.begrenze(); }
  ort(sx: number, sy: number): { x: number; y: number } { return { x: (sx - this.leinwand.clientWidth / 2) / this.zoom + this.x, y: (sy - this.leinwand.clientHeight / 2) / this.zoom + this.y }; }
  /** Region unter einem Bildpunkt oder -1 */
  regionBei(sx: number, sy: number): number {
    const o = this.ort(sx, sy), m = FEIN * this.karte.feinheit, x = Math.floor(o.x * m), y = Math.floor(o.y * m);
    return x < 0 || y < 0 || x >= this.b || y >= this.h ? -1 : Math.max(-1, this.vermiss()[y * this.b + x]);
  }

  /* ---------- Bild ---------- */

  zeichne(welt: Weltansicht, { auswahl, schwebt, uhr, rat }: { auswahl: number; schwebt: number; uhr: number; rat: readonly number[] }): void {
    const { c, leinwand: l, karte } = this, w = l.clientWidth, h = l.clientHeight, dichte = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return;
    if (l.width !== Math.round(w * dichte) || l.height !== Math.round(h * dichte)) { l.width = Math.round(w * dichte); l.height = Math.round(h * dichte); this.begrenze(); }
    this.male(welt);
    const z = this.zoom, eigen = welt.staaten.find(s => s.eigen)!, nah = z > 7.4;
    c.setTransform(dichte, 0, 0, dichte, 0, 0);
    c.fillStyle = `rgb(${MEER})`; c.fillRect(0, 0, w, h);
    // Ab hier zählt alles in Karteneinheiten.
    c.translate(w / 2 - this.x * z, h / 2 - this.y * z); c.scale(z, z);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(this.papier, 0, 0, this.breite, this.hoehe);
    for (const [nr, ton] of [[schwebt, '#ffffff'], [auswahl, '#ffd23f']] as const) if (nr >= 0 && (nr !== auswahl || ton !== '#ffffff')) {
      const u = this.umriss(nr, ton), m = FEIN * karte.feinheit;
      c.drawImage(u.bild, u.x, u.y, u.bild.width / m, u.bild.height / m);
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (!nah) for (const k of karte.meere) this.schrift(k.name, k.x, k.y, 2, '#4d7478', 0.75, 0.4);
    this.strassen(welt);
    this.handel(welt, uhr);
    const punkt = 1 / z;
    // Wo schon ein Name steht. Kleine Nachbarn schweigen, wenn sie einen anderen überdecken würden.
    const belegt: [number, number, number][] = [];
    welt.regionen.forEach((r, i) => {
      const o = karte.regionen[i], mein = r.staat === eigen.nr;
      if (o.x * z < this.x * z - w || o.x * z > this.x * z + w) return;
      if (o.hauptstadt) this.stadt(o.x, o.y, punkt * 5.5, mein); else if (nah) this.zeichen(o.art, o.x, o.y - 1.2, 1.5);
      if (nah && r.staat >= 0 && !o.hauptstadt) this.stufen(o.x, o.y + 1.4, r.stufe, punkt * 5);
      if (nah || mein) { const y = o.y + (o.hauptstadt ? 1.4 * punkt * 11 : nah ? 3 : 0.6), g = Math.max(punkt * 11, nah ? 1.15 : 0); this.schrift(o.name, o.x, y, g, TINTE, 1, 0, mein ? 700 : 400); belegt.push([o.x, y, o.name.length * g * 0.29]); }
      if (nah) this.anlagen(r, o.x, o.y + 4.7, punkt * 6);
      if (r.bau) this.baustelle(o.x + (nah ? 3.4 : 2.6), o.y - (nah ? 1.6 : 1.4), punkt * 8, r.bau.anteil);
      if (rat.includes(i) && !r.bau) this.hinweis(o.x + (nah ? 3.4 : 2.6), o.y - (nah ? 1.6 : 1.4), punkt * 8);
    });
    if (!nah) for (const o of [...this.laender].sort((p, q) => Number(karte.laender[q.land].offen) - Number(karte.laender[p.land].offen))) {
      if (o.land === eigen.land) continue;
      const offen = karte.laender[o.land].offen, groesse = Math.min(offen ? 2.5 : 1.7, o.breite / o.name.length * 1.5);
      const halb = o.name.length * Math.max(punkt * 10, groesse) * 0.27;
      if (!offen && belegt.some(([x, y, b]) => Math.abs(y - o.y - 3.2) < punkt * 11 && Math.abs(x - o.x) < b + halb)) continue;
      belegt.push([o.x, o.y + 3.2, halb]);
      this.schrift(offen ? o.name.toUpperCase() : o.name, o.x, o.y + 3.2, Math.max(punkt * 10, groesse), TINTE, offen ? 0.95 : 0.7, offen ? 0.12 : 0, offen ? 700 : 400);
    }
  }

  private schrift(text: string, x: number, y: number, groesse: number, ton: string, deckung = 1, sperrung = 0, dicke = 600): void {
    const { c } = this;
    c.save(); c.translate(x, y); c.scale(groesse / 20, groesse / 20);
    c.font = `${dicke} 20px ${SCHRIFT}`;
    if ('letterSpacing' in c) c.letterSpacing = `${sperrung * 20}px`;
    c.globalAlpha = deckung; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(246, 239, 220, 0.75)'; c.lineWidth = 5; if (ton === TINTE) c.strokeText(text, 0, 0);
    c.fillStyle = ton; c.fillText(text, 0, 0);
    c.restore();
  }

  private stadt(x: number, y: number, r: number, mein: boolean): void {
    const { c } = this;
    c.fillStyle = mein ? '#ffd23f' : '#fff8e2'; c.strokeStyle = TINTE; c.lineWidth = r * 0.38;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
    c.fillStyle = TINTE; c.beginPath(); c.arc(x, y, r * 0.36, 0, 7); c.fill();
  }

  /** Ausbaustufe als fünf Kästchen: gefüllt ist erreicht */
  private stufen(x: number, y: number, stufe: number, s: number): void {
    const { c } = this, b = s * 1.25;
    c.lineWidth = s * 0.18; c.strokeStyle = TINTE;
    for (let i = 0; i < 5; i++) { c.fillStyle = i < stufe ? TINTE : 'rgba(255, 250, 232, 0.85)'; c.beginPath(); c.rect(x + (i - 2.5) * b + (b - s) / 2, y, s, s); c.fill(); c.stroke(); }
  }

  private baustelle(x: number, y: number, r: number, anteil: number): void {
    const { c } = this;
    c.fillStyle = TINTE; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 0.8, -Math.PI / 2, -Math.PI / 2 + Math.max(0.05, anteil) * Math.PI * 2); c.closePath(); c.fill();
  }
  /** Hier lohnt sich etwas. */
  private hinweis(x: number, y: number, r: number): void {
    const { c } = this;
    c.fillStyle = '#ffd23f'; c.strokeStyle = TINTE; c.lineWidth = r * 0.2;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
    c.fillStyle = TINTE; c.fillRect(x - r * 0.13, y - r * 0.55, r * 0.26, r * 0.66); c.fillRect(x - r * 0.13, y + r * 0.28, r * 0.26, r * 0.26);
  }

  private anlagen(r: Weltansicht['regionen'][number], x: number, y: number, g: number): void {
    const { c } = this, liste = [r.hafen && 'hafen', r.schule && 'schule', ...r.kraftwerke.map(() => 'strom')].filter(a => a);
    liste.forEach((art, i) => {
      c.save(); c.translate(x + (i - (liste.length - 1) / 2) * g * 2.4, y); c.scale(g, g);
      c.fillStyle = '#fff8e2'; c.beginPath(); c.arc(0, 0, 1.05, 0, 7); c.fill();
      c.strokeStyle = c.fillStyle = TINTE; c.lineWidth = 0.2; c.lineCap = 'round';
      if (art === 'hafen') { c.beginPath(); c.moveTo(0, -0.6); c.lineTo(0, 0.6); c.moveTo(-0.3, -0.3); c.lineTo(0.3, -0.3); c.moveTo(-0.55, 0.15); c.quadraticCurveTo(0, 1, 0.55, 0.15); c.stroke(); }
      else if (art === 'schule') { c.fillRect(-0.6, -0.1, 1.2, 0.65); c.beginPath(); c.moveTo(-0.75, -0.1); c.lineTo(0, -0.7); c.lineTo(0.75, -0.1); c.fill(); }
      else { c.beginPath(); c.moveTo(0.2, -0.8); c.lineTo(-0.45, 0.15); c.lineTo(-0.02, 0.15); c.lineTo(-0.2, 0.8); c.lineTo(0.45, -0.15); c.lineTo(0.02, -0.15); c.closePath(); c.fill(); }
      c.restore();
    });
  }

  private zeichen(art: Landschaft, x: number, y: number, g: number): void {
    const { c } = this;
    c.save(); c.translate(x, y); c.scale(g, g);
    c.globalAlpha = 0.72; c.strokeStyle = c.fillStyle = '#4a4336'; c.lineWidth = 0.16; c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    switch (art) {
      case 'berge': c.moveTo(-1.1, 0.6); c.lineTo(-0.4, -0.6); c.lineTo(0.1, 0.25); c.lineTo(0.5, -0.3); c.lineTo(1.1, 0.6); c.moveTo(-0.4, -0.6); c.lineTo(-0.25, 0.3); break;
      case 'wald': for (const dx of [-0.6, 0.1, 0.75]) { c.moveTo(dx - 0.32, 0.4); c.lineTo(dx, -0.6 + Math.abs(dx) * 0.2); c.lineTo(dx + 0.32, 0.4); c.closePath(); } break;
      case 'ebene': for (const dx of [-0.6, 0, 0.6]) { c.moveTo(dx, 0.6); c.lineTo(dx, -0.5); c.moveTo(dx - 0.2, -0.35); c.lineTo(dx, -0.1); c.lineTo(dx + 0.2, -0.35); c.moveTo(dx - 0.2, 0); c.lineTo(dx, 0.25); c.lineTo(dx + 0.2, 0); } break;
      case 'kueste': for (const dy of [-0.3, 0.2]) { c.moveTo(-1, dy); for (const k of [-0.5, 0, 0.5, 1]) c.quadraticCurveTo(k - 0.25, dy - 0.4, k, dy); } break;
      case 'oelfeld': c.moveTo(-0.5, 0.6); c.lineTo(0, -0.7); c.lineTo(0.5, 0.6); c.moveTo(-0.3, 0.1); c.lineTo(0.3, 0.1); c.moveTo(-0.17, -0.25); c.lineTo(0.17, -0.25); break;
      case 'oedland': c.moveTo(-1, 0.4); c.quadraticCurveTo(-0.5, -0.4, 0, 0.4); c.quadraticCurveTo(0.5, -0.2, 1, 0.4); break;
      case 'kernland': break;
    }
    c.stroke();
    c.restore();
  }

  /** Straßen und Bahnen führen bis zur Grenze der Nachbarregion. Zusammen ergibt das ein Netz. */
  private strassen(welt: Weltansicht): void {
    const { c, karte } = this, p = 1 / this.zoom;
    c.lineCap = 'round';
    for (const art of [1, 2]) {
      const weg = new Path2D();
      welt.regionen.forEach((r, i) => {
        if (r.verkehr < art) return;
        const a = karte.regionen[i];
        for (const j of a.nachbarn) { const q = karte.regionen[j]; if (welt.regionen[j].staat === r.staat && r.staat >= 0) { weg.moveTo(a.x, a.y); weg.lineTo((a.x + q.x) / 2, (a.y + q.y) / 2); } }
      });
      if (art === 1) { c.strokeStyle = 'rgba(122, 84, 44, 0.8)'; c.lineWidth = p * 2.4; c.stroke(weg); }
      else { c.strokeStyle = TINTE; c.lineWidth = p * 2; c.stroke(weg); c.lineWidth = p * 6; c.lineCap = 'butt'; c.setLineDash([p * 1.5, p * 5]); c.stroke(weg); c.setLineDash([]); }
    }
  }

  private handel(welt: Weltansicht, uhr: number): void {
    const { c } = this, p = 1 / this.zoom;
    c.lineJoin = c.lineCap = 'round';
    for (const weg of [...welt.wege].sort((a, b) => Number(a.eigen) - Number(b.eigen))) {
      const l = weg.linie, strecke = [0];
      for (let i = 1; i < l.length; i++) strecke.push(strecke[i - 1] + Math.hypot(l[i].x - l[i - 1].x, l[i].y - l[i - 1].y));
      const ganz = strecke[strecke.length - 1], kurve = new Path2D();
      l.forEach((o, i) => { if (!i) kurve.moveTo(o.x, o.y); else if (i < l.length - 1) kurve.quadraticCurveTo(o.x, o.y, (o.x + l[i + 1].x) / 2, (o.y + l[i + 1].y) / 2); else kurve.lineTo(o.x, o.y); });
      if (weg.eigen) { c.strokeStyle = 'rgba(40, 34, 20, 0.55)'; c.lineWidth = p * 4.6; c.stroke(kurve); }
      c.strokeStyle = weg.eigen ? '#ffd23f' : 'rgba(255, 250, 230, 0.8)'; c.lineWidth = p * (weg.eigen ? 2.6 : 1.6);
      c.setLineDash([p * 7, p * 6]); c.lineDashOffset = -uhr * p * 14; c.stroke(kurve); c.setLineDash([]);
      weg.waren.forEach((w, k) => {
        const ziel = ((uhr * 3.2 / ganz + k / weg.waren.length + (weg.von * 0.37)) % 1) * ganz, i = Math.max(1, strecke.findIndex(s => s >= ziel)), t = (ziel - strecke[i - 1]) / Math.max(1e-6, strecke[i] - strecke[i - 1]);
        c.save();
        c.translate(l[i - 1].x + (l[i].x - l[i - 1].x) * t, l[i - 1].y + (l[i].y - l[i - 1].y) * t);
        c.scale(p, p);
        c.fillStyle = weg.eigen ? '#ffd23f' : '#f6efdc'; c.strokeStyle = TINTE; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 9.5, 0, 7); c.fill(); c.stroke();
        c.scale(0.92, 0.92);
        zeichneWare(c, w.ware);
        c.restore();
      });
    }
  }
}
