import './welt.css';
import { Weltbild } from '../ansicht/weltbild';
import { WAREN, type Befehl, type Mengen, type Projektangebot, type Regionsauskunft, type Ware, type Weltansicht } from '../schnittstelle';
import { druckwaechter, echte, el, flaggenbild, folgenliste, kostenzeile, setze } from './dom';
import { Handelsblatt } from './handelsblatt';
import type { Leitstand } from './leitstand';
import { Staatenblatt } from './staatenblatt';

export type Weltreiter = 'karte' | 'handel' | 'staaten' | 'ziele';
const REITER: [Weltreiter, string][] = [['karte', 'Weltkarte'], ['handel', 'Handel'], ['staaten', 'Rangliste'], ['ziele', 'Staatsziel']];

export const monate = (n: number): string => n === 1 ? '1 Monat' : `${n} Monate`;
export const zahl1 = (n: number): string => (Math.round(n * 10) / 10).toString().replace('.', ',');
const mengenText = (m: Mengen): string => (Object.entries(m) as [Ware, number][]).filter(([, n]) => n > 0.04).map(([w, n]) => `${zahl1(n)} ${WAREN[w].name}`).join(', ');

/** Alles außerhalb der Heimatregion: Karte, Handel, die anderen Staaten und das eigene Ziel */
export class Weltfenster {
  offen = false;
  reiter: Weltreiter = 'karte';
  /** Gewählte Region oder -1 */
  region = -1;
  fehler = '';
  private welt: Weltansicht;
  private schwebt = -1;
  private stand = '';
  private seitenstand = '';
  private passt = false;
  private readonly kasten = el('section', { class: 'weltfenster', 'aria-label': 'Welt', hidden: true });
  private readonly kopf = el('div', { class: 'reiter', role: 'tablist' });
  private readonly blatt = el('div', { class: 'blatt' });
  private readonly seite = el('aside', { class: 'seite', 'aria-label': 'Auskunft zur Karte' });
  private readonly leinwand = el('canvas', { class: 'weltbild', 'aria-label': 'Weltkarte. Die Liste rechts führt auch zu allen eigenen Regionen.' });
  private readonly tipp = el('div', { class: 'welttipp', hidden: true });
  private readonly kartenrahmen: HTMLElement;
  private readonly bild: Weltbild;
  private readonly handel: Handelsblatt;
  private readonly staaten: Staatenblatt;
  private readonly gedrueckt: () => boolean;

  constructor(private readonly leitstand: Leitstand) {
    this.welt = leitstand.spiel.welt();
    this.bild = new Weltbild(this.leinwand, leitstand.spiel.weltkarte());
    const knopf = (text: string, titel: string, f: () => void) => el('button', { class: 'taste', title: titel, 'aria-label': titel, onclick: f }, text);
    this.kartenrahmen = el('div', { class: 'kartenrahmen' }, el('div', { class: 'kartenbild' }, this.leinwand, this.tipp,
      el('div', { class: 'kartenknoepfe' }, knopf('Mein Land', 'Auf das eigene Land zoomen', () => this.zeigeLand()), knopf('Ganze Welt', 'Die ganze Welt zeigen', () => this.bild.zeigeWelt()), knopf('+', 'Näher', () => this.bild.zoome(1.4)), knopf('−', 'Weiter weg', () => this.bild.zoome(1 / 1.4))),
      el('ul', { class: 'legende' }, ...([['strasse', 'Straße'], ['bahn', 'Bahn'], ['meinhandel', 'dein Handel'], ['handel', 'Handel anderer'], ['stufe', 'Ausbaustufe 1 bis 5'], ['imbau', 'im Bau'], ['rat', 'lohnt sich jetzt']] as const).map(([k, t]) => el('li', {}, el('i', { class: `z-${k}` }), t)))), this.seite);
    this.handel = new Handelsblatt(leitstand, this);
    this.staaten = new Staatenblatt(leitstand, this);
    this.kasten.append(this.kopf, this.kartenrahmen, this.blatt);
    this.gedrueckt = druckwaechter(this.kasten);
    leitstand.wurzel.append(this.kasten);
    this.richteMausEin();
  }

  schalte(offen: boolean, reiter: Weltreiter = this.reiter, region = this.region): void {
    if (reiter !== this.reiter || region !== this.region) { this.reiter = reiter; this.region = region; this.fehler = ''; }
    this.stand = this.seitenstand = '';
    if (this.offen === offen) { if (offen && region >= 0) this.zeigeLand(); return; }
    this.offen = offen;
    this.kasten.hidden = !offen;
    this.fehler = '';
    this.tipp.hidden = true;
    document.body.classList.toggle('welt-offen', offen);
    if (offen) { this.welt = this.leitstand.spiel.welt(); this.passt = false; }
  }

  /** Neue Partie: Auswahl vergessen */
  vergiss(): void { this.region = -1; this.fehler = ''; this.stand = this.seitenstand = ''; this.staaten.vergiss(); this.welt = this.leitstand.spiel.welt(); this.passt = false; }

  zeigeLand(): void {
    const karte = this.leitstand.spiel.weltkarte(), eigen = this.welt.staaten.find(s => s.eigen)!.nr;
    this.bild.zeigeOrte(karte.regionen.filter((_, i) => this.welt.regionen[i].staat === eigen));
  }

  tue(b: Befehl): boolean {
    const e = this.leitstand.spiel.befehl(b);
    this.fehler = e.ok ? '' : e.grund;
    this.stand = this.seitenstand = '';
    this.leitstand.zeigeAn();
    return e.ok;
  }
  partner = (): void => { this.reiter = 'staaten'; this.neu(); };
  neu(): void { this.stand = this.seitenstand = ''; this.aktualisiere(); }
  oeffneStaat(nr: number): void { this.staaten.staat = nr; this.reiter = 'staaten'; this.fehler = ''; this.neu(); }

  /** In jedem Bild, solange die Karte zu sehen ist */
  zeichne(uhr: number): void {
    if (!this.offen || this.reiter !== 'karte') return;
    if (!this.passt && this.leinwand.clientWidth) { this.passt = true; if (this.region >= 0) this.zeigeLand(); else this.bild.zeigeWelt(); }
    this.bild.zeichne(this.welt, { auswahl: this.region, schwebt: this.schwebt, uhr, rat: this.lohnend });
  }
  private lohnend: number[] = [];

  aktualisiere(): void {
    if (!this.offen || this.gedrueckt()) return;
    const { spiel } = this.leitstand;
    this.welt = spiel.welt();
    if (this.stand !== this.reiter) {
      this.stand = this.reiter;
      this.kopf.replaceChildren(
        ...REITER.map(([nr, name]) => el('button', { role: 'tab', 'aria-selected': String(this.reiter === nr), onclick: () => { this.reiter = nr; this.fehler = ''; this.neu(); } }, name)),
        el('button', { class: 'zu', title: 'Zurück ins Land (K)', 'aria-label': 'Zurück ins Land', onclick: () => this.leitstand.schalteWelt(false) }, '×'));
      this.kartenrahmen.hidden = this.reiter !== 'karte';
      this.blatt.hidden = this.reiter === 'karte';
      this.blatt.scrollTop = 0;
    }
    if (this.reiter === 'karte') this.lohnend = spiel.berater().flatMap(b => b.ziel?.art === 'region' ? [b.ziel.region] : []);
    const daten = this.reiter === 'karte' ? this.region >= 0 ? [spiel.region(this.region), this.staatDaten()] : [this.welt.regionen, this.welt.weltlage, this.lohnend] : this.reiter === 'handel' ? spiel.handel() : [this.welt.staaten, this.staaten.daten(), spiel.ziel()];
    const { vorrat, geld } = this.leitstand.lage.staat;
    // Nur neu aufbauen, wenn sich etwas Sichtbares geändert hat.
    const seitenstand = JSON.stringify([this.reiter, this.region, this.fehler, daten, this.reiter === 'karte' && [Object.values(vorrat).map(Math.floor), Math.floor(geld)]], (_, v) => typeof v === 'number' ? Math.round(v * 10) / 10 : v);
    if (seitenstand === this.seitenstand) return;
    this.seitenstand = seitenstand;
    const ziel = this.reiter === 'karte' ? this.seite : this.blatt, fokus = (document.activeElement as HTMLElement | null)?.dataset?.merk, oben = ziel.scrollTop;
    ziel.replaceChildren(...echte(this.reiter === 'karte' ? this.region >= 0 ? this.regionsblatt(spiel.region(this.region)) : this.uebersicht() : [this.reiter === 'handel' ? this.handel.baue() : this.reiter === 'staaten' ? this.staaten.baue(this.welt) : this.staaten.ziele(this.welt)]));
    ziel.scrollTop = oben;
    if (fokus) ziel.querySelector<HTMLElement>(`[data-merk="${fokus}"]`)?.focus();
  }

  private staatDaten(): unknown { const s = this.welt.regionen[this.region].staat; return s > 0 ? this.staaten.daten(s) : null; }

  /* ---------- Seite neben der Karte ---------- */

  private uebersicht(): (Node | false | null)[] {
    const karte = this.leitstand.spiel.weltkarte(), eigen = this.welt.staaten.find(s => s.eigen)!, w = this.welt.weltlage;
    return [
      el('header', { class: 'staatskopf' }, flaggenbild(eigen.flagge, 54), el('div', {}, el('h2', {}, eigen.name), el('p', { class: 'leise' }, `Platz ${eigen.platz} von ${this.welt.staaten.length}, ${eigen.regionen} Regionen`))),
      w && el('p', { class: 'weltlage' }, w.text, ' ', el('strong', {}, `${WAREN[w.ware].name} ist noch etwa ${monate(w.in)} ${w.teurer ? 'teurer' : 'billiger'}.`)),
      el('h3', {}, 'Deine Regionen'),
      el('p', { class: 'leise' }, 'Sie liefern jeden Monat von selbst. Je höher die Stufe, desto mehr.'),
      el('div', { class: 'regionsliste' }, ...karte.regionen.flatMap((r, i) => {
        const z = this.welt.regionen[i];
        return z.staat !== eigen.nr ? [] : [el('button', { class: 'wahl', 'data-merk': `r-${i}`, onclick: () => this.waehle(i, true) },
          el('strong', {}, r.name, this.lohnend.includes(i) && !z.bau ? el('i', { class: 'lohnt' }, 'lohnt sich') : null),
          r.hauptstadt ? el('span', {}, 'Hauptstadt') : kaestchen(z.stufe),
          el('span', {}, z.bau ? `${z.bau.name}, noch ${monate(z.bau.in)}` : r.landschaft))];
      })),
      el('p', { class: 'leise' }, 'Klicke auf ein anderes Land, um mehr darüber zu erfahren.'),
    ];
  }

  private regionsblatt(r: Regionsauskunft): (Node | false | null | '')[] {
    const zurueck = el('button', { class: 'taste zurueck', 'data-merk': 'zurueck', onclick: () => this.waehle(-1) }, '‹ Übersicht'), ort = `${r.landschaft}${r.schaetze.length ? `, ${r.schaetze.join(', ')}` : ''}`;
    const kopf = el('header', {}, el('h2', {}, r.name), el('p', { class: 'leise' }, ort));
    if (!r.offen) { const l = this.leitstand.spiel.weltkarte().laender[this.leitstand.spiel.weltkarte().regionen[r.nr].land]; return [zurueck, kopf, el('div', { class: 'staatskopf' }, flaggenbild(l.flagge, 54), el('div', {}, el('strong', {}, l.name), el('p', { class: 'leise' }, l.fuehrung))), el('p', {}, l.ziel), el('p', { class: 'achtung' }, 'Die Grenzen sind noch geschlossen. Seine Händler kaufen und verkaufen trotzdem auf dem Weltmarkt.')]; }
    if (!r.eigen) return [zurueck, kopf, !r.hauptstadt && el('div', { class: 'stufenzeile' }, kaestchen(r.stufe), el('span', {}, `Stufe ${r.stufe}: ${r.stufenname}`)), ...this.staaten.kurz(this.welt.regionen[r.nr].staat)];
    const zeile = (name: string, wert: string) => wert ? el('div', {}, el('dt', {}, name), el('dd', {}, wert)) : null;
    return [
      zurueck, kopf,
      r.hauptstadt ? el('p', {}, 'Hier baust du selbst, Haus für Haus. ', el('button', { class: 'verweis', onclick: () => this.leitstand.schalteWelt(false) }, 'Zurück ins Land')) : el('div', { class: 'stufenzeile' }, kaestchen(r.stufe), el('span', {}, `Stufe ${r.stufe}: ${r.stufenname}`)),
      el('dl', { class: 'daten' }, zeile('Vorhanden', r.einrichtungen.join(', ')), zeile('Bringt im Monat', [mengenText(r.ertrag), r.abgaben && `${zahl1(r.abgaben)} Geld`].filter(Boolean).join(', ')), zeile('Braucht im Monat', mengenText(r.bedarf))),
      r.bau && el('div', { class: 'laufend' }, el('strong', {}, r.bau.name), el('div', { class: 'balken' }, el('i', { style: `transform:scaleX(${r.bau.anteil.toFixed(2)})` })), el('p', { class: 'leise' }, `Noch ${monate(r.bau.in)}. Danach kannst du hier weiterbauen.`)),
      this.fehler && el('p', { class: 'nein', role: 'alert' }, this.fehler),
      !r.bau && el('h3', {}, 'Ausbauen'),
      !r.bau && el('div', { class: 'liste' }, ...r.projekte.map(x => this.projekt(r.nr, x))),
    ];
  }

  private projekt(region: number, x: Projektangebot): HTMLElement {
    return el('button', { class: `wahl projekt${x.rat && !x.grund ? ' rat' : ''}`, disabled: !!x.grund, 'data-merk': `p-${x.was}`, onclick: () => { this.tue({ art: 'projekt', region, was: x.was }); } },
      el('strong', {}, x.name, x.rat ? el('i', { class: 'lohnt' }, 'lohnt sich') : null), folgenliste(x.folgen),
      el('span', { class: 'fuss' }, kostenzeile(x.kosten, x.geld, this.leitstand.lage.staat), el('em', {}, monate(x.monate))),
      x.grund && !x.nurKosten ? el('span', { class: 'achtung' }, x.grund) : null);
  }

  /* ---------- Maus ---------- */

  private waehle(nr: number, hin = false): void {
    this.region = nr;
    this.fehler = '';
    this.seite.scrollTop = 0;
    if (hin) this.zeigeLand();
    this.neu();
  }

  private richteMausEin(): void {
    const l = this.leinwand;
    let griff: { x: number; y: number; zieht: boolean } | null = null;
    const ort = (e: MouseEvent) => { const r = l.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
    l.addEventListener('pointerdown', e => { griff = { x: e.clientX, y: e.clientY, zieht: false }; l.setPointerCapture(e.pointerId); });
    l.addEventListener('pointermove', e => {
      if (griff) {
        const dx = e.clientX - griff.x, dy = e.clientY - griff.y;
        if (griff.zieht || Math.hypot(dx, dy) >= 5) { griff = { x: e.clientX, y: e.clientY, zieht: true }; this.bild.ziehe(dx, dy); this.tipp.hidden = true; return; }
      }
      const [x, y] = ort(e);
      this.schwebt = this.bild.regionBei(x, y);
      l.style.cursor = this.schwebt >= 0 ? 'pointer' : 'grab';
      this.tipp.hidden = this.schwebt < 0;
      if (this.schwebt >= 0) { setze(this.tipp, this.tippText(this.schwebt)); this.tipp.style.transform = `translate(${Math.min(x + 16, l.clientWidth - this.tipp.offsetWidth - 8)}px, ${y + 18 + this.tipp.offsetHeight > l.clientHeight ? y - this.tipp.offsetHeight - 10 : y + 18}px)`; }
    });
    l.addEventListener('pointerup', e => { const zog = griff?.zieht; griff = null; if (!zog) this.waehle(e.button === 0 ? this.bild.regionBei(...ort(e)) : -1); });
    l.addEventListener('pointercancel', () => { griff = null; });
    l.addEventListener('pointerleave', () => { this.schwebt = -1; this.tipp.hidden = true; });
    l.addEventListener('contextmenu', e => e.preventDefault());
    l.addEventListener('wheel', e => { e.preventDefault(); this.bild.zoome(Math.exp(-Math.max(-150, Math.min(150, e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY)) * 0.0022), ...ort(e)); }, { passive: false });
  }

  private tippText(nr: number): string {
    const r = this.leitstand.spiel.weltkarte().regionen[nr], z = this.welt.regionen[nr], s = this.welt.staaten.find(x => x.nr === z.staat);
    return s ? `${r.name}, ${s.name}${r.hauptstadt ? ', Hauptstadt' : `, Stufe ${z.stufe}`}${z.bau ? `\nIm Bau: ${z.bau.name}` : ''}` : `${r.name}, ${this.leitstand.spiel.weltkarte().laender[r.land].name}`;
  }
}

/** Ausbaustufe als fünf Kästchen, wie auf der Karte */
export const kaestchen = (stufe: number): HTMLElement => el('span', { class: 'kaestchen', role: 'img', 'aria-label': `Stufe ${stufe} von 5` }, ...[1, 2, 3, 4, 5].map(i => el('i', { class: i <= stufe ? 'an' : '' })));
