import { AMTSTHEMEN, THEMENPLAN as T, WEHR, WEHRFORMEN, WEHRTEXTE, type Amtsthema } from '../werte/amtszeit';
import { ereigniswerte, type Ereignisart, type Lagewert } from '../werte/ereignisse';
import { fuelle } from '../werte/themen';
import { belege, freierPlatz } from './amtszeit';
import { gehoertGegner } from './gegner';
import { arbeitskraefte, monat, stellen } from './kennzahlen';
import { feldzugVon } from './krieg';
import { melde } from './meldungen';
import { inNot } from './scherz';
import { STAEDTE, stadtBei } from './szenario';
import type { Partie, Staat } from './typen';
import { gruendeArmee } from './wehr';

/* Die drei großen Fragen nach dem ersten Wahlsieg. Welche wann kommt, folgt aus der Lage. Beantwortet werden sie wie jede Akte, aber immer von dir. */

export const istThema = (art: Ereignisart): art is Amtsthema => (AMTSTHEMEN as readonly Ereignisart[]).includes(art);

/** Solange geschossen oder mobil gemacht wird, redet niemand über Kuchen. */
export const kriegszeit = (p: Partie): boolean => !!feldzugVon(p) || !p.krieg?.ende && ['mobil', 'ultimatum'].includes(p.krieg?.vorlauf?.stufe ?? '');

/** Was heute für dieses Thema spricht, 0 = nichts, und was davon auf der Karte steht */
export function anlass(p: Partie, s: Staat, was: Amtsthema): { wert: number; weil: Lagewert[] } {
  const jeKraft = stellen(p, s.nr) / Math.max(1, arbeitskraefte(p, s.nr)), vorJahr = s.verlauf.at(-13), reich = s.geld >= T.geld;
  const passt = was === 'zuzug' ? jeKraft >= T.zuzug : was === 'armee' ? jeKraft <= T.armee : reich || !!vorJahr && s.kraft >= vorJahr * (1 + T.wachstum);
  return passt ? { wert: T.wert[was], weil: was === 'zuzug' ? ['werke', 'aufbau'] : was === 'armee' ? [] : [reich ? 'kasseVoll' : 'gross'] } : { wert: 0, weil: [] };
}

/** Das nächste Thema: ab welchem Monat ihm der Platz gehört und ob es heute angekündigt wird. null, wenn keines mehr kommt oder gerade keines kommen darf */
export function themenplan(p: Partie, s: Staat): { was: Amtsthema; ab: number; jetzt: boolean } | null {
  const a = s.amtszeit, m = monat(p);
  if (!a || p.frei || kriegszeit(p) || m + 1 >= s.politik.wahl - T.vorDerWahl) return null;
  // Ein alter Stand zählt ab dem Tag, an dem er wieder geladen wurde.
  const seit = Math.max(a.seit, a.erste), rest = s.politik.wahl - seit, schon = a.themen.filter(t => t.ab >= seit).length, fenster = T.fenster[schon];
  if (!fenster || rest < T.eine || rest < T.alle && schon) return null;
  // Wo gehungert und gefroren wird, bleibt der Kuchen in der Küche.
  const offen = AMTSTHEMEN.filter(was => !a.themen.some(t => t.was === was) && !(was === 'aufschwung' && inNot(s)));
  if (!offen.length) return null;
  const liste = offen.map(was => ({ was, wert: anlass(p, s, was).wert })).sort((x, y) => y.wert - x.wert), fest = schon === 1 && offen.includes('armee');
  return { was: fest ? 'armee' : liste[0].was, ab: seit + fenster.ab, jetzt: m >= seit + fenster.ab && (fest || liste[0].wert > 0 || m >= seit + fenster.bis) };
}

/** Bringt das nächste Thema auf den Weg, sobald sonst nichts angekündigt ist. Vor `ereignisMonat`, dort wird es noch am selben Tag angekündigt. */
export function themenMonat(p: Partie, s: Staat): void {
  const m = monat(p), plan = themenplan(p, s);
  if (s.naht && istThema(s.naht.art) && kriegszeit(p)) s.naht.ab = Math.max(s.naht.ab, m + 1);
  if (!plan?.jetzt || s.naht || m + 1 < s.ereignisAb || gehoertGegner(s, m + 1)) return;
  s.amtszeit!.themen.push({ was: plan.was, ab: m });
  s.nachspiel.unshift({ art: plan.was, ab: m + 1, bezirk: ereigniswerte(plan.was).wo as number });
  if (plan.was !== 'armee' || s.wehr) return;
  // Bevor jemand fragt, ist schon vermessen.
  const feld = kasernenplatz(p);
  if (feld >= 0) { s.amtszeit!.vermessen = feld; belege(p); }
}
/** Zwei mal zwei Felder für die Kaserne, die Ecke links oben, oder -1 */
function kasernenplatz(p: Partie): number {
  for (const stadt of WEHR.staedte) { const feld = freierPlatz(p, STAEDTE.find(x => x.name === stadt)!.feld, 2); if (feld >= 0) return feld; }
  return -1;
}

/** Hält fest, was du auf eine große Frage geantwortet hast. Verstreicht die Frist, ist es die erste Antwort. Ein Ja zur Armee gilt sofort. */
export function merkeThema(p: Partie, s: Staat, art: Ereignisart, wahl: number): void {
  const t = s.amtszeit?.themen.find(x => x.was === art);
  if (!t) return;
  const { vermessen } = s.amtszeit!, war = t.wahl, sag = (text: string) => { if (vermessen !== undefined) melde(p, s.nr, fuelle(text, { stadt: stadtBei(p, vermessen) }), 'info', vermessen); };
  Object.assign(t, { wahl, da: monat(p) });
  if (art !== 'armee' || !wahl) return;
  if (wahl === 1) { sag(WEHRTEXTE.sportplatz); return; }
  gruendeArmee(p, s, WEHRFORMEN[wahl - 2], vermessen ?? kasernenplatz(p));
  belege(p);
  if (war === 1) sag(WEHRTEXTE.weicht);
}
