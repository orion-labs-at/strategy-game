import { ANZEIGENLISTE, anzeigenwerte, type Anzeigenart } from '../werte/anzeigen';
import { BEKANNTMACHUNGEN, SPRUECHE } from '../werte/fundstuecke';
import { GRUNDPREIS } from '../werte/handel';
import { URSACHEN, WAHL } from '../werte/politik';
import type { Blatt } from '../werte/presse';
import { RADIOLISTE, radiowerte, SENDUNGEN, type Radioart, type Sendung } from '../werte/radio';
import { SCHERZ, type Moment } from '../werte/scherz';
import { SPIELER } from '../werte/staaten';
import { TITELLISTE, TITELREGEL, type Titelart } from '../werte/titel';
import { bezirkVon } from './bezirke';
import { gebaeudeVon, monat } from './kennzahlen';
import { lagewerte } from './lagewerte';
import { imWahlkampf } from './politik';
import { darfScherzen, hatVerein } from './scherz';
import { streikt, wachstum } from './stimmung';
import { stadtlagen } from './szenario';
import type { Partie, Staat } from './typen';
import { wuerfel } from './zufall';

/* Reine Verzierung: Anzeigen, Radiozeilen, Zettel, Sätze und Titel. Nichts davon wirkt auf die Partie, sie merkt sich nur in `druck.zaehler`, in welchem Monat welche Zeile dran war. Deshalb nie `zufall` und nie `p.nummer`. */

const nurHier = (p: Partie, s: Staat): boolean => p.umfang === 'land' && s.nr === SPIELER;
const zaehlname = (a: Anzeigenart): string => `${anzeigenwerte(a).rubrik === 'welt' ? 'welt' : 'anzeige'}-${a}`;

/** Passt dieser Moment gerade? Gibt eine Prüfung zurück, damit die Messwerte je Auswahl nur einmal gerechnet werden. */
function pruefer(p: Partie, s: Staat): (w: Moment | undefined) => boolean {
  const lage = lagewerte(p, s), q = s.politik, m = monat(p);
  return w => !w || (w.lage === undefined || lage[w.lage] >= SCHERZ.lage) && (!w.brief || !!q.druck.zaehler[`brief-${w.brief}`]) && (w.gueter === undefined || s.zaehler.gueter >= w.gueter)
    && (!w.teuer || p.markt[w.teuer].preis >= GRUNDPREIS[w.teuer] * SCHERZ.teuer) && (!w.wahl || (w.wahl === 'kampf' ? imWahlkampf(p, s) : !!q.letzteWahl && !imWahlkampf(p, s)))
    && (!w.gesetz || q.gesetze[w.gesetz[0]] === w.gesetz[1]) && (!w.streik || streikbezirk(p, s) >= 0) && (!w.waechst || (wachstum(s) ?? 0) >= URSACHEN.wachstum) && (w.bis === undefined || m <= w.bis) && (!w.verein || hatVerein(s, w.verein));
}

/* ---------- Anzeigen ---------- */

/** Zwei oder drei Vereinszeilen stehen je Partie im Vereinsregister. Als Anzeige kommen sie dann nicht noch einmal. */
export function registerzeilen(p: Partie): Anzeigenart[] {
  const alle = ANZEIGENLISTE.filter(a => anzeigenwerte(a).rubrik === 'verein'), wert = (a: Anzeigenart) => wuerfel(p.startwert, ANZEIGENLISTE.indexOf(a), 41);
  return alle.sort((a, b) => wert(a) - wert(b)).slice(0, wuerfel(p.startwert, 42) < 0.5 ? 2 : 3);
}

/** Anzeigen stehen in Zeitungen, nicht im Rundfunk und nicht auf dem Flugblatt. */
export const druckt = (b: Blatt): boolean => b !== 'rundfunk' && b !== 'flugblatt';

/** Sucht die Anzeige für die nächste Ausgabe und merkt sie sich. Was gerade zur Lage passt, geht vor. Ist nichts mehr übrig, bleibt die Stelle leer. */
export function waehleAnzeige(p: Partie, s: Staat, schlecht: boolean): Anzeigenart | undefined {
  if (!nurHier(p, s) || schlecht || !darfScherzen(p, s)) return undefined;
  const { zaehler } = s.politik.druck, m = monat(p), passt = pruefer(p, s), register = registerzeilen(p), welt = ANZEIGENLISTE.some(a => anzeigenwerte(a).rubrik === 'welt' && m - (zaehler[zaehlname(a)] ?? -SCHERZ.weltAlle) < SCHERZ.weltAlle);
  let best: Anzeigenart | undefined, wert = -1;
  ANZEIGENLISTE.forEach((a, i) => {
    const w = anzeigenwerte(a), davor = w.nach ? zaehler[`anzeige-${w.nach}`] ?? m : -1;
    if (zaehlname(a) in zaehler || register.includes(a) || w.rubrik === 'welt' && welt || !passt(w.wann) || davor >= m) return;
    const n = (w.wann || w.nach ? 1 : 0) + wuerfel(p.startwert, m, i, 43);
    if (n > wert) { wert = n; best = a; }
  });
  if (best) zaehler[zaehlname(best)] = m;
  return best;
}

/* ---------- Radio ---------- */

/** Die Nachricht des Rundfunks aus diesem Monat. Gibt es eine, hört niemand die Unterhaltung. */
export const rundfunknachricht = (p: Partie, s: Staat): string | null => s.politik.zeitung.findLast(a => a.monat === monat(p) && a.texte.some(t => t.blatt === 'rundfunk'))?.texte.find(t => t.blatt === 'rundfunk')!.text ?? null;

/** Einmal im Monat gewinnt die erste Zeile, die passt. Läuft ohnehin eine Nachricht, bleibt sie für später aufgehoben. */
export function radioMonat(p: Partie, s: Staat): void {
  if (!nurHier(p, s) || !darfScherzen(p, s) || rundfunknachricht(p, s) !== null) return;
  const { zaehler } = s.politik.druck, m = monat(p), passt = pruefer(p, s);
  const zuletzt = (x: Sendung): number => Math.max(...RADIOLISTE.filter(r => radiowerte(r).sendung === x).map(r => zaehler[`radio-${r}`] ?? -99));
  const art = RADIOLISTE.find(r => { const { sendung, wann } = radiowerte(r); return !(`radio-${r}` in zaehler) && passt(wann) && m - zuletzt(sendung) >= (SENDUNGEN[sendung].alle ?? 1); });
  if (art) zaehler[`radio-${art}`] = m;
}

/** Die Zeile dieses Monats, null = Tanzmusik */
export const radioart = (p: Partie, s: Staat): Radioart | null => RADIOLISTE.find(r => s.politik.druck.zaehler[`radio-${r}`] === monat(p)) ?? null;

/** Ein Bezirk, in dem gerade gestreikt wird, oder -1 */
export const streikbezirk = (p: Partie, s: Staat): number => s.bezirke.findIndex(b => streikt(b, monat(p)));
/** Der Bezirk mit den meisten Schloten */
export function rauchbezirk(p: Partie, s: Staat): number {
  const n = s.bezirke.map(() => 0);
  for (const g of gebaeudeVon(p, s.nr)) if (!g.bau && ['stahlwerk', 'fabrik', 'kraftwerk'].includes(g.typ)) n[bezirkVon(p, g.feld)]++;
  return n.indexOf(Math.max(...n));
}

/* ---------- Zettel, Sätze und Titel ---------- */

/** Der Zettel, der dieses Halbjahr am Regierungssitz hängt */
export function bekanntmachung(p: Partie, s: Staat): string | null {
  const b = BEKANNTMACHUNGEN[Math.floor(monat(p) / SCHERZ.aushang)];
  return !b || b.geraeumt && stadtlagen(p, s.nr)[0]?.ruinen !== 0 ? null : b.text;
}

/** Der Satz, der der Staatssekretärin gerade herausrutscht. Meistens fällt ihr keiner ein. */
export function spruch(p: Partie, s: Staat): string | null {
  const m = monat(p), seit = (von: number, streut: number, i: number): boolean => { const ab = von + Math.floor(wuerfel(p.startwert, i, 45) * streut); return m >= ab && m < ab + SCHERZ.spruch; };
  if (m === 0) return SPRUECHE.antritt;
  if (s.politik.letzteWahl || p.frei) return null;
  return seit(WAHL.erste - WAHL.wahlkampf, WAHL.wahlkampf - SCHERZ.spruch, 9) ? SPRUECHE.wahlkampf : SPRUECHE.dazwischen.find((_, i) => seit(4 + i * 7, 4, i)) ?? null;
}

/** Die Titel dieses Wahlabends. An jedem anderen Tag gibt es keine. */
export function titel(p: Partie, s: Staat): Titelart[] {
  const { letzteWahl: w, druck: { zaehler }, gesetze } = s.politik;
  if (!w || w.monat !== monat(p)) return [];
  const verdient: Record<Titelart, boolean> = {
    denkmalpfleger: s.zaehler.geraeumt === 0, unsichtbar: !zaehler.selbst && (zaehler.versaeumt ?? 0) >= TITELREGEL.versaeumt, ehrenwort: (zaehler.gebrochen ?? 0) >= TITELREGEL.gebrochen,
    erdrutsch: w.gewonnen && w.anteil < TITELREGEL.knapp, chefredakteur: gesetze.presse > 0,
  };
  return TITELLISTE.filter(t => verdient[t]).slice(0, TITELREGEL.hoechstens);
}
