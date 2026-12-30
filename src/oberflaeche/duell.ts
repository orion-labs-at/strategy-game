import { DUELLRAHMEN as T, fuelle, GEGNERRAHMEN, zitat, type Duellansicht, type Duellantwort, type Folge, type Gegenkandidat } from '../schnittstelle';
import { gleiche, h } from './buero/baustein';
import type { Leitstand } from './leitstand';
import { buergerbild, studiobild } from './portraet';

/** Eine neue Frage nimmt so lange keine Antwort an. Sonst gibt der zweite Klick eines Doppelklicks sie gleich mit. */
const SCHONFRIST_MS = 700;
const ZEICHEN = { du: '✓', sie: '✗', offen: '=' } as const;
/** Gewonnen ist erst mit zwei Runden. Auch ein 1 zu 0 bleibt deshalb offen. */
const ERGEBNIS = { gut: ['du', 'Gewonnen'], offen: ['offen', 'Bleibt offen'], schlecht: ['sie', 'Verloren'] } as const;
/** Die Zahl rutscht nie allein in die nächste Zeile. */
const zusammen = (text: string): string => text.replace(/ (?=[+−]\d\S*$)/, '\u00a0');
/** Wo nichts geschieht, gibt es auch kein Zeichen. */
const NICHTS: Folge = { text: 'Nichts', gut: true };
const art = (f: Folge): string => f === NICHTS || f.text === T.folge.nichts ? '' : f.gut ? 'ja' : 'nein';
const folgenliste = (liste: readonly Folge[]) => h('ul', {}, ...(liste.length ? liste : [NICHTS]).map(f => h('li', { class: art(f) }, zusammen(f.text))));

/** Das Radiostudio vor der Wahl: drei Fragen, je zwei oder drei Antworten. Solange es offen ist, steht die Zeit. */
export class Duell {
  private readonly kasten = h('div', { class: 'inhalt' });
  private readonly dialog = h('dialog', { class: 'menue abend duell', 'aria-label': T.einladung.titel }, this.kasten);
  /** Was du eben gesagt hast. Bis du weitergehst, zeigt das Studio, wie es ankam. */
  private gesagt: { karte: Duellantwort; ernst: boolean } | null = null;
  private frischBis = 0;

  constructor(private readonly leitstand: Leitstand) {
    this.dialog.addEventListener('keydown', e => {
      // Eine gehaltene Eingabetaste liefe sonst durch die ganze Sendung.
      if (e.repeat) { if (e.key === 'Enter') e.preventDefault(); return; }
      const karte = this.gesagt || e.ctrlKey || e.metaKey || e.altKey ? undefined : this.sendung?.antworten[Number(e.key) - 1];
      if (karte) this.antworte(karte);
    });
    // Der zweite Klick eines Doppelklicks nähme sonst den Fokus mit auf eine Antwort.
    this.dialog.addEventListener('mousedown', e => { if (performance.now() < this.frischBis) e.preventDefault(); });
    this.dialog.addEventListener('close', () => {
      // Wer mitten in der Sendung geht, verliert nichts: Auch draußen steht die Uhr, bis er sie weiterlaufen lässt.
      if (this.sendung?.laeuft) leitstand.tue({ art: 'pause', an: true });
      // Den Knopf, der hierher führte, gibt es vielleicht nicht mehr.
      const hier = document.activeElement;
      if (hier === document.body || this.dialog.contains(hier)) leitstand.wurzel.querySelector<HTMLElement>('.buero:not([hidden])')?.focus({ preventScroll: true });
    });
    document.body.append(this.dialog);
  }

  get offen(): boolean { return this.dialog.open; }
  private get sendung(): Duellansicht | null { return this.leitstand.gegner?.duell ?? null; }
  /** Eine Sendung läuft, und du stehst vor der Tür. */
  get wartet(): boolean { return !this.offen && !!this.sendung?.laeuft; }

  /** Neue oder geladene Partie */
  vergiss(): void { if (this.offen) this.dialog.close(); }

  oeffne(): void {
    if (!this.wartet) return;
    this.leitstand.warum.zeige(null);
    this.gesagt = null;
    this.zeige();
    this.dialog.showModal();
    this.richteBlick();
  }

  /* ---------- Ablauf ---------- */

  private antworte(karte: Duellantwort): void {
    if (performance.now() < this.frischBis) return;
    const ernst = this.ernst;
    if (this.leitstand.befiehl(karte.aktion).ok) this.gesagt = { karte, ernst };
    this.weiter();
  }

  private weiter(): void { this.zeige(); this.richteBlick(); }

  private geheRaus(danach: () => void): void { this.dialog.close(); danach(); }

  /** Vor einer neuen Frage liegt der Fokus auf der Frage, damit niemand blind bestätigt, sonst auf dem Knopf, der weiterführt. */
  private richteBlick(): void {
    this.frischBis = performance.now() + (this.gesagt ? SCHONFRIST_MS / 2 : SCHONFRIST_MS);
    this.dialog.querySelector<HTMLElement>('.haupt, .duell-frage')?.focus({ preventScroll: true });
    this.dialog.scrollTop = 0;
  }

  /** Über Hunger und Kälte lacht auch im Studio niemand. */
  private get ernst(): boolean {
    const { hunger, kaelte } = this.leitstand.lage.staat, frage = this.sendung?.frage?.art;
    return hunger > 0 || kaelte > 0 || frage === 'hunger' || frage === 'kaelte';
  }

  /* ---------- Bild ---------- */

  private zeige(): void {
    const g = this.leitstand.gegner, d = g?.duell;
    if (!g || !d) return;
    const { gesagt } = this, vorbei = !gesagt && !d.laeuft, verliert = gesagt ? d.letzte!.wer === 'du' : d.ausgang === 'gut', ernst = gesagt?.ernst ?? this.ernst;
    gleiche(this.kasten, h('div', { class: 'inhalt', style: `--partei:${g.farbe}` },
      this.kopf(g, d, vorbei),
      h('div', { class: 'studio', 'data-merk': 'studio' },
        h('figure', { class: 'du', 'data-merk': 'du' }, studiobild('du'), h('figcaption', {}, 'Du')),
        h('div', { class: 'studio-mitte', 'data-merk': 'mitte' }, vorbei ? this.schluss(d) : gesagt ? this.gesagtes(gesagt.karte, d) : this.frage(g, d), !vorbei && this.pegel(d)),
        h('figure', { class: 'gegner', 'data-merk': 'gegner' }, studiobild(g.partei, ernst || verliert ? 'geknickt' : 'zuversichtlich'), h('figcaption', {}, g.ganz))),
      vorbei ? this.wirkung('Was sich bewegt hat', d.bilanz) : gesagt ? this.wirkung('So kommt es an', gesagt.karte.folgen, gesagt.karte.spaeter) : this.karten(d),
      this.fuss(d, vorbei)));
  }

  private kopf(g: Gegenkandidat, d: Duellansicht, vorbei: boolean): HTMLElement {
    const jetzt = this.gesagt ? d.letzte!.runde : d.runde, worte = { du: 'für dich', sie: `an ${g.kurz}`, offen: 'offen' };
    return h('header', { 'data-merk': 'kopf' }, h('h1', {}, T.einladung.titel),
      h('span', { class: `sendelampe${vorbei ? ' aus' : ''}` }, vorbei ? 'Sendeschluss' : 'Auf Sendung'),
      h('ol', { class: 'runden' }, ...d.verlauf.map((wer, i) => h('li', { class: `${wer ?? ''}${!vorbei && i + 1 === jetzt ? ' jetzt' : ''}`, title: `Runde ${i + 1}: ${wer ? worte[wer] : 'kommt noch'}` }, h('span', { class: 'bu-nur-vorlesen' }, `Runde ${i + 1}: ${wer ? worte[wer] : 'kommt noch'}`), h('i', { 'aria-hidden': 'true' }, wer ? ZEICHEN[wer] : String(i + 1))))),
      !vorbei && h('span', {}, fuelle(T.rundenzahl, { n: jetzt, von: d.runden })), h('strong', { class: 'spielstand' }, d.stand));
  }

  /** Die Moderation redet dazwischen, nur was in der Blase steht, sagt die Figur. */
  private frage(g: Gegenkandidat, d: Duellansicht): HTMLElement {
    const f = d.frage!, sie = f.wer === 'moderation', moderation = (text: string) => h('p', { class: 'moderation' }, h('span', { class: 'bu-nur-vorlesen' }, 'Die Moderation: '), zitat(text));
    return h('div', { class: 'duell-frage', tabindex: -1, 'data-merk': `frage-${d.runde}` }, d.runde === 1 && moderation(d.begruessung),
      h('div', { class: `blase ${f.wer}` }, h('p', { class: 'wer' }, sie ? 'Die Moderation fragt' : g.ganz), h('blockquote', {}, zitat(f.text)), f.nachsatz && h('p', {}, f.nachsatz)),
      f.danach && moderation(f.danach));
  }

  private gesagtes(karte: Duellantwort, d: Duellansicht): HTMLElement {
    return h('div', { class: 'blase du', 'data-merk': `gesagt-${d.letzte!.runde}` }, h('p', { class: 'wer' }, `Du: ${karte.rolle.replace(/^[✓!] /, '')}`), h('blockquote', {}, zitat(karte.satz)), this.stempel(karte.runde.wer, karte.runde.text));
  }

  private schluss(d: Duellansicht): HTMLElement {
    const [wer, wort] = ERGEBNIS[d.ausgang!];
    return h('div', { class: 'duell-schluss', 'data-merk': 'schluss' }, this.stempel(wer, wort), h('p', { role: 'status' }, d.schluss));
  }

  private stempel(wer: keyof typeof ZEICHEN, text: string): HTMLElement { return h('p', { class: `stempel ${wer}` }, `${ZEICHEN[wer]} ${text}`); }

  /** Der Pegel ist nur ein Bild. Was der Saal tut, steht als Satz darunter. */
  private pegel(d: Duellansicht): HTMLElement {
    return h('div', { class: 'pegel', 'data-merk': 'pegel' }, h('span', { id: 'duell-pegel' }, 'Beifall für dich'),
      h('div', { class: 'pegel-skala', role: 'meter', 'aria-labelledby': 'duell-pegel', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': d.beifall }, h('i', { style: `width:${d.beifall}%` })),
      h('p', { role: 'status' }, this.gesagt && d.letzte!.saal));
  }

  /** Was sofort geschieht und was später kommt, steht auf jeder Karte auf gleicher Höhe. So vergleicht man Zeile für Zeile. */
  private karten(d: Duellansicht): HTMLElement {
    return h('div', { class: 'duell-karten', 'data-merk': `karten-${d.runde}` }, ...d.antworten.map((a, i) => h('button', { 'data-merk': `karte-${i}`, onclick: () => this.antworte(a) },
      h('strong', {}, h('kbd', {}, String(i + 1)), a.rolle), h('q', {}, a.satz),
      h('div', {}, h('b', { class: `runde ${a.runde.wer}` }, `${ZEICHEN[a.runde.wer]} ${a.runde.text}`), folgenliste(a.folgen)),
      h('div', {}, h('small', {}, 'Später'), folgenliste(a.spaeter)))));
  }

  /** Wen es bewegt hat, mit Gesicht und Zahl. Was erst später kommt, liegt daneben und ist gestrichelt. */
  private wirkung(titel: string, jetzt: readonly Folge[], spaeter: readonly Folge[] = []): HTMLElement {
    const { gruppen } = this.leitstand.spiel.politik(), kachel = (f: Folge, dann = false) => {
      const [, wer = f.text, zahl] = /^(.*\S) ([+−]\d\S*)$/.exec(f.text) ?? [], gruppe = gruppen.find(x => wer.endsWith(x.name));
      return h('li', { class: `${art(f)}${dann ? ' dann' : ''}` }, gruppe && buergerbild(gruppe.nr, ''), h('span', {}, wer), zahl && h('b', {}, zahl));
    };
    return h('section', { class: 'duell-wirkung', 'data-merk': `wirkung-${titel}` }, h('h2', {}, titel), h('ul', {}, ...(jetzt.length ? jetzt : [NICHTS]).map(f => kachel(f)), ...spaeter.map(f => kachel(f, true))));
  }

  private fuss(d: Duellansicht, vorbei: boolean): HTMLElement {
    const { leitstand } = this;
    return h('div', { class: 'reihe fuss', 'data-merk': 'fuss' },
      vorbei && h('button', { class: 'taste haupt', 'data-merk': 'zurueck', onclick: () => this.geheRaus(() => leitstand.schalteStaat(false)) }, T.zurueck),
      vorbei && h('button', { class: 'taste', 'data-merk': 'zeitungen', onclick: () => this.geheRaus(() => leitstand.schalteStaat(true, 'presse')) }, T.zeitungen),
      this.gesagt && h('button', { class: 'taste haupt', 'data-merk': 'weiter', onclick: () => { if (performance.now() < this.frischBis) return; this.gesagt = null; this.weiter(); } }, d.laeuft ? T.weiter : T.ergebnis),
      !vorbei && h('p', { 'data-merk': 'regel' }, d.regel, h('small', {}, d.quelle)),
      d.laeuft && !this.gesagt && h('button', { class: 'verweis', 'data-merk': 'raus', title: `Die Uhr bleibt stehen. Mit „${GEGNERRAHMEN.studio}“ geht es weiter.`, onclick: () => this.dialog.close() }, 'Studio verlassen'),
      d.laeuft && !this.gesagt && h('span', { class: 'tastenhilfe', 'data-merk': 'tasten' }, d.antworten.length > 2 ? 'Taste 1, 2 oder 3' : 'Taste 1 oder 2'));
  }
}
