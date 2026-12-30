import { BEFEHLSTEXTE, DAUER, kraftstand, letzteMinute, menuetexte, stadtzustand, viertelstaende, verbandsansichten, type Befehlsart, type Punkt, type Truppenart, type Verbandsansicht } from '../../schlachtsicht';
import { gleiche, h } from '../buero/baustein';
import { tasteZu } from './eingabe';
import type { Gefecht } from './gefecht';
import { generalname, lagewort, leitzeile, setzeEin, zeichenZu, zeigtEnde, zeitmarken } from './rat';
import { blickVon, maleStadt } from './skizze';
import { AUFSTELLUNG, BESITZ, DECKUNG, GENERAL, HINSEHEN, KOPF, LISTE, NACH_PLAN, NIEMAND, PAUSE, type Zeile } from './texte';
import { artbild, befehlsbild, FARBE } from './zeichen';

const BEFEHLE = Object.keys(BEFEHLSTEXTE) as Befehlsart[];
/** Bildpunkte je Feld auf der kleinen Lagekarte, doppelt so fein gemalt wie gezeigt */
const FEIN = 5;
export const uhrzeit = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const satz = ([fett, dann]: Zeile) => h('span', {}, h('b', {}, fett), dann && ` ${dann}`);

/** Alle Anzeigen rund um das Bild: Kopf, Verbände, Befehle, Funk, Zeitleiste und kleine Lagekarte. Sie zeigen nur und reichen Klicks an das Gefecht weiter. */
export class Leisten {
  readonly karte = h('canvas', { class: 'glage', role: 'img', 'aria-label': 'Kleine Karte. Klicken springt dorthin.' });
  private readonly kopf = h('header', { class: 'gkopf' });
  private readonly liste = h('aside', { class: 'verbaende', 'aria-label': LISTE.titel });
  private readonly funk = h('aside', { class: 'gfunk', 'aria-label': 'Funk', 'aria-live': 'polite' });
  private readonly fuss = h('footer', { class: 'gfuss' });
  private readonly zettel = h('p', { class: 'gzettel', role: 'status', hidden: true });
  private zettelBis = 0;
  /** Wer einmal dabei war, bleibt in der Liste stehen. */
  private readonly gekannt = new Map<number, { name: string; art: Truppenart }>();
  private readonly plan = document.createElement('canvas');
  private planFuer = '';
  private readonly viertelVon = new Map<number, string>();
  private readonly dreh: (p: Punkt) => Punkt;
  private readonly titel: string;

  constructor(private readonly g: Gefecht) {
    const { stadt, wir, k } = g.lauf;
    for (const v of stadt.viertel) for (const f of v.felder) this.viertelVon.set(f, v.name);
    this.dreh = blickVon(stadt, wir);
    this.titel = menuetexte(k).titel;
    this.karte.width = this.plan.width = stadt.breite * FEIN; this.karte.height = this.plan.height = stadt.hoehe * FEIN;
    const deute = (e: Event): void => { g.deutet = (e.target as Element).closest<HTMLElement>('.befehl')?.dataset.merk ?? ''; };
    for (const wann of ['pointerover', 'focusin']) this.fuss.addEventListener(wann, deute);
    for (const wann of ['pointerleave', 'focusout']) this.fuss.addEventListener(wann, () => { g.deutet = ''; });
    g.wurzel.append(this.kopf, this.liste, this.funk, this.karte, this.fuss, this.zettel);
  }

  /** Was die Bedienung gerade verdeckt, als Mitte und Größe in Bildpunkten. Schilder im Bild weichen dem aus. */
  belegt: { x: number; y: number; w: number; h: number }[] = [];

  zeige(): void {
    gleiche(this.kopf, this.maleKopf()); gleiche(this.liste, this.maleListe()); gleiche(this.funk, this.maleFunk()); gleiche(this.fuss, this.maleFuss());
    this.maleKarte();
    this.belegt = [...this.g.wurzel.querySelectorAll('.verbaende, .gfunk > *, .glage, .gleiste, .befehle, .gzeit, .gpause')].map(e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; });
  }

  /** Kurzer Grund am Zeiger, warum etwas nicht geht. Ohne Maus steht er über der Befehlsleiste. */
  sage(text: string): void { this.zettel.textContent = text; this.zettelBis = text ? performance.now() + 2500 : 0; }
  /** In jedem Bild: Der Grund wandert mit der Maus. `jetzt` gilt nur für dieses Bild. */
  folge(jetzt = ''): void {
    const { zettel, g } = this, an = jetzt || (performance.now() < this.zettelBis ? zettel.textContent : '');
    if (zettel.hidden === !!an) zettel.hidden = !an;
    if (!an) return;
    if (jetzt && zettel.textContent !== jetzt) { zettel.textContent = jetzt; this.zettelBis = 0; }
    const m = g.maus, b = zettel.offsetWidth;
    zettel.style.transform = `translate(${Math.max(8, Math.min(innerWidth - b - 8, m ? m.x + 18 : (innerWidth - b) / 2))}px, ${m ? Math.min(innerHeight - 90, m.y + 20) : innerHeight * 0.62}px)`;
  }

  /* ---------- Kopf ---------- */

  private maleKopf(): HTMLElement {
    const { g } = this, { lauf } = g, { k, wir, phase } = lauf, kaempft = phase === 'gefecht';
    const tempo = (n: 1 | 2) => h('button', { class: 'taste', 'aria-pressed': String(lauf.tempo === n && !lauf.pause), title: `Tempo ${n} (Taste ${n})`, onclick: () => g.tue({ art: 'tempo', stufe: n }) }, `${n}×`);
    return h('header', { class: 'gkopf' },
      h('div', { class: 'titel' }, h('b', {}, this.titel), h('small', {}, KOPF[phase](wir))),
      h('div', { class: 'gviertel' }, ...viertelstaende(k, wir).map(v => {
        const [art, zeichen, wort] = v.umkaempft ? ['offen', '✕', BESITZ.offen] : v.deins ? ['wir', '■', BESITZ.wir] : ['die', '◆', BESITZ.die], p = Math.round(v.deinAnteil);
        return h('button', { class: `vt ${art}${v.ziel ? ' ziel' : ''}${v.wankt ? ' wankt' : ''}`, 'data-merk': `vt-${v.nr}`, title: v.ziel ? BESITZ.darum : '', onclick: () => g.fahreZu(lauf.stadt.viertel[v.nr].mitte) },
          h('span', {}, h('b', {}, v.name, v.ziel && h('i', { class: 'zielwort' }, BESITZ.ziel)), h('small', {}, h('u', {}, zeichen), ` ${wort}`)),
          h('span', { class: 'stand', role: 'meter', 'aria-label': `${v.name}, dein Anteil`, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': p }, h('i', { style: `width:${p}%` }), h('u', { style: `left:${p}%` })));
      })),
      h('div', { class: `guhr${letzteMinute(k) ? ' eilt' : ''}` }, h('small', {}, 'Noch'), h('b', {}, uhrzeit(Math.ceil(Math.max(0, DAUER - lauf.sekunden))))),
      kaempft && h('div', { class: 'gtempo' }, h('button', { class: 'taste', 'aria-pressed': String(lauf.pause), 'aria-label': 'Pause', title: 'Pause (Leertaste)', onclick: () => g.tue({ art: 'pause' }) }, h('i', { class: 'z-pause' })), tempo(1), tempo(2)),
      h('button', { class: 'taste gmenue', 'data-merk': 'menue', 'aria-label': 'Menü', title: 'Menü (Esc)', onclick: () => g.oeffneMenue() }, '☰'),
      kaempft && lauf.pause && h('p', { class: 'gpause', role: 'status', 'data-merk': 'pause' }, PAUSE));
  }

  /* ---------- Verbände ---------- */

  private maleListe(): HTMLElement {
    const { g } = this, { lauf } = g, da = new Map(verbandsansichten(lauf.k, lauf.wir).filter(v => v.deiner).map(v => [v.nr, v]));
    for (const v of da.values()) this.gekannt.set(v.nr, v);
    const an = lauf.general, { kraft, weicht, knapp } = kraftstand(lauf.k, lauf.wir), n = Math.ceil(kraft);
    return h('aside', { class: 'verbaende', 'aria-label': LISTE.titel }, h('h2', {}, LISTE.titel),
      lauf.phase === 'gefecht' && h('p', { class: `gkraft${knapp ? ' knapp' : ''}`, 'data-merk': 'kraft', title: LISTE.weicht }, h('small', {}, LISTE.kraft), h('span', { role: 'meter', 'aria-label': LISTE.kraft, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': n }, h('i', { style: `width:${n}%` }), h('u', { style: `left:${Math.round(weicht)}%` })), h('b', {}, String(n))),
      ...[...this.gekannt].map(([nr, wer]) => { const v = da.get(nr); return v && v.haltung !== 'ergeben' ? this.zeile(v) : h('p', { class: 'verband weg', 'data-merk': `v-${nr}` }, artbild(wer.art), h('span', { class: 'was' }, h('b', {}, wer.name), h('small', {}, v ? lagewort(v) : LISTE.weg))); }),
      ...lauf.barrikaden().map(b => h('button', { class: `verband sperre${lauf.barrikade === b.nr ? ' an' : ''}`, 'data-merk': `b-${b.nr}`, 'aria-pressed': String(lauf.barrikade === b.nr), onclick: (e: MouseEvent) => { lauf.waehleBarrikade(b.nr); if (e.detail === 2) g.fahreZu(lauf.stadt.stellen[b.stelle].felder[0]); g.zeigeAn(); } }, artbild('barrikade'), h('span', { class: 'was' }, h('b', {}, AUFSTELLUNG.stehen), h('small', {}, lauf.stadt.stellen[b.stelle].name)))),
      lauf.phase === 'gefecht' && h('button', { class: `general${an ? ' an' : ''}`, 'data-merk': 'general', role: 'switch', 'aria-checked': String(an), title: 'Taste G', onclick: () => g.tue({ art: 'general' }) }, h('span', { class: 'gschalter' }), h('span', {}, h('b', {}, GENERAL.name, h('kbd', {}, 'G')), h('small', {}, setzeEin([GENERAL.hilfe, ''], { g: generalname(lauf) })[0]))));
  }
  private zeile(v: Verbandsansicht): HTMLElement {
    const { g } = this, { lauf } = g, an = lauf.auswahl.includes(v.nr), staerke = Math.round(v.staerke), mut = Math.ceil((v.moral ?? 0) / 20), wort = lagewort(v, lauf.phase === 'aufstellung'), wankt = (v.moral ?? 100) < 30;
    return h('button', { class: `verband${an ? ' an' : ''}${v.unterBeschuss ? ' feuer' : ''}`, 'data-merk': `v-${v.nr}`, 'aria-pressed': String(an), 'aria-label': `${v.name}, Stärke ${staerke}, Moral ${Math.round(v.moral ?? 0)}, ${wort}`, onclick: (e: MouseEvent) => { if (e.detail === 2) { lauf.waehle([v.nr]); g.fahreZu(v.lage); } else lauf.waehle([v.nr], e.shiftKey); g.zeigeAn(); } },
      artbild(v.art), h('span', { class: 'was' }, h('b', {}, v.name), h('small', {}, wort)),
      h('span', { class: 'werte' }, h('span', { class: 'kraft' }, h('i', { style: `width:${staerke}%` })), h('span', { class: `mut${wankt ? ' wankt' : ''}` }, ...[0, 1, 2, 3, 4].map(i => h('i', { class: i < mut ? 'voll' : '' })), wankt && h('u', {}, '▼'))),
      h('b', { class: 'zahl' }, String(staerke)));
  }

  /* ---------- Funk ---------- */

  private maleFunk(): HTMLElement {
    const { zettel } = this.g.funk;
    return h('aside', { class: 'gfunk', 'aria-label': 'Funk', 'aria-live': 'polite' }, ...zettel.map((z, i) => {
      const { wo, sekunde, text } = z.spruch, eig = { class: `papier${i === zettel.length - 1 ? ' neu' : ''}${z.spruch.schwer ? ' schwer' : ''}`, 'data-merk': `z-${z.nr}` }, inhalt = [h('small', {}, uhrzeit(sekunde)), text];
      return wo ? h('button', { ...eig, title: 'Dorthin schauen', onclick: () => this.g.fahreZu(wo) }, ...inhalt) : h('p', eig, ...inhalt);
    }));
  }

  /* ---------- Unten ---------- */

  private maleFuss(): HTMLElement {
    const { g } = this, { lauf } = g, { phase } = lauf, rat = leitzeile(lauf), wer = rat?.anlass, vorsicht = g.probe?.hinweis;
    return h('footer', { class: 'gfuss' },
      phase === 'aufstellung' ? h('div', { class: 'befehle stellt', 'data-merk': 'stellt' }, h('p', { class: 'grat', role: 'status' }, rat && satz(rat.zeile), h('small', {}, AUFSTELLUNG.karte)), h('button', { class: 'taste', title: 'Taste P', onclick: () => g.tue({ art: 'plan' }) }, AUFSTELLUNG.plan), h('button', { class: 'taste haupt gross', title: 'Taste B', onclick: () => g.tue({ art: 'beginne' }) }, AUFSTELLUNG.los))
      : phase === 'gefecht' && h('div', { class: 'gleiste', 'data-merk': 'gleiste' },
        (vorsicht || rat) && h('p', { class: `grat${rat?.eilt ? ' eilt' : ''}`, role: 'status', 'data-merk': 'grat' }, rat?.eilt || !vorsicht ? satz(rat!.zeile) : satz([vorsicht, '']), wer && !vorsicht && h('button', { class: 'taste', title: 'Taste N', onclick: () => g.tue({ art: 'anlass' }) }, HINSEHEN), rat?.plan && !vorsicht && h('button', { class: 'taste', title: 'Taste P', onclick: () => g.tue({ art: 'plan' }) }, NACH_PLAN)),
        h('div', { class: 'befehle' }, this.wer(), ...BEFEHLE.map(b => this.befehl(b)))),
      this.zeitleiste());
  }
  private wer(): HTMLElement {
    const leute = this.g.lauf.gewaehlte(), [eins] = leute, viertel = eins && this.viertelVon.get(this.g.lauf.feld(eins.lage));
    const [name, dazu] = !eins ? NIEMAND : leute.length > 1 ? [`${leute.length} Verbände`, leute.map(v => v.name).join(', ')] : [eins.name, [viertel, DECKUNG[eins.deckung]].filter(x => x).join(', ')];
    return h('div', { class: 'wer' }, eins ? artbild(eins.art) : null, h('span', {}, h('b', {}, name), h('small', {}, dazu)));
  }
  private befehl(b: Befehlsart): HTMLElement {
    const { g } = this, { lauf } = g, [name, hilfe] = BEFEHLSTEXTE[b], aus = !lauf.auswahl.length || b === 'unterstuetzen' && !lauf.hatRohre();
    return h('button', { class: `befehl${lauf.befehl === b ? ' an' : ''}${aus ? ' aus' : ''}`, 'data-merk': b, 'aria-pressed': String(lauf.befehl === b), 'aria-disabled': String(aus), title: hilfe, onclick: () => g.tue({ art: 'befehl', befehl: b }) }, befehlsbild(b), h('span', {}, name), h('kbd', {}, tasteZu(b)));
  }
  private zeitleiste(): HTMLElement {
    const { lauf } = this.g, je = 0.75 * parseFloat(getComputedStyle(document.documentElement).fontSize), p = (n: number): string => `${(n * 100).toFixed(2)}%`;
    return h('div', { class: 'gzeit', 'data-merk': 'zeit' }, h('i', { class: 'lauf', style: `width:${p(lauf.sekunden / DAUER)}` }), lauf.sekunden > 0 && lauf.sekunden < 30 ? null : h('span', { class: 'anfang' }, 'Beginn'), // Sonst läuft der Strich durch das Wort
      ...zeitmarken(lauf, innerWidth, je).map(m => h('span', { class: `marke ${m.gut === null ? '' : m.gut ? 'wir' : 'die'}${m.knapp ? ' knapp' : ''}${m.links ? ' links' : ''}`, style: `left:${p(m.bei)}`, title: `${uhrzeit(m.sekunde)} ${m.text}` }, m.links && h('em', {}, `${m.text} `), zeichenZu(m), !m.links && h('em', {}, ` ${m.text}`))),
      zeigtEnde(lauf) && h('span', { class: 'ende' }, `Ende ${uhrzeit(DAUER)}`));
  }

  /* ---------- Kleine Lagekarte ---------- */

  ortAufKarte(x: number, y: number): Punkt {
    const r = this.karte.getBoundingClientRect(), { breite, hoehe } = this.g.lauf.stadt, grenze = (n: number, bis: number): number => Math.max(0, Math.min(bis - 1, n));
    return this.dreh([grenze((x - r.x) / r.width * breite - 0.5, breite), grenze((y - r.y) / r.height * hoehe - 0.5, hoehe)]);
  }
  private maleKarte(): void {
    const { lauf, buehne } = this.g, { stadt, k, wir } = lauf, zustand = stadtzustand(k, wir), fuer = `${zustand.haeuser.join('')}${zustand.bruecke}`, c = this.karte.getContext('2d')!;
    const start = (x: CanvasRenderingContext2D): void => { x.setTransform(FEIN, 0, 0, FEIN, FEIN / 2, FEIN / 2); };
    if (fuer !== this.planFuer) { this.planFuer = fuer; const p = this.plan.getContext('2d')!; start(p); maleStadt(p, stadt, this.dreh, zustand); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.plan, 0, 0); start(c);
    for (const v of verbandsansichten(k, wir)) {
      const [x, y] = this.dreh(v.lage);
      c.globalAlpha = v.gesehenVor ? 0.5 : 1; c.fillStyle = v.deiner ? FARBE.wirTinte : '#c4681f'; c.strokeStyle = lauf.auswahl.includes(v.nr) ? '#1b1a16' : '#fff8e6'; c.lineWidth = 0.45;
      c.beginPath(); if (v.deiner) c.rect(x - 1.3, y - 1.3, 2.6, 2.6); else { c.moveTo(x, y - 1.9); c.lineTo(x + 1.9, y); c.lineTo(x, y + 1.9); c.lineTo(x - 1.9, y); c.closePath(); } c.fill(); c.stroke();
    }
    c.globalAlpha = 1; c.strokeStyle = '#1b1a16'; c.lineWidth = 0.5; c.beginPath();
    buehne.blick.ausschnitt().map(this.dreh).forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.closePath(); c.stroke();
  }
}
