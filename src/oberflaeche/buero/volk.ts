import { laune, LAUNEN } from '../../ansicht/stimmungsbild';
import { ANTRITT, fuelle, ganzeProzent, GEGNERRAHMEN, imBezirk, WUNSCHZETTEL, type Amtszeitansicht, type BezirkAnsicht, type Gruppe, type Registerzeile, type Wunschzeile } from '../../schnittstelle';
import { gegnerbild } from '../portraet';
import { folgenzeile, ganz, gruendeliste, h, inMonaten, mitZeichen, nochMonate, pfeil, svg, zehntel } from './baustein';
import type { Buero, Seite, Ziel } from './blatt';
import { draengendster } from './drang';
import { gesicht } from './zeichnung';
import { launenfeld } from './wandkarte';

/** Das ganze Land steht wie ein eigener Bezirk in der Tafel. */
const LAND = -1;
const VERLAUF = { monate: 48, breite: 260, hoehe: 74, von: 20, bis: 80 };

/** Tafel mit allen Bezirken und Gruppen. Was angeklickt ist, erklärt sich rechts mit Zahlen. */
export class Volk implements Seite {
  private bezirk = LAND;
  private gruppe: Gruppe | null = null;

  constructor(private readonly b: Buero) {}
  vergiss(): void { this.bezirk = LAND; this.gruppe = null; }
  ziele({ bezirk, gruppe }: Ziel): void { this.bezirk = bezirk ?? LAND; this.gruppe = gruppe ?? null; }
  private waehle(bezirk: number, gruppe: Gruppe | null): void { this.bezirk = bezirk; this.gruppe = gruppe; this.b.neu(); }

  zeige(): HTMLElement {
    const { umfrage, letzteWahl } = this.b.politik, a = this.b.leitstand.spiel.amtszeit();
    return h('div', { class: `bu-volk${umfrage ? ' wahlkampf' : ''}${a ? ' amtszeit' : ''}` },
      a && this.wunschzettel(a),
      h('section', { class: 'bu-bogen bu-tafel', 'aria-label': 'Stimmung in allen Bezirken' }, this.kopf(), this.tafel(), letzteWahl && h('p', { class: 'bu-einmalig' }, `Letzte Wahl, ${letzteWahl.datum}: ${ganzeProzent(letzteWahl.anteil)} % für dich, ${letzteWahl.gewonnen ? 'gewonnen' : 'verloren'}.`)),
      h('section', { class: 'bu-bogen bu-gruendeblatt', 'aria-label': 'Gründe', 'data-merk': `${this.bezirk}/${this.gruppe}` }, ...this.gruende()),
      umfrage && this.umfrage(),
      this.versprechen(),
      this.register());
  }

  /* ---------- Ganz oben: was die Leute in dieser Amtszeit wollen ---------- */

  private wunschzettel(a: Amtszeitansicht): HTMLElement {
    return h('section', { class: 'bu-bogen bu-wuensche', 'aria-label': ANTRITT.wuensche, 'data-merk': 'wuensche' },
      h('header', {}, h('h2', {}, ANTRITT.wuensche), h('p', {}, a.ziel)),
      h('ul', {}, ...a.wuensche.map(w => this.wunsch(w, a))));
  }

  private wunsch(w: Wunschzeile, a: Amtszeitansicht): HTMLElement {
    const { b } = this, { aufgabe, warum } = w, amt = (aufgabe ?? warum)?.amt, stuhl = b.leitstand.kabinett?.stuehle.find(s => s.amt === amt), dank = w.was === 'dank', stand = w.steht ? 'da' : dank ? 'dank' : !w.gilt ? 'bald' : w.kommt ? 'kommt' : 'offen', laeuft = aufgabe && stuhl?.aufgabe, name = amt && a.minister.find(m => m.amt === amt)!.name;
    const voll = Math.max(0, Math.min(1, w.ist));
    // Danach verschwindet der Knopf. Wer mit der Tastatur spielt, bleibt trotzdem bei seinem Wunsch.
    const kuemmern = (): void => { if (aufgabe && b.tue({ art: 'auftrag', ...aufgabe })) document.querySelector<HTMLElement>(`.bu-wuensche [data-merk=${w.was}]`)?.focus({ preventScroll: true }); };
    return h('li', { class: stand, 'data-merk': w.was, tabindex: -1 },
      h('h3', {}, w.titel, h('span', {}, w.steht && '✓ ', fuelle(WUNSCHZETTEL[stand], { monat: w.ab }))),
      h('i', { class: 'bu-wunschbalken', role: 'img', 'aria-label': `${Math.round(voll * 100)} von 100${dank ? '' : `, gewünscht ${Math.round(w.soll * 100)}`}` }, h('u', { style: `width:${voll * 100}%` }), !dank && h('b', { style: `left:${w.soll * 100}%` })),
      h('p', {}, w.gilt || dank ? w.anzeige : w.anzeige.slice(w.anzeige.indexOf(': ') + 2)),
      w.kostet && h('p', { class: 'kostet' }, w.kostet),
      w.satz && b.leitstand.einstellungen.satire && h('p', { class: 'witz' }, w.satz),
      w.hilft && h('p', { class: 'hilft' }, h('strong', {}, WUNSCHZETTEL.hilft), w.hilft),
      h('div', {},
        name && h('button', { class: 'bu-taste', 'data-merk': 'an', disabled: !aufgabe, onclick: kuemmern }, fuelle(WUNSCHZETTEL.kuemmern, { name })),
        // Was dazugehört, steht vor dem Klick da: warum es nicht geht, wie lange es dauert und was dafür liegen bleibt.
        warum && h('small', {}, warum.grund), aufgabe && h('small', {}, stuhl?.angebote.find(x => x.was === aufgabe.was)?.satz),
        laeuft && h('small', { class: laeuft.uebel ? 'uebel' : undefined }, fuelle(WUNSCHZETTEL.weg, { titel: laeuft.titel }), laeuft.uebel && ` ${WUNSCHZETTEL.uebel}`), w.dran && h('p', { class: 'dran' }, fuelle(WUNSCHZETTEL.dran, { name: w.dran })),
        !w.steht && !w.kommt && (dank || w.was === 'freizeit') && h('button', { class: 'bu-verweis', 'data-merk': 'gesetz', onclick: () => b.schlageAuf('gesetze', dank ? {} : { gesetz: 'arbeitszeit' }) }, WUNSCHZETTEL.gesetz)));
  }

  private kopf(): HTMLElement {
    const q = this.b.politik, stand = this.b.leitstand.spiel.wahlstand();
    return h('header', { class: 'bu-stand' },
      h('b', { class: q.zustimmung >= q.noetig ? 'ja' : 'nein' }, `${ganzeProzent(q.zustimmung)} %`),
      h('div', {}, h('h2', {}, 'stehen hinter dir'), h('p', {}, q.wahl.frei ? 'Wahlen gibt es in dieser Partie nicht mehr.' : `Wahl ${inMonaten(q.wahl.in)}, ${q.wahl.datum}. ${stand?.text ?? `Du brauchst ${q.noetig} %.`}`)),
      this.verlauf());
  }

  private verlauf(): HTMLElement {
    const q = this.b.politik, v = q.verlauf.slice(-VERLAUF.monate), { breite, hoehe, von, bis } = VERLAUF;
    const y = (w: number): number => hoehe - 6 - (Math.max(von, Math.min(bis, w)) - von) / (bis - von) * (hoehe - 12), x = (i: number): number => v.length < 2 ? breite : i / (v.length - 1) * (breite - 6);
    return h('figure', { class: 'bu-verlauf' },
      svg('svg', { viewBox: `0 0 ${breite} ${hoehe}`, role: 'img', 'aria-label': `Zustimmung in ${v.length} Monaten, zuletzt ${ganzeProzent(q.zustimmung)} %` },
        svg('path', { d: `M0 ${y(q.noetig)}H${breite}`, class: 'linie' }),
        v.length > 1 && svg('path', { d: `M${v.map((w, i) => `${x(i).toFixed(1)} ${y(w).toFixed(1)}`).join('L')}`, class: 'kurve' }),
        svg('circle', { cx: x(v.length - 1).toFixed(1), cy: y(v.at(-1) ?? q.zustimmung).toFixed(1), r: 3.4 })),
      h('figcaption', {}, v.length > 1 ? `letzte ${v.length} Monate, Linie bei ${q.noetig} %` : `Linie bei ${q.noetig} %, der Verlauf beginnt gerade`));
  }

  private zelle(nr: number, gruppe: Gruppe | null, wert: number, wer: string, streik = false): HTMLElement {
    const an = this.bezirk === nr && this.gruppe === gruppe;
    return h('td', {}, h('button', { class: 'bu-zelle', 'data-merk': 'z', 'aria-pressed': String(an), 'aria-label': `${wer}: ${ganzeProzent(wert)} %, ${LAUNEN[laune(wert)]}${streik ? ', Streik' : ''}`, onclick: () => this.waehle(nr, gruppe) },
      launenfeld(wert), h('b', {}, String(ganzeProzent(wert))), pfeil(this.trend(nr, gruppe)), streik && h('em', {}, 'Streik')));
  }

  /** Bezirke und Land bringen ihren Trend aus dem Spielstand mit. Nur für einzelne Gruppen braucht es den Merkzettel. */
  private trend(nr: number, gruppe: Gruppe | null): number | null {
    const { leitstand, politik, tendenz } = this.b;
    return gruppe ? tendenz.wert(nr, gruppe) : nr === LAND ? leitstand.lage.staat.trend : politik.bezirke[nr].trend;
  }

  private tafel(): HTMLElement {
    const q = this.b.politik, viele = q.bezirke.length > 1;
    const reihe = (nr: number, name: string, zustimmung: number, gruppen: readonly { nr: Gruppe; name: string; wert: number }[], b?: BezirkAnsicht): HTMLElement => h('tr', { 'data-merk': `r${nr}`, class: this.bezirk === nr ? 'an' : '' },
      h('th', { scope: 'row' }, name, b?.streik && b.streik.in > 0 && h('small', { class: 'nein' }, `Streik droht ${inMonaten(b.streik.in)}`), b?.gaerung && h('small', { class: 'nein', title: b.gaerung }, 'Es gärt')),
      this.zelle(nr, null, zustimmung, `${name}, alle zusammen`),
      ...gruppen.map(g => this.zelle(nr, g.nr, g.wert, `${g.name}, ${name}`, b?.streik?.in === 0 && b.streik.gruppe === g.name)));
    return h('table', {},
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, viele ? 'Bezirk' : ''), h('th', { scope: 'col' }, 'Zusammen'), ...q.gruppen.map(g => h('th', { scope: 'col' }, g.name)))),
      h('tbody', {}, reihe(LAND, 'Ganzes Land', q.zustimmung, q.gruppen), ...(viele ? q.bezirke.map(b => reihe(b.nr, b.name, b.zustimmung, b.gruppen, b)) : [])));
  }

  /* ---------- Rechts: warum ---------- */

  private gruende(): (HTMLElement | false | null)[] {
    const q = this.b.politik, b = q.bezirke[this.bezirk] ?? (q.bezirke.length === 1 ? q.bezirke[0] : null), ort = this.bezirk === LAND ? 'im ganzen Land' : imBezirk(b!.name), gruppen = this.bezirk === LAND ? q.gruppen : b!.gruppen;
    const rat = new Map(this.b.leitstand.spiel.warum('stimmung').zeilen.filter(z => z.hilft).map(z => [z.text, z.hilft!])), hilft = (t: string): string | null => rat.get(t) ?? null;
    const g = gruppen.find(x => x.nr === this.gruppe), wert = g?.wert ?? (this.bezirk === LAND ? q.zustimmung : b!.zustimmung);
    const kopf = h('header', {}, gesicht(laune(wert)), h('div', {}, h('h2', {}, g ? `${g.name} ${ort}` : this.bezirk === LAND ? 'Das ganze Land' : b!.name),
      h('p', {}, g ? `${Math.round(g.anteil * 100)} von 100 Menschen dort. Sie wollen ${q.gruppen.find(x => x.nr === g.nr)!.will}.` : b && this.bezirk !== LAND ? `${ganz(b.einwohner)} Einwohner, ${b.suchende} ohne Wohnung, ${b.arbeitslose} ohne Arbeit` : 'Was die drei Gruppen am meisten bewegt')), h('b', {}, `${ganzeProzent(wert)} %`));
    const punkte = g
      ? [g.gruende.length ? gruendeliste(g.gruende.slice(0, 8), hilft) : h('p', { class: 'bu-still' }, 'Noch hat hier niemand etwas zu loben oder zu klagen.')]
      : gruppen.map(x => h('div', { class: 'bu-kurzgrund', 'data-merk': x.nr }, h('button', { 'data-merk': 'k', onclick: () => this.waehle(this.bezirk, x.nr) }, h('strong', {}, x.name), h('span', {}, `${ganzeProzent(x.wert)} %, alle Gründe`)), x.gruende.length ? gruendeliste(x.gruende.slice(0, 3)) : h('p', { class: 'bu-still' }, 'Noch keine klare Meinung.')));
    const schlimm = b ? null : draengendster(q.bezirke);
    // Was am meisten drückt und was hilft, steht oben. In kleinen Fenstern sähe man es sonst erst nach dem Rollen.
    return [kopf, schlimm && this.problem(schlimm, true), b && this.problem(b), ...punkte, h('p', { class: 'bu-leise', 'data-merk': 'folgt' }, 'Die Zahlen sind Ursachen. Die Stimmung folgt ihnen langsam.'), b && this.besuch(b)];
  }

  private problem(b: BezirkAnsicht, vonFern = false): HTMLElement {
    return h('div', { class: `bu-problem${b.problem || b.streik || b.gaerung ? '' : ' gut'}`, 'data-merk': 'problem' },
      h('h3', {}, vonFern ? `Zuerst ${imBezirk(b.name)}` : b.problem || b.streik || b.gaerung ? 'Das drückt am meisten' : 'Hier drückt nichts'),
      b.streik && h('p', { class: 'nein' }, h('strong', {}, b.streik.text), b.streik.in === 0 ? ` Er dauert ${nochMonate(b.streik.noch)}.` : ''),
      b.gaerung && h('p', { class: 'nein' }, b.gaerung),
      b.problem && h('p', {}, b.problem.text), b.problem && h('p', {}, h('strong', {}, 'Was hilft: '), b.problem.hilft),
      vonFern && h('button', { class: 'bu-verweis', 'data-merk': 'hin', onclick: () => this.waehle(b.nr, null) }, `${b.name} ansehen`));
  }

  private besuch(b: BezirkAnsicht): HTMLElement {
    const { besuch } = this.b.politik;
    return h('div', { class: 'bu-besuch', tabindex: -1, 'data-merk': 'besuch' },
      h('button', { class: 'bu-taste haupt', 'data-merk': 'fahrt', disabled: !!b.besuch, onclick: () => this.b.besuche(b.nr, b.name) }, 'Hinfahren und zuhören'),
      h('p', {}, b.besuch ?? `Kostet ${besuch.kosten} Geld, hebt hier die Stimmung um ${besuch.wirkung}.`));
  }

  /* ---------- Unten: Wahlkampf und Versprechen ---------- */

  private umfrage(): HTMLElement {
    const q = this.b.politik, u = q.umfrage!, viele = q.bezirke.length > 1, { gegner } = this.b.leitstand;
    return h('section', { class: 'bu-bogen bu-umfrage', 'aria-label': 'Umfrage', 'data-merk': 'umfrage' },
      h('header', {}, h('h2', {}, 'Umfrage'), h('p', {}, h('b', { class: u.anteil >= u.noetig ? 'ja' : 'nein' }, `${ganzeProzent(u.anteil)} % würden dich heute wählen.`), ` ${u.anteil >= u.noetig ? 'Das reicht' : 'Das reicht nicht'}.${viele ? ` Am schwersten hast du es ${imBezirk(q.bezirke[u.schwach].name)}.` : ''}`)),
      u.beteiligung && h('p', { class: 'bu-beteiligung' }, `So knapp zählt, wer hingeht: ${Math.round(u.beteiligung.anhaenger)} von 100 deiner Anhänger, ${Math.round(u.beteiligung.gegner)} von 100 deiner Gegner. ${u.beteiligung.anhaenger < u.beteiligung.gegner ? 'Unzufriedene bleiben zu Hause.' : 'Zufriedene gehen eher.'}`),
      h('div', { class: 'bu-stimmen' }, ...q.gruppen.map(g => h('div', { 'data-merk': g.nr }, h('h3', {}, g.name), u.gruende[g.nr].length ? h('ul', {}, ...u.gruende[g.nr].map(([t, w]) => h('li', { class: w < 0 ? 'nein' : 'ja' }, h('b', {}, mitZeichen(w)), t))) : h('p', { class: 'bu-still' }, 'Noch unentschieden')))),
      gegner && gegner.punkte > 0 && h('button', { class: 'bu-gegenseite', 'data-merk': 'gegner', onclick: () => this.b.schlageAuf('wahlkampf') }, gegnerbild(gegner.partei, gegner.laune), h('span', { class: 'bu-verweis' }, fuelle(GEGNERRAHMEN.umfrage, { kurz: gegner.kurz, punkte: zehntel(gegner.punkte) }))));
  }

  private versprechen(): HTMLElement {
    const { versprechen: v, umfrage } = this.b.politik, l = v.laufend, schwach = v.glaubwuerdig < 0.6, zuSpaet = !!umfrage && v.angebot.every(a => a.problem);
    return h('section', { class: 'bu-bogen bu-versprechen', 'aria-label': 'Versprechen', 'data-merk': 'versprechen' },
      h('header', {}, h('h2', {}, l ? 'Dein Versprechen' : zuSpaet ? 'Für Versprechen ist es zu spät' : umfrage ? 'Womit gehst du in die Wahl?' : 'Dem Volk etwas versprechen'),
        l ? null : zuSpaet ? h('p', {}, 'Jetzt zählt, was du getan hast. Ein Besuch im Bezirk hilft noch.') : h('p', {}, `Ein Wort wirkt sofort. Abgerechnet wird ${inMonaten(v.frist)}${umfrage ? ', noch vor der Wahl' : ''}.`), !l && !zuSpaet && folgenzeile(v.folgen)),
      l ? h('div', { class: 'bu-laufend' }, h('strong', {}, l.titel), h('p', {}, l.text), h('p', { class: l.erfuellt ? 'ja' : 'achtung' }, `${l.erfuellt ? '✓ Stand heute hältst du es.' : 'Noch nicht erfüllt.'} ${l.stand} Abgerechnet wird ${inMonaten(l.in)}.${l.sonst && ` ${l.sonst}`}`))
        : h('div', { class: 'bu-angebot' }, ...v.angebot.map(a => h('button', { class: 'bu-zusage', 'data-merk': a.nr, disabled: !!a.problem, onclick: () => this.b.tue({ art: 'versprechen', was: a.nr }, `Versprochen: ${a.titel}. Das Land schaut auf dich.`) }, h('strong', {}, a.titel), h('span', {}, a.problem ?? a.text), !a.problem && h('small', { class: a.erfuellt ? 'ja' : '' }, a.stand)))),
      schwach && h('p', { class: 'achtung' }, `Man glaubt dir nur noch zu ${Math.round(v.glaubwuerdig * 100)} %. Gebrochene Worte wirken nach.`));
  }

  /* ---------- Ganz unten: wer sich zusammentut ---------- */

  /** Zwei Gegner stehen sich gegenüber. Nur zum Lesen: Geantwortet wird auf ihre Briefe und Akten. */
  private register(): HTMLElement | null {
    const r = this.b.leitstand.spiel.vereinsregister(), spass = this.b.leitstand.einstellungen.satire, zeilen = r?.zeilen.filter(z => z.art || spass) ?? [];
    if (!r || !zeilen.length) return null;
    const zeile = (z: Registerzeile): HTMLElement => h('li', { class: z.art && !z.wach ? 'ruht' : '', 'data-merk': z.name },
      h('p', {}, h('strong', {}, z.name), z.ort && `, ${z.ort}`, z.groesse && h('b', {}, z.groesse), z.wach && pfeil(z.trend)),
      h('p', {}, z.text), z.zusatz && h('p', { class: 'bu-still' }, z.zusatz));
    return h('section', { class: 'bu-bogen bu-vereine', 'aria-label': 'Vereinsregister', 'data-merk': 'vereine' },
      h('header', {}, h('h2', {}, 'Vereinsregister'), h('p', {}, r.erklaert)),
      h('ul', {}, ...zeilen.map(zeile)),
      r.frueher.length > 0 && h('p', { class: 'bu-still' }, `Aus früheren Jahren: ${r.frueher.join(', ')}.`),
      r.regierung && h('p', { class: 'bu-regierung' }, h('strong', {}, r.regierung.name), ` ${r.regierung.text}`));
  }
}
