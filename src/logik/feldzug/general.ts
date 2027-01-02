/* Der General, für beide Seiten derselbe. Er weiß nur, was `blick`, `aussicht` und `schaetzung` seiner Seite sagen, und gibt nur Befehle über `befiehl`. */
import { EIGEN, GENERAL, KAMPF, WAFFEN, ZEIT } from '../../werte/feldzug';
import type { Ort, Plan, Waffe } from '../../werte/feldzugkarte';
import { befiehl } from './befehle';
import { zielwerte } from './frieden';
import { aussicht, blick, drohung, kennt, wehrkraft } from './kraft';
import { armee, inOrt, istFront, melde, nebenan, netz, ort, schaetzung, streckenwert, truppe, umkaempft, wege, zwischen } from './stand';
import type { Feldzug, Seite, Verband } from './typen';

/** Wie er führt. Die Vorgabe kommt aus seiner Eigenheit, der Rest von dem, für den er arbeitet. */
export interface Fuehrung {
  /** Auf diese Aussicht wartet er, unter `abbruch` hört er auf, mit so viel Monaten Mangel stößt er noch */
  mut: number; abbruch: number; mangel: number;
  /** Anteil der Drohung, den Wachen decken */
  wache: number; klaert: boolean; schnell: boolean;
  /** Sucht den Stoß nach Lage statt nach Plan. Nur für Messungen */
  sucht?: boolean;
  /** Dieser Ort zuerst, und diese Verbände sind dafür eingeteilt: Wache steht für sie jemand anders */
  auftrag?: number; trupp?: readonly number[];
  /** Das bildet er als Nächstes aus und spart notfalls darauf */
  wunsch?: Waffe;
  /** Diesen eigenen Ort hält er vor allen anderen */
  halte?: number;
  /** Nur diese Abschnitte führt er */
  darf?: readonly boolean[];
  /** Hält nur die Linie und besetzt, was leer daneben liegt */
  haelt?: boolean;
  /** Muss er vor diesem Angriff noch warten? Und bei einem leeren Ort? */
  wartet?: (ziel: number) => boolean; sperrt?: (ziel: number) => boolean;
}
export interface Stossziel { ziel: number; aus: number[]; /** Nummer im Plan oder -1 */ etappe: number }
export function fuehrungVon(f: Feldzug, s: Seite): Fuehrung { const e = EIGEN[f.generaele[s].eigen]; return { mut: e.mut, abbruch: GENERAL.abbruch, mangel: e.mangel, wache: GENERAL.wache.anteil, klaert: !!e.klaert, schnell: !!e.schnell }; }
export const plaeneVon = (f: Pick<Feldzug, 'karte'>, s: Seite): Plan[] => netz(f).karte.plaene.filter(p => p.seite === s);
export const planVon = (f: Feldzug, s: Seite): Plan => netz(f).karte.plaene.find(p => p.id === f.generaele[s].plan)!;

/** Der nächste offene Stoß im Plan, für den es einen Ausgangsort gibt. Ist der Plan durch oder verbaut, das wertvollste Ziel nebenan */
export function naechsterStoss(f: Feldzug, s: Seite, darf: (ziel: number) => boolean = () => true): Stossziel | null {
  const { karte: { orte }, nr } = netz(f), l = planVon(f, s).stoesse, ab = f.generaele[s].etappe;
  for (let i = 0; i < l.length; i++) {
    const etappe = (ab + i) % l.length, ziel = nr[l[etappe].ziel], aus = l[etappe].aus.map(x => nr[x]).filter(x => f.halter[x] === s && zwischen(f, x, ziel) >= 0);
    if (f.halter[ziel] !== s && aus.length && darf(ziel)) return { ziel, aus, etappe };
  }
  let best: Stossziel | null = null, hoch = 0;
  orte.forEach((o, ziel) => {
    const aus = f.halter[ziel] === s || !darf(ziel) ? [] : nebenan(f, ziel, s), p = o.wert * (o.heimat === s ? GENERAL.heimat : 1) + aus.length;
    if (aus.length && p > hoch) { hoch = p; best = { ziel, aus, etappe: -1 }; }
  });
  return best;
}
/** Tage zwischen eigenen Orten. Solange sich der Besitz nicht ändert, wird jeder Ort nur einmal gerechnet. */
function entfernungen(f: Feldzug, s: Seite): (von: number, nach: number) => number {
  const da = new Map<number, number[]>();
  return (von, nach) => { let d = da.get(von); if (!d) da.set(von, d = wege(f, s, von, i => streckenwert(f, i).tage).d); return d[nach]; };
}
/** Der beste Stoß nach Lage: Wert des Orts mal Aussicht mit allem, was in zwei Wochen da sein kann. Daraus kommen der Rat an den Spieler und die Messung „nach Lage“. */
export function besterStoss(f: Feldzug, s: Seite, frei: readonly Verband[] = truppe(f, s).filter(kannStossen)): Stossziel | null {
  const { karte: { orte }, an } = netz(f), tage = entfernungen(f, s), g = GENERAL.lage; let best: Stossziel | null = null, hoch = 0;
  orte.forEach((o, ziel) => {
    const aus = f.halter[ziel] === s ? [] : nebenan(f, ziel, s); if (!aus.length) return;
    const hin = sammle(f, frei, aus, tage); if (!hin.length) return;
    const a = Math.min(g.hoechstens, aussicht(f, s, ziel, hin)), tiefer = an[ziel].filter(x => f.halter[x.ort] !== s).length;
    const p = a * Math.sqrt(a) * (o.wert + tiefer + (o.heimat === s ? g.heimat : 0) + (f.kaempfe.some(k => k.ort === ziel && k.von === s) ? g.laeuft : 0));
    if (p > hoch) { hoch = p; best = { ziel, aus, etappe: -1 }; }
  });
  return best;
}
export const kannStossen = (v: Verband): boolean => v.moral >= GENERAL.stoss.moral && v.staerke >= GENERAL.stoss.staerke;
/** Wer in zwei Wochen an einem der Ausgangsorte stehen kann, als Abzug an seinem neuen Platz */
export function sammle(f: Feldzug, l: readonly Verband[], aus: readonly number[], tage = l.length ? entfernungen(f, l[0].seite) : () => Infinity, hoechstens: number = GENERAL.sammelt): Verband[] {
  return l.flatMap(v => { const z = aus.map(o => ({ o, t: tage(v.ort, o) })).sort((x, y) => x.t - y.t)[0]; return z.t <= hoechstens ? [{ ...v, ort: z.o, weg: [] }] : []; });
}

/** Wen der General für diesen Ort zusammenzöge: alle, die er führt, die nicht Wache stehen, nicht anderswo kämpfen und rechtzeitig da sind. Ändert nichts */
export function stosstrupp(f: Feldzug, s: Seite, ziel: number, vorgabe: Partial<Fuehrung> = {}): Verband[] {
  const a = { ...fuehrungVon(f, s), ...vorgabe }, aus = nebenan(f, ziel, s), mein = truppe(f, s).filter(v => !a.darf || a.darf[ort(f, v.ort).abschnitt]), tage = entfernungen(f, s); if (!aus.length) return [];
  const wache = stelleWachen(f, s, a, mein, new Set(mein.filter(v => !v.weg.length && v.greift < 0)), tage, () => {});
  const frei = mein.filter(v => !wache.has(v) && kannStossen(v) && (v.greift < 0 || v.greift === ziel)), fest = (v: Verband): boolean => ziel === a.auftrag && !!a.trupp?.includes(v.nr);
  /* Wer eingeteilt ist, zählt mit, auch wenn er noch länger braucht. */
  return [...sammle(f, frei.filter(fest), aus, tage, 99), ...sammle(f, frei.filter(v => !fest(v)), aus, tage)];
}
/** Wer diesen eigenen Ort hielte, wenn der General ihn vor allen anderen hält: wer da ist, wer kommt und wen er dazuholt, als Abzug vor Ort. Ändert nichts */
export function haltetrupp(f: Feldzug, s: Seite, o: number, vorgabe: Partial<Fuehrung> = {}): Verband[] {
  const a = { ...fuehrungVon(f, s), ...vorgabe, halte: o }, mein = truppe(f, s).filter(v => !a.darf || a.darf[ort(f, v.ort).abschnitt]), dazu: Verband[] = [];
  stelleWachen(f, s, a, mein, new Set(mein.filter(v => !v.weg.length && v.greift < 0)), entfernungen(f, s), (l, ziel) => { if (ziel === o) dazu.push(...l); });
  return [...new Set([...inOrt(f, o, s), ...truppe(f, s).filter(v => v.weg.at(-1) === o), ...dazu])].map(v => ({ ...v, ort: o, weg: [] }));
}
export function denke(f: Feldzug, s: Seite, vorgabe: Partial<Fuehrung> = {}): void {
  const a = { ...fuehrungVon(f, s), ...vorgabe }, g = f.generaele[s], m = f.mittel[s], laune = f.laune[s].bis > f.takt ? f.laune[s] : null, { karte } = netz(f), tage = entfernungen(f, s);
  a.mut += laune?.mut ?? 0;
  const alle = truppe(f, s), abschnitt = (o: number): boolean => !a.darf || a.darf[ort(f, o).abschnitt], mein = alle.filter(v => abschnitt(v.ort)), ziehtNach = (v: Verband): number | undefined => v.weg.at(-1);
  const schicke = (l: readonly Verband[], ziel: number, art: 'marsch' | 'angriff' = 'marsch'): void => { befiehl(f, s, { art, verbaende: l.map(v => v.nr), ziel }); };
  /* Eine Stadt, die fällt, räumt er rechtzeitig, wenn viele darin stehen und nur noch eine Straße offen ist. */
  for (const k of f.kaempfe) if (k.von !== s && k.fortschritt >= GENERAL.raeumt) { const da = inOrt(f, k.ort, s).filter(v => mein.includes(v)), hin = nebenan(f, k.ort, s); if (da.length > 2 && hin.length === 1) { schicke(da, hin[0]); melde(f, 'geraeumt', k.ort, s); } }
  /* Nachwuchs: erst Infanterie, bei voller Kasse auch Artillerie */
  const kaserne = karte.orte.findIndex((o, i) => o.quelle && o.heimat === s && f.halter[i] === s), n = GENERAL.nachwuchs;
  if (kaserne >= 0 && m.rekruten >= n.rekruten) befiehl(f, s, { art: 'ausbilden', was: a.wunsch ?? (m.geld > n.geld && alle.filter(v => v.art === 'artillerie').length < n.rohre ? 'artillerie' : 'infanterie'), ort: kaserne, schnell: a.schnell });
  if (!mein.length) return;
  /* Wer keine Aussicht mehr hat, hört auf. */
  for (const k of f.kaempfe.filter(x => x.von === s && x.fortschritt < GENERAL.fastDa)) { const da = mein.filter(v => v.greift === k.ort); if (aussicht(f, s, k.ort, da) < a.abbruch) befiehl(f, s, { art: 'halt', verbaende: da.map(v => v.nr) }); }

  const frei = new Set(mein.filter(v => !v.weg.length && v.greift < 0)), wache = stelleWachen(f, s, a, mein, frei, tage, schicke);
  /* Leere Orte nebenan nimmt, wer gerade nichts anderes zu tun hat. */
  karte.orte.forEach((_, i) => {
    if (umkaempft(f, i) || !abschnitt(i) || a.sperrt?.(i) || blick(f, s, i)?.zahl !== 0) return;
    const { aussicht: gut, drohung: still } = GENERAL.leer, panzer = (v: Verband): number => v.art === 'panzer' ? 1 : 0;
    const v = [...frei].filter(x => !a.trupp?.includes(x.nr) && x.art !== 'artillerie' && zwischen(f, x.ort, i) >= 0 && x.moral >= GENERAL.stoss.moral && aussicht(f, s, i, [x]) > gut && (!wache.has(x) || drohung(f, s, x.ort) < still)).sort((x, y) => panzer(y) - panzer(x))[0];
    if (v) { schicke([v], i, 'angriff'); frei.delete(v); wache.add(v); }
  });

  /* Der Stoß: sammeln, warten, bis die Aussicht stimmt, dann alle zugleich */
  if (a.haelt || laune?.ruht) return;
  const nach = a.auftrag !== undefined && f.halter[a.auftrag] !== s ? nebenan(f, a.auftrag, s) : [], stossend = mein.filter(v => !wache.has(v));
  const stoss = nach.length ? { ziel: a.auftrag!, aus: nach, etappe: -1 } : a.sucht ? besterStoss(f, s, stossend.filter(kannStossen)) : naechsterStoss(f, s, abschnitt);
  if (!stoss) return;
  const { ziel, aus, etappe } = stoss, hinzu = (v: Verband): boolean => aus.includes(ziehtNach(v)!);
  if (etappe >= 0 && etappe !== g.etappe) { g.etappe = etappe; g.etappeAb = f.takt; }
  if (a.klaert && !kennt(f, s, ziel) && m.geld > GENERAL.spaeher) befiehl(f, s, { art: 'aufklaeren', ort: ziel });
  /* Wer eingeteilt und gerade anderswohin unterwegs ist, biegt gleich ab. */
  const falsch = (v: Verband): boolean => !!a.trupp?.includes(v.nr) && ziel === a.auftrag && v.weg.length > 0 && !hinzu(v);
  for (const v of stossend) if ((frei.has(v) && !aus.includes(v.ort) || falsch(v)) && kannStossen(v)) {
    const hin = aus.map(i => ({ i, t: tage(v.ort, i) + GENERAL.stau * Math.max(0, inOrt(f, i, s).length + mein.filter(x => ziehtNach(x) === i).length - 2) })).filter(x => x.t < Infinity).sort((x, y) => x.t - y.t)[0];
    if (hin) schicke([v], hin.i);
  }
  const b = GENERAL.bereit, bereit = mein.filter(v => !v.weg.length && v.greift < 0 && aus.includes(v.ort) && v.moral >= b.moral && v.staerke >= b.staerke);
  if (f.kaempfe.some(k => k.ort === ziel && k.von === s)) { const dazu = bereit.filter(v => !umkaempft(f, v.ort)); if (dazu.length) schicke(dazu, ziel, 'angriff'); return; }
  const w = GENERAL.warten, gewartet = (f.takt - g.etappeAb) / ZEIT.schritte, matt = bereit.reduce((x, v) => x + v.mangel, 0) / bereit.length, gut = aussicht(f, s, ziel, bereit);
  /* Unterlegen und ohne Auftrag hält er und schlägt nur zu, wo es sicher ist. */
  const schwach = a.auftrag === undefined && armee(f, s) < GENERAL.halten.unter * schaetzung(f, s), mut = schwach ? Math.max(a.mut, GENERAL.halten.mut) : Math.max(w.mindestens, a.mut - Math.max(0, gewartet - w.ab) * w.jeMonat);
  if (bereit.length >= b.verbaende && matt <= a.mangel && gut >= mut && (gut > a.mut * w.eile || !stossend.some(hinzu))) { if (!a.wartet?.(ziel)) { schicke(bereit, ziel, 'angriff'); g.etappeAb = f.takt; } }
  else if (gewartet > w.wechsel) { g.etappe = (g.etappe + 1) % planVon(f, s).stoesse.length; g.etappeAb = f.takt; }
}

/** Bedrohte Orte der Reihe nach, das Wichtigste zuerst. Wer Wache steht, geht nicht mit zum Stoß. */
function stelleWachen(f: Feldzug, s: Seite, a: Fuehrung, mein: readonly Verband[], frei: Set<Verband>, tage: (von: number, nach: number) => number, schicke: (l: readonly Verband[], ziel: number) => void): Set<Verband> {
  const wache = new Set<Verband>(), w = GENERAL.wache, trupp = (v: Verband): boolean => !!a.trupp?.includes(v.nr), wichtig = (o: Ort): boolean => f.ziele[s].some(id => zielwerte(id).ort === o.id);
  const orte = netz(f).karte.orte.flatMap((o, i) => f.halter[i] === s && istFront(f, i) ? [{ i, wert: o.wert, d: drohung(f, s, i), ziel: wichtig(o) }] : []).sort((x, y) => Number(y.i === a.halte) - Number(x.i === a.halte) || y.d * y.wert - x.d * x.wert);
  for (const { i, wert, d, ziel } of orte) {
    /* Was im Vertrag stehen soll, lässt er nie leer. */
    const soll = Math.max(d * (i === a.halte ? w.halten : umkaempft(f, i) ? w.imKampf : a.wache), ziel || i === a.halte ? KAMPF.wache * wert + w.ziel : 0), schon = [...inOrt(f, i, s), ...mein.filter(v => v.weg.at(-1) === i)].sort((x, y) => WAFFEN[y.art].abwehr - WAFFEN[x.art].abwehr);
    let hat = KAMPF.wache * wert;
    for (const v of schon) { if (hat >= soll && hat > w.mindestens) break; if (v.art !== 'artillerie') { hat += wehrkraft(f, i, [v]); if (!trupp(v)) wache.add(v); } }
    while (hat < soll) {
      const naechster = [...frei].filter(v => !wache.has(v) && !trupp(v) && v.art !== 'artillerie' && v.moral >= w.moral).map(v => ({ v, t: tage(v.ort, i) + (v.art === 'panzer' ? w.panzer : 0) })).filter(x => x.t < w.tage && x.t > 0).sort((x, y) => x.t - y.t || x.v.nr - y.v.nr)[0];
      if (!naechster) break;
      schicke([naechster.v], i); wache.add(naechster.v); frei.delete(naechster.v); hat += wehrkraft(f, i, [naechster.v]);
    }
  }
  return wache;
}
