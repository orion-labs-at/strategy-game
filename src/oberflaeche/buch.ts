import './buch.css';
import { AEMTER, AMTLISTE, ANTRITT, BERATERIN, fuelle, WAREN, WERKLISTE, WERKTEXTE, type Amtszeitansicht, type Werk, type Werkangebot } from '../schnittstelle';
import { werkstudio } from '../ansicht/werkfoto';
import { bild, h } from './buero/baustein';
import type { Leitstand } from './leitstand';
import { koerper, ministerbild } from './minister';
import { beraterinbild } from './portraet';
import { stoffsatz } from './werktafel';

/** Größe der Fotos und der kleinen Bilder vom Bau */
const FOTO = [560, 680] as const, KLEIN = [140, 170] as const;
/** So weit ist der Bau auf den kleinen Bildern. 1 ist das große. */
const BAUSTUFEN = [0.15, 0.55] as const;
/** So lange nach dem Aufschlagen baut niemand. Sonst träfe der zweite Klick eines Doppelklicks. */
const SCHONFRIST_MS = 500;
/** So lange legt sich nach dem ersten Spatenstich nichts über die Baustelle. */
const ZUSEHEN_MS = 30_000;
const ORDNUNG = ['Erste', 'Zweite', 'Dritte', 'Vierte', 'Fünfte', 'Sechste'];
const SEITE = ['links', 'in der Mitte', 'rechts'];

const STUHL = '<path d="M20 20q16-7 32 0l2 34H18Z" fill="#6f4a2c"/><path d="M25 25q11-4 22 0l1 24H24Z" fill="#8d6238"/><path d="M12 56h48l3 9H9Z" fill="#7d5532"/><path d="M12 65h6l1 23h-6ZM54 65h6l-1 23h-6Z" fill="#54371f"/><path d="M12 56h48" stroke="#a77a4a" stroke-width="1.4"/>';
const kurz = (w: Werkangebot): string => w.titel.split(' ')[0];

/** Das Geschichtsbuch: links die Vereidigung, rechts die leere Seite und drei Entwürfe dafür. Solange es offen liegt, steht die Zeit. */
export class Buch {
  private readonly seiten = h('div', { class: 'seiten' });
  private readonly dialog = h('dialog', { class: 'buch', 'aria-label': 'Das Geschichtsbuch' }, this.seiten);
  private a: Amtszeitansicht | null = null;
  private angebote: Werkangebot[] = [];
  private gewaehlt: Werkangebot | null = null;
  private frischBis = 0;
  /** Fertige Aufnahmen, je Werk und Baustufe eine, in der Landesfarbe `bilderFuer` */
  private readonly bilder = new Map<string, HTMLCanvasElement>();
  private bilderFuer = '';
  /** Nach dem Laden einer Partie ist die Reihe oben leer, dann entsteht nur das eine Bild, das jemand braucht. */
  private readonly einzeln = new Map<string, HTMLCanvasElement>();

  constructor(private readonly leitstand: Leitstand) {
    // Wer den Knopf „Ins Geschichtsbuch“ noch gedrückt hält, hat noch nichts entschieden.
    this.dialog.addEventListener('keydown', e => { if (e.repeat && e.key === 'Enter') e.preventDefault(); });
    this.dialog.addEventListener('close', () => { const hier = document.activeElement; if (hier === document.body || this.dialog.contains(hier)) leitstand.fangeFokus(); });
    document.body.append(this.dialog);
  }

  get offen(): boolean { return this.dialog.open; }

  /** Neue oder geladene Partie */
  vergiss(): void { if (this.offen) this.dialog.close(); }

  /** Gibt es gerade eine leere Seite, die auf dich wartet? */
  get wartet(): boolean { return !this.offen && this.leitstand.spiel.werkangebot().length > 0; }

  oeffne(): void {
    const { leitstand } = this, a = leitstand.spiel.amtszeit(), angebote = leitstand.spiel.werkangebot();
    if (this.offen || !a || !angebote.length) return;
    this.a = a;
    this.angebote = angebote;
    this.bereite();
    leitstand.warum.zeige(null);
    this.seiten.replaceChildren(this.links(a), this.rechts(a));
    this.nimm(angebote.find(w => w.rat && !w.grund) ?? angebote.find(w => !w.grund) ?? angebote[0]);
    this.dialog.showModal();
    leitstand.ton.spiele('papier');
    this.frischBis = performance.now() + SCHONFRIST_MS;
    this.dialog.querySelector<HTMLElement>('[aria-checked=true]')?.focus({ preventScroll: true });
  }

  /** Kein Witz, wenn der Schalter aus ist oder die Lage ernst. */
  private get witzig(): boolean { return this.leitstand.einstellungen.satire && this.angebote.some(w => w.satz); }

  /* ---------- Links: die Vereidigung ---------- */

  private links(a: Amtszeitansicht): HTMLElement {
    const { witzig } = this, da = a.minister.filter(m => m.person), frei = a.minister.findIndex(m => !m.person);
    const reihe = da.length ? a.minister.map(m => m.person ? bild(`eid-${m.person}`, '0 0 72 88', koerper(m.person, 'ruhig')) : bild('stuhl', '0 0 72 88', STUHL, 'stuhl')) : [beraterinbild(BERATERIN.name)];
    const eid = (wer: string, satz: string) => h('li', {}, h('b', {}, wer), witzig && `„${satz}“`);
    return h('div', { class: 'blatt' },
      h('div', { class: 'kopfzeile' }, h('span', {}, `${ORDNUNG[a.nr - 1] ?? `${a.nr}.`} Amtszeit`), h('span', {}, a.seit)),
      h('figure', { class: 'foto' }, h('div', { class: 'leute' }, ...reihe), h('figcaption', {}, ANTRITT.bildunterschrift, witzig && ` ${ANTRITT.bildwitz}`)),
      h('ul', { class: 'eid' }, ...da.map(m => eid(`${m.name}, ${AEMTER[m.amt].name}`, m.satz)),
        da.length > 0 && frei >= 0 && h('li', {}, h('b', {}, fuelle(ANTRITT.leer, { seite: SEITE[frei] })), witzig && ANTRITT.leerWitz),
        da.length < 2 && eid(`${BERATERIN.name}, ${BERATERIN.amt}`, ANTRITT.beraterin)),
      h('p', { class: 'ziel' }, a.ziel),
      h('section', { class: 'wuensche' }, h('h2', {}, ANTRITT.wuensche), h('ol', {}, ...a.wuensche.filter(w => w.was !== 'dank').map(w => h('li', { class: w.steht ? 'ja' : '' }, h('span', {}, w.titel, w.steht && h('span', { role: 'img', 'aria-label': 'ist schon so' }, ' ✓')), h('time', {}, w.gilt ? 'jetzt' : `ab ${w.ab}`))))));
  }

  /* ---------- Rechts: die leere Seite ---------- */

  private rechts(a: Amtszeitansicht): HTMLElement {
    return h('div', { class: 'blatt' },
      h('header', { class: 'frage' }, h('h1', {}, fuelle(WERKTEXTE.ueberschrift, { n: a.nr })), h('p', {}, WERKTEXTE.unterzeile)),
      h('div', { class: 'entwuerfe', role: 'radiogroup', 'aria-label': WERKTEXTE.termin }, ...this.angebote.map((w, i) => this.karte(w, i))),
      h('div', { class: 'fuss' }, h('p', { role: 'status' }), h('div', { class: 'knoepfe' },
        h('button', { class: 'neben', onclick: () => this.dialog.close() }, WERKTEXTE.spaeter), h('button', { class: 'haupt', onclick: () => this.baue() }))),
      h('p', { class: 'seitenzahl' }, String(a.nr)));
  }

  /** Je Karte sagt ein anderer am Tisch etwas dazu. */
  private karte(w: Werkangebot, i: number): HTMLElement {
    const { witzig } = this, { minister } = this.a!, sagt = witzig ? w.stimmen.find(s => s.amt === AMTLISTE[i]) ?? null : null, id = `werk-${w.was}`;
    return h('button', { class: `entwurf${w.grund ? ' geht-nicht' : ''}`, role: 'radio', 'data-werk': w.was, 'aria-labelledby': `${id}-name`, 'aria-describedby': `${id}-text`, onclick: () => this.nimm(w), onkeydown: (e: KeyboardEvent) => this.taste(e, i) },
      h('span', { class: 'bild' }, this.rahmen(w.was, 1), h('span', { class: 'stufen' }, ...BAUSTUFEN.map(f => this.rahmen(w.was, f)))),
      w.rat && h('span', { class: 'rat' }, minister.some(m => m.person) ? WERKTEXTE.rat : WERKTEXTE.ratAllein),
      h('span', { class: 'text' }, h('strong', { id: `${id}-name` }, w.titel),
        h('span', { class: 'mehr', id: `${id}-text` }, witzig && w.satz && h('em', {}, w.satz), h('span', { class: 'bringt' }, w.bringt),
          ...w.steht ? [h('span', { class: 'kostet' }, `${WERKTEXTE.steht} `, h('b', {}, w.steht))] : [h('span', { class: 'kostet' }, 'Kostet ', h('b', {}, `${w.rate} Geld`), ` im Monat. ${w.kosten}`), h('span', { class: 'paar' }, h('span', { class: 'kostet' }, 'Dazu je Stufe ', h('b', {}, stoffsatz(w.stoff))), h('span', { class: 'kostet' }, 'Fertig ', h('b', {}, w.fertig)))],
          !w.steht && !w.vorDerWahl && h('span', { class: 'spaet' }, WERKTEXTE.zuSpaet)),
        sagt && h('span', { class: 'sagt' }, ministerbild(sagt.person), h('span', {}, h('b', {}, minister.find(m => m.amt === sagt.amt)!.name), ` „${sagt.satz}“`))));
  }

  private nimm(w: Werkangebot, fokus = false): void {
    this.gewaehlt = w;
    for (const k of this.seiten.querySelectorAll<HTMLElement>('.entwurf')) { const an = k.dataset.werk === w.was; k.setAttribute('aria-checked', String(an)); k.tabIndex = an ? 0 : -1; if (an && fokus) k.focus({ preventScroll: true }); }
    this.sage(w.grund);
    const haupt = this.seiten.querySelector<HTMLButtonElement>('.haupt')!;
    haupt.textContent = fuelle(WERKTEXTE.bauen, { titel: kurz(w) });
    haupt.disabled = !!w.grund;
  }

  private sage(grund: string | null): void { const p = this.seiten.querySelector('.fuss p')!; p.textContent = grund ?? `${fuelle(WERKTEXTE.lager, { vorrat: this.angebote[0].stoff.waren.map(w => `${w.lager} ${WAREN[w.ware].name}`).join(' und ') })} ${WERKTEXTE.fuss}`; p.className = grund ? 'nein' : ''; }

  private taste(e: KeyboardEvent, i: number): void {
    const weiter = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], n = this.angebote.length;
    if (weiter) this.nimm(this.angebote[(i + weiter + n) % n], true);
    else if (e.key === 'Enter' && !e.repeat) this.baue();
    else return;
    e.preventDefault();
  }

  private baue(): void {
    const { leitstand, gewaehlt: w } = this;
    if (!w || w.grund || performance.now() < this.frischBis) return;
    const e = leitstand.tue({ art: 'grosswerk', was: w.was });
    if (!e.ok) { this.sage(e.grund); return; }
    this.dialog.close();
    leitstand.schlange.ruhe(ZUSEHEN_MS);
    leitstand.zeigeWerk(w.was);
  }

  /* ---------- Fotos ---------- */

  /** Abzug vom fertigen Werk, für Auskunft und Einladung */
  foto(was: Werk): HTMLCanvasElement {
    const farbe = this.leitstand.bildfarbe, k = h('canvas', { width: FOTO[0] / 2, height: FOTO[1] / 2, class: 'werkbild', 'aria-hidden': 'true' });
    let b = this.bilderFuer === farbe ? this.bilder.get(`${was}-1`) : this.einzeln.get(farbe + was);
    try { if (!b) { const studio = werkstudio(farbe, ...FOTO); b = studio.bild(was, 1); studio.ende(); this.einzeln.set(farbe + was, b); } k.getContext('2d')!.drawImage(b, 0, 0, k.width, k.height); } catch (e) { console.error(e); }
    return k;
  }

  private rahmen(was: Werk, stufe: number): HTMLElement { const r = h('span', { class: 'rahmen', 'data-foto': `${was}-${stufe}` }), b = this.bilder.get(`${was}-${stufe}`); if (b) r.append(b); return r; }

  /** Nimmt eins nach dem anderen auf, damit nichts ruckelt. Der Wahlabend stößt es an, dann liegen die Bilder beim Aufschlagen meist schon da. */
  bereite(): void {
    const farbe = this.leitstand.bildfarbe;
    if (this.bilderFuer === farbe) return;
    this.bilderFuer = farbe;
    this.bilder.clear();
    let studio: ReturnType<typeof werkstudio>;
    try { studio = werkstudio(farbe, ...FOTO); } catch (e) { console.error(e); return; }
    const liste = [1, ...BAUSTUFEN].flatMap(stufe => WERKLISTE.map(was => ({ was, stufe })));
    const weiter = (): void => {
      const x = liste.shift();
      if (!x || this.bilderFuer !== farbe) { studio.ende(); return; }
      let b = studio.bild(x.was, x.stufe);
      if (x.stufe < 1) { const k = h('canvas', { width: KLEIN[0], height: KLEIN[1] }); k.getContext('2d')!.drawImage(b, 0, 0, ...KLEIN); b = k; }
      const name = `${x.was}-${x.stufe}`;
      this.bilder.set(name, b);
      this.seiten.querySelector(`[data-foto="${name}"]`)?.replaceChildren(b);
      setTimeout(weiter, 30);
    };
    setTimeout(weiter, 30);
  }
}
