import type { Rekord } from '../werte/bots';
import { ABGABEN_OHNE_VERSORGUNG, AUFSTIEG, HOECHSTE_STUFE, KOHLEREVIER, LANDSCHAFTEN, PROJEKTE, PROJEKTREGEL, STROM, STUFEN, VERKEHR, type Projekt, type Projektwerte } from '../werte/regionen';
import { WAREN, WARENLISTE, type Mengen } from '../werte/waren';
import { OFFEN, REGIONEN, STAERKEREGEL } from '../werte/welt';
import { gibAus } from './haushalt';
import { eintraege, monat, staerke, staerkeFuer } from './kennzahlen';
import { melde } from './meldungen';
import { rekord } from './rang';
import { strom } from './strom';
import type { Ergebnis, Partie, Region, Staat } from './typen';
import { weltform } from './weltform';

const HAUPTSTAEDTE = Object.fromEntries(OFFEN.map(l => [l, REGIONEN.findIndex(r => r.land === l)]));
export const hauptstadt = (s: Staat): number => HAUPTSTAEDTE[s.profil.land];
export const istHauptstadt = (i: number): boolean => Object.values(HAUPTSTAEDTE).includes(i);
export const regionenVon = (p: Partie, staat: number): number[] => p.regionen.flatMap((r, i) => r.staat === staat ? [i] : []);

export const neueRegion = (staat: number, haupt: boolean): Region => ({ staat, stufe: 1, verkehr: haupt ? 1 : 0, hafen: false, schule: false, kraftwerke: [], bau: null });

/** Bei Stromausfall steht die Bahn, dann zählt nur die Straße. */
export const verkehrVon = (r: Region, deckung: number): number => r.verkehr === 2 && deckung < STROM.ausfallUnter ? 1 : r.verkehr;

/** Was eine Region im Monat bringt und braucht. Die Hauptstadt rechnet ihre Häuser einzeln und steht hier mit 0. */
export function regionErtrag(p: Partie, i: number, deckung = strom(p, p.regionen[i].staat).deckung): { zu: Mengen; ab: Mengen; steuern: number } {
  const r = p.regionen[i], s = p.staaten[r.staat], w = STUFEN[r.stufe - 1], l = LANDSCHAFTEN[REGIONEN[i].art], zu: Mengen = {};
  if (l === LANDSCHAFTEN.kernland) return { zu, ab: {}, steuern: 0 };
  const weg = VERKEHR[verkehrVon(r, deckung)].ertrag;
  for (const [ware, n] of eintraege(l.roh)) zu[ware] = n * w.roh * weg * staerke(s, staerkeFuer(ware));
  if (REGIONEN[i].kohle) zu.kohle = KOHLEREVIER * w.roh * weg * staerke(s, 'rohstoffe');
  for (const [ware, n] of eintraege(l.werk)) if (w.werk) zu[ware] = (zu[ware] ?? 0) + n * w.werk * weg * deckung * staerke(s, 'industrie');
  return { zu, ab: w.bedarf, steuern: w.steuern * (r.schule ? 1 + PROJEKTREGEL.schulbonus : 1) };
}

/** Regionen liefern ab, verbrauchen und zahlen Abgaben. Wer schlecht versorgt ist, zahlt weniger. */
export function regionenMonat(p: Partie, s: Staat): void {
  const { deckung } = strom(p, s.nr);
  for (const i of regionenVon(p, s.nr)) {
    const e = regionErtrag(p, i, deckung);
    for (const [w, n] of eintraege(e.zu)) { s.vorrat[w] += n; s.buch.zu[w] += n; if (w === 'gueter') s.zaehler.gueter += n; }
    let soll = 0, ist = 0;
    for (const [w, n] of eintraege(e.ab)) {
      const da = Math.min(n, Math.max(0, s.vorrat[w]));
      s.vorrat[w] -= da; s.buch.ab[w] += da; soll += n; ist += da;
    }
    const abgaben = e.steuern * (soll ? ABGABEN_OHNE_VERSORGUNG + (1 - ABGABEN_OHNE_VERSORGUNG) * ist / soll : 1);
    s.buch.regionen += abgaben;
    s.geld += abgaben;
  }
}

/* ---------- Projekte ---------- */

export function projektwerte(p: Partie, i: number, was: Projekt): Projektwerte {
  const r = p.regionen[i], s = p.staaten[r.staat];
  const schneller = (monate: number, was: 'infrastruktur' | 'bildung') => Math.max(2, Math.round(monate * (1 - (s.profil.staerken[was] - STAERKEREGEL.mittel) * PROJEKTREGEL.staerkeTempo)));
  if (was !== 'stufe') return { ...PROJEKTE[was], monate: schneller(PROJEKTE[was].monate, 'infrastruktur') };
  const ziel = STUFEN[Math.min(HOECHSTE_STUFE, r.stufe + 1) - 1], a = AUFSTIEG[Math.min(AUFSTIEG.length, r.stufe) - 1];
  return { name: `Ausbau zu Stufe ${Math.min(HOECHSTE_STUFE, r.stufe + 1)}: ${ziel.name}`, text: 'Mehr Waren, mehr Abgaben, mehr Verbrauch.', ...a, monate: schneller(a.monate, 'bildung') };
}

/** Warum es das Projekt hier nicht geben kann, ohne auf Kosten zu schauen. null = möglich */
export function projektHindernis(p: Partie, staat: number, i: number, was: Projekt): string | null {
  const r = p.regionen[i], w = REGIONEN[i];
  if (!r || !w) return 'Diese Region gibt es nicht.';
  if (r.staat !== staat) return 'Diese Region gehört dir nicht.';
  if (r.bau) return `Hier wird schon gebaut: ${projektwerte(p, i, r.bau.was).name}.`;
  switch (was) {
    case 'strasse': return r.verkehr ? 'Die Straße gibt es schon.' : null;
    case 'bahn': return r.verkehr === 2 ? 'Die Bahn fährt schon.' : r.verkehr ? null : 'Erst braucht es eine Straße.';
    case 'hafen': return r.hafen ? 'Den Hafen gibt es schon.' : weltform().kueste[i] ? null : 'Diese Region liegt nicht am Meer.';
    case 'schule': return r.schule ? 'Schulen gibt es schon.' : null;
    case 'kohle': return r.kraftwerke.includes('kohle') ? 'Dieses Kraftwerk steht schon.' : w.kohle ? null : 'Hier gibt es keine Kohle.';
    case 'wasser': return r.kraftwerke.includes('wasser') ? 'Dieses Kraftwerk steht schon.' : w.fluss ? null : 'Hier fehlt ein Fluss mit Gefälle.';
    case 'oel': return r.kraftwerke.includes('oel') ? 'Dieses Kraftwerk steht schon.' : null;
    case 'stufe': {
      if (istHauptstadt(i)) return 'Die Hauptstadt wächst Haus für Haus.';
      if (r.stufe >= HOECHSTE_STUFE) return 'Höher geht es nicht.';
      const ziel = r.stufe + 1, { deckung } = strom(p, staat);
      if (ziel >= PROJEKTREGEL.strasseAb && !r.verkehr) return 'Erst braucht es eine Straße.';
      if (ziel >= PROJEKTREGEL.bahnAb && r.verkehr < 2) return 'Erst braucht es eine Bahn.';
      if (ziel >= PROJEKTREGEL.schuleAb && !r.schule) return 'Erst braucht es Schulen.';
      if (ziel > 2 && deckung < 0.9) return 'Erst braucht das Land mehr Strom.';
      if (ziel >= PROJEKTREGEL.zustimmungAb && p.staaten[staat].politik.zustimmung < PROJEKTREGEL.zustimmung) return `Erst müssen ${PROJEKTREGEL.zustimmung} % hinter dir stehen.`;
      return null;
    }
    default: return 'Dieses Projekt gibt es nicht.';
  }
}

/** Fehlende Waren und fehlendes Geld als Satz, oder null */
export function fehltDafuer(s: Staat, kosten: Mengen, geld: number): string | null {
  const luecken = eintraege(kosten).filter(([w, n]) => s.vorrat[w] < n).map(([w, n]) => `${Math.ceil(n - s.vorrat[w])} ${WAREN[w].name}`);
  if (s.geld < geld) luecken.push(`${Math.ceil(geld - s.geld)} Geld`);
  return luecken.length ? `Es fehlt: ${luecken.join(', ')}.` : null;
}

export function bezahle(s: Staat, kosten: Mengen, geld: number): void {
  gibAus(s, 'bauen', geld);
  for (const [w, n] of eintraege(kosten)) { s.vorrat[w] -= n; s.buch.ab[w] += n; }
}

export function starteProjekt(p: Partie, s: Staat, i: number, was: Projekt): Ergebnis {
  const grund = projektHindernis(p, s.nr, i, was);
  if (grund) return { ok: false, grund };
  const w = projektwerte(p, i, was), fehlt = fehltDafuer(s, w.kosten, w.geld);
  if (fehlt) return { ok: false, grund: fehlt };
  bezahle(s, w.kosten, w.geld);
  p.regionen[i].bau = { was, seit: monat(p), fertig: monat(p) + w.monate };
  return { ok: true };
}

/** Schließt fertige Projekte ab. */
export function projekteMonat(p: Partie, s: Staat): void {
  const m = monat(p);
  for (const i of regionenVon(p, s.nr)) {
    const r = p.regionen[i];
    if (!r.bau || r.bau.fertig > m) continue;
    const { was } = r.bau, { name } = projektwerte(p, i, was);
    r.bau = null;
    if (was === 'stufe') {
      r.stufe++; s.zaehler.stufen++;
      if (r.stufe >= 3) rekord(p, s, `stufe${r.stufe}` as Rekord);
    }
    else if (was === 'strasse') r.verkehr = 1;
    else if (was === 'bahn') r.verkehr = 2;
    else if (was === 'hafen') r.hafen = true;
    else if (was === 'schule') r.schule = true;
    else r.kraftwerke.push(was);
    melde(p, s.nr, was === 'stufe' ? `${REGIONEN[i].name} erreicht Stufe ${r.stufe}: ${STUFEN[r.stufe - 1].name}.` : `${REGIONEN[i].name}: ${name} fertig.`, 'gut');
    if (was === 'bahn' || was === 'hafen' || was === 'wasser') rekord(p, s, was);
  }
}

export const leereMengen = (): Record<(typeof WARENLISTE)[number], number> => Object.fromEntries(WARENLISTE.map(w => [w, 0])) as Record<(typeof WARENLISTE)[number], number>;
