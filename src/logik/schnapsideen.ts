import { EREIGNISLISTE, EREIGNISREGEL, ereigniswerte, type Ereignisart, type Folgen } from '../werte/ereignisse';
import { GRUPPENLISTE } from '../werte/politik';
import { SCHNAPSBILDER as BILD, SCHNAPSLISTE, SCHNAPSREGEL as R, schnapswerte, type Schnapsidee } from '../werte/schnapsideen';
import { inMonaten, satz, zitat } from '../werte/themen';
import { notiere } from './chronik';
import { kostenProblem, laufendeIdee, stadtIn, wirke } from './ereignisse';
import { gehoertGegner } from './gegner';
import { datum, monat } from './kennzahlen';
import { jahreswetter, ortsbezirk } from './lagewerte';
import { druckeEntscheidung } from './presse';
import { STAEDTE } from './szenario';
import type { Ergebnis, Partie, Schnapslauf, Staat } from './typen';
import { wuerfel } from './zufall';

/* Schnapsideen erlässt nur der Spieler. Wer keine erlässt, spielt genau dieselbe Partie wie ohne sie. */

/** Monate bis zum Nachspiel, wenn du die Idee in Monat m erlässt */
export function nachspielIn(p: Partie, was: Schnapsidee, m = monat(p)): number {
  const { nach } = schnapswerte(was);
  return 'im' in nach ? (nach.im - m % 12 + 12) % 12 || 12 : nach.monate;
}

/** Alles, was die Idee ab Monat m bewirkt, mit ihrem Nachspiel. Wartet das auf einen bestimmten Monat, laufen auch Kosten und Haltungen bis dahin. */
export function schnapsfolgen(p: Partie, was: Schnapsidee, m = monat(p)): Folgen {
  const { folgen, nach, nachspiele } = schnapswerte(was), monate = nachspielIn(p, was, m);
  return { ...folgen, ...('im' in nach && folgen.laufend ? { laufend: { ...folgen.laufend, monate } } : {}), danach: { art: nachspiele[0], monate } };
}

/** Warum diese Idee gerade nicht geht, oder null */
export function schnapsProblem(p: Partie, s: Staat, was: Schnapsidee): string | null {
  const w = schnapswerte(was), m = monat(p), letzte = s.schnaps?.at(-1);
  if (!SCHNAPSLISTE.includes(was)) return 'Auf diese Idee ist noch niemand gekommen.';
  if (p.umfang !== 'land') return 'Schnapsideen gibt es nur, wenn du Westdeutschland allein regierst.';
  if (s.schnaps?.some(x => x.was === was)) return letzte!.was === was && letzte!.ende === undefined ? 'Das läuft gerade.' : 'Das hatten wir schon. Jede Schnapsidee geht nur einmal.';
  if (m < R.ab) return `Das Kabinett ist noch nüchtern. Die erste Schnapsidee geht im ${datum(R.ab)}.`;
  if (letzte && letzte.ende === undefined) return letzte.da === undefined ? `Eine Schnapsidee reicht. Erst muss ${zitat(schnapswerte(letzte.was).titel)} ausgestanden sein.` : `Erst wartet das Nachspiel von ${zitat(schnapswerte(letzte.was).titel)} auf deine Antwort.`;
  if (letzte && m < letzte.ende! + R.ruhe) return `Das Kabinett muss erst wieder nüchtern werden. Die nächste geht ${inMonaten(letzte.ende! + R.ruhe - m)}.`;
  if (w.monate && !w.monate.gehen.includes(m % 12)) return w.monate.sonst;
  return kostenProblem(s, { name: w.titel, text: w.text, folgen: schnapsfolgen(p, was) });
}

export function erlasse(p: Partie, s: Staat, was: Schnapsidee): Ergebnis {
  const grund = schnapsProblem(p, s, was);
  if (grund) return { ok: false, grund };
  const m = monat(p), w = schnapswerte(was), { wo } = ereigniswerte(w.nachspiele[0]);
  wirke(p, s, schnapsfolgen(p, was), w.titel, wo === -1 ? -1 : ortsbezirk(p, s, wo, wuerfel(p.startwert, m, 3)));
  (s.schnaps ??= []).push({ was, seit: m });
  druckeEntscheidung(p, s, w.schlagzeile, Object.fromEntries(GRUPPENLISTE.map(g => [g, w.folgen.stimmung?.[g] ?? 0])));
  notiere(p, s, `Schnapsidee: ${satz(w.titel)}`, 'entscheidung');
  return { ok: true };
}

/** Welches Nachspiel es nach heutigem Stand wird. Kein Wurf: Es zählen ein Gesetz und das Wetter des Jahres. */
export function nachspielart(p: Partie, s: Staat, { was, seit }: Schnapslauf): Ereignisart {
  if (was === 'mond') return s.politik.gesetze.schule ? 'mondflug' : 'rheinlandung';
  if (was === 'wetter') return ({ schoen: 'bilderbuchsommer', trocken: 'regenmacher', nass: 'suendenbock' } as const)[jahreswetter(p, Math.floor(seit / 12)).sommer];
  return schnapswerte(was).nachspiele[0];
}

/** Monatswechsel, vor den Ereignissen: Was bis zum Tag des Nachspiels gilt, das zählt. */
export function schnapsMonat(p: Partie, s: Staat): void {
  for (const x of [...s.nachspiel, ...(s.naht ? [s.naht] : [])]) { const lauf = laufendeIdee(s, x.art); if (lauf) x.art = nachspielart(p, s, lauf); }
}

/** In welchem Monat das Nachspiel auf dem Tisch liegt. Steht gerade etwas anderes an, wartet es, bis das vorbei ist, und zwei Monate vor der Wahl noch einen. null, wenn nichts läuft */
export function schnapstermin(p: Partie, s: Staat): number | null {
  const lauf = s.schnaps?.at(-1), m = monat(p);
  if (!lauf || lauf.ende !== undefined) return null;
  if (lauf.da !== undefined) return lauf.da;
  const meins = (x: { art: Ereignisart }): boolean => laufendeIdee(s, x.art) === lauf, wartet = s.nachspiel.find(meins);
  if (!wartet) return s.naht?.ab ?? m + 1;
  const termin = Math.max(wartet.ab, m + 2, s.ereignisAb, s.naht ? s.naht.ab + EREIGNISREGEL.land.von : 0);
  return termin + Number(gehoertGegner(s, termin));
}

/* ---------- Für die Karte ---------- */

export interface Riesenzwerg { stadt: string; feld: number; /** Monat, seit dem er steht */ seit: number; /** Das Rathaus wurde aufgestockt und ist wieder höher. */ rathausHoeher: boolean }
/** Der Zwerg, der höher ist als das Rathaus. Er steht vom Nachspiel an, bis du ihn abtragen lässt. */
export function riesenzwerg(p: Partie, s: Staat): Riesenzwerg | null {
  const x = s.schnaps?.find(l => l.nach === 'riesenzwerg');
  if (!x || x.wahl === BILD.zwergWeg) return null;
  const stadt = stadtIn(p, x.bezirk!, EREIGNISLISTE.indexOf('riesenzwerg'));
  return { stadt, feld: STAEDTE.find(c => c.name === stadt)!.feld, seit: x.da!, rathausHoeher: x.wahl === BILD.rathausHoeher };
}

export interface Rakete {
  /** Die Stadt, bei der sie gebaut wird */
  stadt: string; feld: number;
  /** Monat, in dem der Bau begann, und Monat des Starts. Vor dem Start ist er geschätzt. */
  seit: number; start: number;
  gestartet: boolean;
  /** Ob sie wirklich fliegt. Sonst landet sie im Rhein. Vor dem Start: nach heutigem Stand */
  fliegt: boolean;
  /** Sie wurde aus dem Rhein geborgen und ist weg. */
  geborgen: boolean;
  /** Rundfahrten um die Spitze im Rhein */
  ausflug: boolean;
  /** Das Startgerüst steht, nach dem Start noch kurze Zeit leer. */
  geruest: boolean;
  /** Monat, in dem du nach dem Flug noch eine bestellt hast */
  zweite: number | null;
}
export function rakete(p: Partie, s: Staat): Rakete | null {
  const x = s.schnaps?.find(l => l.was === 'mond');
  if (!x) return null;
  const { name, feld } = STAEDTE.find(c => c.name === BILD.startplatz)!, fliegt = (x.nach ?? nachspielart(p, s, x)) === 'mondflug';
  const zweite = fliegt && x.wahl === BILD.nochEine ? x.ende! : null;
  return {
    stadt: name, feld, seit: x.seit, start: x.da ?? schnapstermin(p, s)!, gestartet: x.da !== undefined, fliegt, geborgen: !fliegt && x.wahl === BILD.geborgen, ausflug: !fliegt && x.wahl === BILD.ausflug,
    geruest: x.ende === undefined || zweite !== null || monat(p) < x.da! + BILD.geruestBleibt, zweite,
  };
}

/** Städte, an denen gerade ein Festzelt steht: solange die Bierpreisbremse läuft, bis ihr Nachspiel beantwortet ist */
export function biergaerten(s: Staat): { stadt: string; feld: number }[] {
  const x = s.schnaps?.at(-1);
  return x?.was === 'bierpreis' && x.ende === undefined ? BILD.biergaerten.map(name => ({ stadt: name, feld: STAEDTE.find(c => c.name === name)!.feld })) : [];
}
