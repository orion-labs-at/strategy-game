import './buch.css';
import { AEMTER, AMTLISTE, ANTRITT, BERATERIN, datum, fuelle, millionen, PARTEIEN, URTEILSTEXTE, urteilswerte, WAREN, WERKGELD, WERKLISTE, WERKTEXTE, zehntelProzent, type Amtsurteil, type Amtszeitansicht, type Werk, type Werkangebot } from '../schnittstelle';
import { fotografiereStrasse, verkehrIm, type Strasse } from '../ansicht/strassenfoto';
import { werkstudio } from '../ansicht/werkfoto';
import { bild, ganz, h, menge } from './buero/baustein';
import { flaggenbild } from './dom';
import type { Leitstand } from './leitstand';
import { koerper, ministerbild } from './minister';
import { beraterinbild, gegnerbild } from './portraet';
import { stoffsatz } from './werktafel';

/** Größe der Fotos und der kleinen Bilder vom Bau */
const FOTO = [560, 680] as const, KLEIN = [140, 170] as const;
/** So weit ist der Bau auf den kleinen Bildern. 1 ist das große. */
const BAUSTUFEN = [0.15, 0.55] as const;
/** So lange nach dem Aufschlagen baut niemand. Sonst träfe der zweite Klick eines Doppelklicks. */
const SCHONFRIST_MS = 500;
/** So lange legt sich nach dem ersten Spatenstich nichts über die Baustelle. */
const ZUSEHEN_MS = 30_000;
const T = URTEILSTEXTE, amtszeit = (nr: number): string => `${T.amtszeit[nr - 1] ?? `${nr}.`} Amtszeit`;
/** Was ein Foto und die Zahlen darunter brauchen */
type Stand = Pick<Amtsurteil['bestand'], 'truemmer' | 'wohnungen' | 'einwohner' | 'monat'> & { wann: string };
const STRASSE = [780, 495] as const;
/** Das Wichtige an einem Grund steht fett: was nach dem Doppelpunkt kommt, sonst Namen, Zitate und Zahlen. Jahre und „von 100“ zählen nicht. */
function betont(text: string): Node[] {
  const teile = text.match(/^(.+?: )(.+)$/)?.slice(1) ?? text.split(/(„[^“]+“|^.+(?= steht\.)|\b(?!100\b|19\d\d\b)\d+(?:\.\d{3})*(?:,\d)?(?: %)?)/);
  return teile.map((x, i) => i % 2 ? h('b', {}, x) : document.createTextNode(x));
}
const SEITE = ['links', 'in der Mitte', 'rechts'];

const STUHL = '<path d="M20 20q16-7 32 0l2 34H18Z" fill="#6f4a2c"/><path d="M25 25q11-4 22 0l1 24H24Z" fill="#8d6238"/><path d="M12 56h48l3 9H9Z" fill="#7d5532"/><path d="M12 65h6l1 23h-6ZM54 65h6l-1 23h-6Z" fill="#54371f"/><path d="M12 56h48" stroke="#a77a4a" stroke-width="1.4"/>';
const kurz = (w: Werkangebot): string => w.titel.split(' ')[0];

/**
 * Das Geschichtsbuch. Nach jeder Amtszeit steht darin ihr Urteil: links dieselbe Straße damals und heute, rechts Titel und Gründe.
 * Nach einem Sieg folgt die nächste Doppelseite: links die Vereidigung, rechts die leere Seite und drei Entwürfe dafür. Solange das Buch offen liegt, steht die Zeit.
 */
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
  /** Straßenfotos, je Farbe und Straße eines */
  private readonly strassen = new Map<string, HTMLCanvasElement>();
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
  vergiss(): void { this.strassen.clear(); this.einzeln.clear(); if (this.offen) this.dialog.close(); }

  /** Gibt es gerade eine leere Seite, die auf dich wartet? */
  get wartet(): boolean { return !this.offen && this.leitstand.spiel.werkangebot().length > 0; }

  oeffne(): void {
    const { leitstand } = this, a = leitstand.spiel.amtszeit(), angebote = leitstand.spiel.werkangebot();
    if (!this.offen && a && angebote.length) this.projektwahl(a, angebote);
  }

  private projektwahl(a: Amtszeitansicht, angebote: Werkangebot[]): void {
    this.a = a;
    this.angebote = angebote;
    this.bereite();
    this.schlage('projektwahl', this.links(a), this.rechts(a));
    this.nimm(angebote.find(w => w.rat || w.guenstig) ?? angebote[0]);
    this.dialog.querySelector<HTMLElement>('[aria-checked=true]')?.focus({ preventScroll: true });
  }

  /** Schlägt eine Doppelseite auf. Liegt das Buch schon offen, wird geblättert. */
  private schlage(name: string, ...blaetter: HTMLElement[]): void {
    this.leitstand.warum.zeige(null);
    this.seiten.className = `seiten ${name}`;
    this.seiten.replaceChildren(...blaetter);
    if (!this.offen) this.dialog.showModal();
    this.leitstand.ton.spiele('papier');
    this.frischBis = performance.now() + SCHONFRIST_MS;
  }

  /* ---------- Das Urteil ---------- */

  /** Die Seite einer Amtszeit. `danach`: Eben wurde gewählt, dahinter wartet die nächste Seite. Sonst wird nur nachgelesen. */
  urteil(u = this.leitstand.spiel.urteile().at(-1), danach = false): void {
    if (this.offen || !u) return;
    const w = urteilswerte(u.titel), witzig = !w.ernst && Object.keys(this.leitstand.satire.tafeln).length > 0;
    this.schlage('urteil', this.bilanz(u, witzig), this.spruch(u, witzig, danach));
    if (this.seiten.querySelector('.strassen')) this.fotografiere(u);
    this.dialog.querySelector<HTMLElement>('.haupt')?.focus({ preventScroll: true });
  }

  private davor(u: Amtsurteil): Amtsurteil | undefined { const alle = this.leitstand.spiel.urteile(); return alle[alle.indexOf(u) - 1]; }
  /** Womit die Amtszeit begann: das Ende der vorigen oder der erste Tag */
  private anfang(u: Amtsurteil): Stand {
    const vorige = this.davor(u)?.bestand;
    if (vorige) return { ...vorige, wann: datum(vorige.monat) };
    const { zeilen, damals } = this.leitstand.spiel.vergleich(), n = (name: string): number => zeilen.find(z => z.name === name)!.damals;
    return { monat: 0, wann: damals, truemmer: n('Trümmerfelder'), wohnungen: ['Notwohnung', 'Siedlungshaus', 'Gutes Wohnhaus'].map(n), einwohner: n('Einwohner') };
  }

  /** `jetzt`: Alt oder neu aufgebaut ist nur zu sehen, wo es sicher stimmt, also auf der jüngsten Seite. */
  private strasse({ truemmer, wohnungen, monat }: Omit<Stand, 'wann'>, jetzt: boolean): Strasse {
    const { spiel } = this.leitstand, fertig = spiel.staedte().filter(s => s.innenstadt.stand === 'fertig').map(s => s.innenstadt.stil), neu = fertig.filter(s => s === 'neu').length;
    return {
      ruinen: truemmer, wohnungen, verkehr: verkehrIm(1950 + monat / 12, wohnungen), turm: spiel.werke().some(w => w.was === 'fernsehturm' && w.fortschritt >= 1 && Array.from({ length: monat + 1 }, (_, m) => datum(m)).includes(w.fertig ?? '')),
      ...jetzt && fertig.length > 0 && { stil: neu * 2 > fertig.length ? 'neu' : 'alt' },
    };
  }
  private paar(u: Amtsurteil): readonly [Strasse, Strasse] { const a = this.anfang(u); return [this.strasse(a, false), this.strasse(u.bestand, u === this.leitstand.spiel.urteile().at(-1))]; }
  private fotoname(s: Strasse): string { return this.leitstand.bildfarbe + JSON.stringify(s); }
  /** Erst liegt die Seite da, dann kommen die Abzüge. */
  private fotografiere(u: Amtsurteil): void {
    const paar = this.paar(u), zeige = (): void => paar.forEach((s, i) => { const b = this.strassen.get(this.fotoname(s)); if (b) this.seiten.querySelector(`[data-strasse="${i}"]`)?.replaceChildren(b); });
    zeige();
    const fehlt = paar.filter(s => !this.strassen.has(this.fotoname(s)));
    if (fehlt.length) setTimeout(() => { try { fotografiereStrasse(this.leitstand.bildfarbe, ...STRASSE, fehlt).forEach((b, i) => this.strassen.set(this.fotoname(fehlt[i]), b)); zeige(); } catch (e) { console.error(e); } }, 30);
  }

  private bilanz(u: Amtsurteil, witzig: boolean): HTMLElement {
    const a = this.anfang(u), b: Stand = { ...u.bestand, wann: datum(u.bis) }, paar = this.paar(u), summe = (l: readonly number[]): number => l.reduce((n, x) => n + x, 0), von = this.davor(u) ? this.davor(u)!.nr + 1 : u.von ? u.nr : 1;
    const foto = (s: Strasse, stand: Stand, i: number, text: string, witz: string | false) => h('figure', { class: `foto ${i ? 'heute' : 'damals'}` },
      h('div', { class: 'rahmen', 'data-strasse': i, role: 'img', 'aria-label': fuelle(T.strasse, { a: s.ruinen, b: summe(s.wohnungen) }) }), h('figcaption', {}, fuelle(text, { wann: stand.wann }), witz && ` ${witz}`));
    const zahl = (name: string, x: number, y: number, mio?: boolean) => h('div', {}, h('dt', {}, name), h('dd', {}, h('small', {}, `${mio ? millionen(x) : ganz(x)} → `), menge(y, mio)));
    const land = [a, b].some(x => x.truemmer + summe(x.wohnungen)), { staat } = this.leitstand.lage;
    return h('div', { class: 'blatt' },
      h('div', { class: 'kopfzeile' }, h('span', {}, von < u.nr ? fuelle(T.mehrere, { a: von, b: u.nr }) : amtszeit(u.nr)), h('span', {}, fuelle(T.zeit, { von: datum(u.von), bis: datum(u.bis) }))),
      land ? h('div', { class: 'strassen' }, foto(paar[0], a, 0, T.damals, witzig && T.autos[paar[0].verkehr]), foto(paar[1], b, 1, T.heute, witzig && (paar[0].verkehr === paar[1].verkehr ? paar[1].verkehr === 3 && T.autosWeiter : T.autos[paar[1].verkehr]))) : h('div', { class: 'vorsatz' }, flaggenbild(this.leitstand.spiel.profil().flagge, 120), h('strong', {}, staat.name)),
      h('dl', { class: 'zahlen' }, zahl(T.einwohner, a.einwohner, b.einwohner, this.leitstand.spiel.vergleich().zeilen.some(z => z.mio)), land && zahl(T.bessere, summe(a.wohnungen) - a.wohnungen[0], summe(b.wohnungen) - b.wohnungen[0]), land && zahl(T.truemmer, a.truemmer, b.truemmer)));
  }

  private spruch(u: Amtsurteil, witzig: boolean, danach: boolean): HTMLElement {
    const { leitstand } = this, w = urteilswerte(u.titel), verwaltet = u.titel === 'verwaltet' && u.ende === 'abwahl', dafuer = w.schwer ? 'schlecht' : 'gut', p = u.anteil === null ? '' : zehntelProzent(u.anteil).toFixed(1).replace('.', ',');
    const liste = (name: string, gruende: Amtsurteil['gruende']) => gruende.length > 0 && h('section', { class: 'gruende' }, h('h2', {}, name), h('ul', {}, ...gruende.map(g => h('li', {}, h('time', {}, datum(g.monat)), h('span', {}, ...betont(g.text))))));
    const knoepfe = danach ? [h('button', { class: 'neben', onclick: () => { this.dialog.close(); leitstand.schalteStaat(true, 'presse'); } }, T.chronik), h('button', { class: 'haupt', onclick: () => this.blaettere() }, leitstand.spiel.werkangebot().length ? T.umblaettern : T.weiter)] : [h('button', { class: 'haupt', onclick: () => this.dialog.close() }, T.zurueck)];
    return h('div', { class: 'blatt' },
      h('div', { class: 'kopfzeile' }, h('span', {}, T.kopf), h('span', {}, fuelle(T.ende[u.ende], { p }))),
      h('header', {}, h('h1', {}, w.titel), h('p', {}, verwaltet ? T.verwaltetVerloren : w.satz, witzig && !verwaltet && w.witz && ` ${w.witz}`)),
      ...w.ernst ? [liste(T.geschah, u.gruende)] : [liste(T.dafuer, u.gruende.filter(g => g.ton === dafuer)), liste(T.dagegen, u.gruende.filter(g => g.ton !== dafuer))],
      witzig && this.gegenstimme(u), witzig && h('p', { class: 'rand' }, T.rand[(u.nr - 1) % T.rand.length], h('small', {}, T.randVon)),
      h('div', { class: 'fuss' }, h('div', { class: 'knoepfe' }, ...knoepfe)),
      h('p', { class: 'seitenzahl' }, String(u.nr)));
  }

  /** Wer gegen dich antrat, hat das letzte Wort. Nur zur jüngsten Wahl weiß das Spiel noch, wer das war. */
  private gegenstimme(u: Amtsurteil): HTMLElement | false {
    const { spiel } = this.leitstand, g = u.ende === 'sturz' || spiel.urteile().at(-1) !== u ? null : spiel.wahlabend(false)?.gegner, sieg = u.ende === 'sieg', daecher = g?.partei === 'arbeiterpartei' && (u.titel === 'baumeister' || u.titel === 'dach');
    return !!g && !g.ruhig && h('section', { class: 'gegen' }, gegnerbild(g.partei, sieg ? 'geknickt' : 'zuversichtlich'),
      h('p', {}, `„${sieg ? daecher ? T.daecher : T.gegen[g.partei] : T.gegenSieg}“`, h('small', {}, fuelle(sieg ? T.unterlegen : T.gewaehlt, { ganz: g.ganz, partei: PARTEIEN[g.partei].name, wann: datum(u.bis) }))));
  }

  /** Von der Seite der alten Amtszeit zur nächsten. In Europa und ohne Bauplatz ist das Buch hier zu Ende. */
  private blaettere(): void {
    if (performance.now() < this.frischBis) return;
    const a = this.leitstand.spiel.amtszeit(), angebote = this.leitstand.spiel.werkangebot();
    if (a && angebote.length) this.projektwahl(a, angebote); else this.dialog.close();
  }

  /** Kein Witz, wenn der Schalter aus ist oder die Lage ernst. */
  private get witzig(): boolean { return this.leitstand.einstellungen.satire && this.angebote.some(w => w.satz); }

  /* ---------- Links: die Vereidigung ---------- */

  private links(a: Amtszeitansicht): HTMLElement {
    const { witzig } = this, da = a.minister.filter(m => m.person), frei = a.minister.findIndex(m => !m.person);
    const reihe = da.length ? a.minister.map(m => m.person ? bild(`eid-${m.person}`, '0 0 72 88', koerper(m.person, 'ruhig')) : bild('stuhl', '0 0 72 88', STUHL, 'stuhl')) : [beraterinbild(BERATERIN.name)];
    const eid = (wer: string, satz: string) => h('li', {}, h('b', {}, wer), witzig && `„${satz}“`);
    return h('div', { class: 'blatt' },
      h('div', { class: 'kopfzeile' }, h('span', {}, amtszeit(a.nr)), h('span', {}, a.seit)),
      h('figure', { class: 'foto' }, h('div', { class: 'leute' }, ...reihe), h('figcaption', {}, ANTRITT.bildunterschrift, da.length > 0 && ` ${ANTRITT.eingespielt}`, witzig && ` ${ANTRITT.bildwitz}`)),
      h('ul', { class: 'eid' }, ...da.map(m => eid(`${m.name}, ${AEMTER[m.amt].name}`, m.satz)),
        da.length > 0 && frei >= 0 && h('li', {}, h('b', {}, fuelle(ANTRITT.leer, { seite: SEITE[frei] })), witzig && ANTRITT.leerWitz),
        da.length < 2 && eid(`${BERATERIN.name}, ${BERATERIN.amt}`, ANTRITT.beraterin)),
      h('p', { class: 'ziel' }, a.ziel),
      h('section', { class: 'wuensche' }, h('h2', {}, ANTRITT.wuensche), h('ol', {}, ...a.wuensche.filter(w => w.was !== 'dank').map(w => h('li', { class: w.steht ? 'ja' : '' }, h('span', {}, w.titel, w.steht && h('span', { role: 'img', 'aria-label': 'ist schon so' }, ' ✓')), h('time', {}, w.gilt ? 'jetzt' : `ab ${w.ab}`))))),
      a.armee && h('p', { class: 'armee' }, a.armee));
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
      (w.rat || w.guenstig) && h('span', { class: `rat${w.rat ? '' : ' guenstig'}` }, w.guenstig ? WERKGELD.guenstig : minister.some(m => m.person) ? WERKTEXTE.rat : WERKTEXTE.ratAllein),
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
