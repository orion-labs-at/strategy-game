/* Beginn und Ablauf eines Feldzugs. Ein Schritt ist ein Schritt der Partie, 96 im Monat. */
import { ERSATZ, KAMPF, KRIEGSZIELE, MORAL, NACHSCHUB, SEINE_KASSE, KASSEN, LANDANTEIL, START, STRECKEN, VORRAT, WAFFEN, WILLE, WINTER, ZEIT } from '../../werte/feldzug';
import { OSTWALD } from '../../werte/feldzugkarte';
import { VERBANDSNAMEN } from '../../werte/feldzugtexte';
import { klemme } from '../felder';
import { waehleAus, wuerfel } from '../zufall';
import { naechsteFrage } from './fragen';
import { plaeneVon } from './general';
import { ergaenze, kaempfe, nimm, nimmGefangen, verliere, weiche } from './kampf';
import { verbunden, versorge } from './nachschub';
import { andere, bewegeWille, inOrt, kaempft, lebt, monate, nebenan, netz, ort, streckenwert, truppe, umkaempft, verloren, zwischen } from './stand';
import type { Feldzug, General, Laune, Seite, Waffe } from './typen';

const SEITEN = [0, 1] as const;
export interface Beginn {
  /** Verbände je Seite, höchstens 12 */
  staerke?: readonly [number, number];
  /** Einberufene Reservisten des Spielers */
  reserve?: number;
  plaene?: readonly [string?, string?];
  /** Wie viel Kriegswille der Spieler mehr oder weniger mitbringt */
  wille?: number;
  /** Kalendermonat, 0 ist Januar */
  monat?: number;
}
export function neuerFeldzug(startwert: number, b: Beginn = {}): Feldzug {
  const karte = OSTWALD, n = netz({ karte: karte.id }), { orte } = karte, je = <T>(g: () => T): [T, T] => [g(), g()], ziele = (s: Seite): string[] => KRIEGSZIELE.filter(z => z.seite === s && z.vorgabe).map(z => z.id);
  const f: Feldzug = {
    karte: karte.id, startwert, takt: 0, ...b.monat !== undefined && { beginn: b.monat },
    halter: orte.map(o => o.heimat), halterAb: orte.map(() => 0), lager: orte.map(o => o.lager ?? 0), depot: orte.map(o => o.lager ?? 0), verbaende: [], kaempfe: [],
    mittel: [{ ...VORRAT[0] }, { ...VORRAT[1] }], zufuhr: [{ ...KASSEN[1] }, { ...SEINE_KASSE }], ausbildung: [], last: karte.strecken.map(() => 0), wille: [WILLE.start[0] + (b.wille ?? 0), WILLE.start[1]],
    generaele: [null!, null!], ziele: [ziele(0), ziele(1)], auftrag: -1, stufen: ['machDu', 'machDu', 'machDu'], selbstAb: [0, 0, 0], vorschlag: null, wartet: {}, richtlinien: [], bekannt: je(() => orte.map(() => 0)),
    buch: { verlust: [0, 0], gefangen: [0, 0], aufgestellt: [0, 0], ausgaben: [0, 0], zivil: 0, rueckwille: [{}, {}], verlauf: [orte.map(o => o.heimat)] }, meldungen: [], fragen: [], laune: je((): Laune => ({ mut: 0, tempo: 1, ruht: false, bis: 0 })),
  };
  for (const s of SEITEN) {
    const viele = b.staerke?.[s] ?? karte.aufstellung[s].length, reserve = s ? 0 : b.reserve ?? 0;
    const auf = [...karte.aufstellung[s].slice(0, viele), ...Array.from({ length: reserve }, (_, i) => ['infanterie', waehleReserve(viele, i)] as const)].map(([art, o]) => ({ art, o: n.nr[o] }));
    /* Ein paar stehen je nach Startwert einen Ort weiter. So liegt der Schwerpunkt jedes Mal anders. */
    for (let i = 0; i < START.verschoben; i++) { const v = waehleAus(auf, startwert, s, i, 7); v.o = waehleAus(nebenan(f, v.o, s), startwert, s, i, 8); }
    for (const v of auf) stelleAuf(f, s, v.art, v.o, 100, -monate(START.steht[s]));
    const p = plaeneVon(f, s).find(x => x.id === b.plaene?.[s]) ?? waehleAus(plaeneVon(f, s), startwert, s, 3);
    f.generaele[s] = { id: p.general, koennen: START.koennen + (wuerfel(startwert, s, 4) < 0.5 ? 0 : 1), eigen: p.eigen, plan: p.id, etappe: 0, etappeAb: 0 } satisfies General;
  }
  for (const s of SEITEN) versorge(f, s);
  f.offen = naechsteFrage(f, 0)!;
  return f;
}
const waehleReserve = (verbaende: number, i: number): string => { const l = OSTWALD.reserve[verbaende > 8 ? 1 : 0]; return l[i % l.length]; };
function stelleAuf(f: Feldzug, seite: Seite, art: Waffe, o: number, staerke: number, steht: number): void {
  const namen = VERBANDSNAMEN[seite], i = f.verbaende.filter(v => v.seite === seite).length;
  f.verbaende.push({ nr: f.verbaende.length, seite, art, name: namen[i % namen.length], ort: o, weg: [], unterwegs: 0, staerke, moral: MORAL.start, erfahrung: 0, mangel: 0, versorgt: 1, steht, greift: -1 });
  f.buch.aufgestellt[seite] += staerke;
}

export const kalendermonat = (f: Feldzug): number => ((f.beginn ?? WINTER.beginn) + Math.floor(f.takt / ZEIT.schritte)) % 12;
function marschiere(f: Feldzug): void {
  const winter = WINTER.monate.includes(kalendermonat(f)) ? WINTER.langsamer : 1;
  for (const v of f.verbaende) if (lebt(v) && v.weg.length) {
    const z = v.weg[0];
    if (f.halter[z] !== v.seite) { v.weg = []; v.unterwegs = 0; if (f.halter[v.ort] !== v.seite) weiche(f, v); continue; }
    /* Wer aus dem Feuer geht, zahlt beim Losgehen, einmal. Wer nur durchzieht, zahlt nichts. */
    if (!v.unterwegs && v.steht < f.takt - 1 && umkaempft(f, v.ort)) { verliere(f, v, v.staerke * KAMPF.rueckzug / 100); if (!lebt(v)) continue; }
    const { tage } = streckenwert(f, zwischen(f, v.ort, z)), zug = tage <= STRECKEN.schiene.tage;
    v.unterwegs += ZEIT.tage / ZEIT.schritte / tage * (zug ? 1 : WAFFEN[v.art].marsch) / (zug ? 1 : winter);
    if (v.unterwegs >= 1) { v.ort = z; v.weg.shift(); v.unterwegs = 0; v.steht = f.takt; }
  }
}
/** Moral, Ersatz, Weichen und Aufgeben. Danach fallen leere Orte, um die herum alles dem anderen gehört. */
function fuehle(f: Feldzug, dt: number): void {
  for (const s of SEITEN) {
    const da = verbunden(f, s);
    for (const v of truppe(f, s)) {
      const kampf = kaempft(f, v), kessel = !da[v.ort], satt = v.versorgt > NACHSCHUB.genug && !kessel;
      const druck = kessel ? v.versorgt > MORAL.halb ? -MORAL.belagert : -MORAL.kessel : v.versorgt < MORAL.knapp ? -MORAL.mangel : satt && !kampf && v.moral < MORAL.ruheBis ? MORAL.ruhe : 0;
      v.moral = klemme(v.moral + dt * (druck - (f.wille[s] < WILLE.drang ? MORAL.unwillig : 0) - (kessel && v.mangel > 2 ? MORAL.hungrig : 0)), 0, 100);
      if (kessel && v.mangel >= 4) verliere(f, v, NACHSCHUB.verhungert * dt);
      if (!lebt(v)) continue;
      if (v.moral < MORAL.ergibt && kessel) nimmGefangen(f, v);
      else if (v.moral < MORAL.ergibt && kampf && !v.weg.length) { verliere(f, v, v.staerke * KAMPF.flucht / 100); if (lebt(v)) weiche(f, v, true); }
      else if (v.moral < MORAL.weicht && v.greift >= 0) v.greift = -1;
      else if (v.moral < MORAL.weicht && kampf && !v.weg.length && !kessel) weiche(f, v, true);
      if (lebt(v) && satt && !kampf && !v.weg.length && v.staerke < 100) ergaenze(f, v, dt);
    }
  }
  f.halter.forEach((s, i) => { if (!inOrt(f, i).length && !ort(f, i).haupt && !nebenan(f, i, s).length) nimm(f, i, andere(s)); });
}
function monatsende(f: Feldzug): void {
  f.vormonat = [...f.wille];
  for (const s of SEITEN) {
    const m = f.mittel[s], z = f.zufuhr[s], leute = truppe(f, s), w = f.wille[s], sold = leute.reduce((n, v) => n + WAFFEN[v.art].sold, 0), land = 1 - LANDANTEIL * verloren(f, s), heim = w <= WILLE.ende;
    m.geld += z.geld * land - sold; f.buch.ausgaben[s] += sold;
    m.material = Math.min(ERSATZ.speicher.material, m.material + z.material * land);
    m.rekruten = heim ? 0 : Math.min(ERSATZ.speicher.rekruten, m.rekruten + z.rekruten * (w < WILLE.drang ? WILLE.rekruten.drang : w < WILLE.unmut ? WILLE.rekruten.unmut : 1) * land);
    if (heim) for (const v of leute) v.staerke = Math.max(KAMPF.zerschlagen, v.staerke * (1 - WILLE.heim / 100));
    if (m.geld < 0) { m.geld = 0; for (const v of leute) v.moral = Math.max(0, v.moral - MORAL.ohneSold); }
    bewegeWille(f, s, 'dauer', -(WILLE.jeMonat + WILLE.spaeter * f.takt / ZEIT.schritte));
  }
  f.buch.verlauf.push([...f.halter]);
}
/** Ein Schritt der Regeln, ohne dass jemand etwas entscheidet */
export function schritt(f: Feldzug): void {
  if (f.frieden) return;
  f.takt++;
  marschiere(f); kaempfe(f);
  if (f.takt % ZEIT.denkt === 0) { for (const s of SEITEN) versorge(f, s, ZEIT.denkt); fuehle(f, ZEIT.denkt / ZEIT.schritte); }
  for (const a of f.ausbildung) if (a.fertig <= f.takt && f.halter[a.ort] === a.seite) stelleAuf(f, a.seite, a.art, a.ort, a.schnell ? ERSATZ.schnell.staerke : 100, f.takt);
  f.ausbildung = f.ausbildung.filter(a => a.fertig > f.takt);
  if (f.takt % ZEIT.schritte === 0) monatsende(f);
}
