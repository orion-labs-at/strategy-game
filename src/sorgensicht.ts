/**
 * Teil der Schnittstelle: worüber die Beraterin spricht, wenn sie keinen Bau und kein Gesetz zu raten hat. Erst was sofort wehtut, dann was die Wahl kosten kann.
 * Hier wird nur gelesen. Keine dieser Abfragen verändert die Partie.
 */
import { auftragsproblem, dauersaldo, ganzeProzent, ministerVon, monat, schaetze, steuerfolgen, steuerProblem, STEUERTHEMA, stromsorge, umsturzIn, wahlstand, type Aktion, type Partie, type Staat } from './logik';
import { WUNSCHZETTEL } from './werte/amtszeit';
import { aufgabeGegen, aufgabenwerte, MINISTER, type Aufgabe } from './werte/kabinett';
import { WAHL } from './werte/politik';
import { LANDRAT, SORGE, VORAUS } from './werte/rat';
import { SPIELER } from './werte/staaten';
import { STEUERLISTE, STEUERREGEL, steuerwerte, type Steuer } from './werte/steuern';
import { fuelle, gross, inMonaten, punkteText } from './werte/themen';
import { amtszeit } from './amtszeitsicht';
import { ampel, warum, type Kernwert } from './lagesicht';
import type { Beraterziel } from './weltsicht';

export interface Sorge {
  titel: string; text: string;
  /** Duldet keinen Aufschub und geht jedem anderen Rat vor */
  eilt: boolean;
  /** Steht auch über dem, was sonst noch eilt */
  zuerst: boolean;
  /** Wohin der Knopf führt: an eine Stelle im Büro oder zur Warum-Karte eines Kernwerts */
  ziel: Beraterziel | null; wert: Kernwert | null; knopf: string;
  /** Der eine Schritt, der am meisten hilft, wenn ihn gerade jemand übernehmen kann */
  gleich: { text: string; aktion: Aktion } | null;
}

/** Was oben rot ist, in der Reihenfolge, in der es wehtut. Die Stimmung steht hinten, denn von ihr handelt schon die Wahl. */
const ROT: readonly Kernwert[] = ['versorgung', 'geld', 'strom', 'stimmung', 'arbeit'];

/** Eine Stufe weniger, wenn die Kasse das bis zur Wahl trägt, sonst null */
function gesenkt(p: Partie, s: Staat, was: Steuer): Sorge['gleich'] {
  const satz = s.steuern[was] - STEUERREGEL.schritt, rest = Math.min(VORAUS.monate, s.politik.wahl - monat(p));
  if (s.geld <= LANDRAT.reich || steuerProblem(p, s, was, satz)) return null;
  const { einnahme, jetzt } = steuerfolgen(p, SPIELER, was, satz);
  return s.geld + (dauersaldo({ p, s }) + einnahme - jetzt) * rest < LANDRAT.arm ? null : { text: fuelle(SORGE.senken, { name: steuerwerte(was).name, satz }), aktion: { art: 'steuer', was, satz } };
}

const kuemmern = (wer: keyof typeof MINISTER): string => fuelle(WUNSCHZETTEL.kuemmern, { name: MINISTER[wer].kurz });
/** Welcher Minister es dir mit dieser Aufgabe abnimmt. Wer schon etwas tut, ließe es dafür liegen, das entscheidest du am Kabinettstisch. */
function abgeben(p: Partie, s: Staat, was: Aufgabe | undefined): { gleich: Sorge['gleich']; dran: string } {
  const amt = was && aufgabenwerte(was).amt, x = amt ? ministerVon(s, amt) : null, a = amt && x && !x.aufgabe && !auftragsproblem(p, s, amt, was) ? schaetze(p, s, amt, was) : null;
  return { gleich: a && x && a.urteil !== 'nicht' && !a.zuTeuer ? { text: kuemmern(x.wer), aktion: { art: 'auftrag', amt: amt!, was: was! } } : null, dran: x?.aufgabe?.was === was && x ? fuelle(WUNSCHZETTEL.dran, { name: MINISTER[x.wer].kurz }) : '' };
}

/** Höchstens eine. null heißt: Es läuft wirklich. */
export function sorge(p: Partie): Sorge | null {
  if (p.umfang !== 'land' || p.ende) return null;
  const s = p.staaten[SPIELER], sturz = umsturzIn(p, s), rot = ampel(p).filter(a => a.zustand === 'schlecht').sort((a, b) => ROT.indexOf(a.wert) - ROT.indexOf(b.wert)), stand = wahlstand(p, s);
  const volk: Beraterziel = { art: 'staat', reiter: 'volk' }, schlimmste = (wert: Kernwert): string => { const z = warum(p, wert).zeilen.find(x => !x.gut && x.hilft); return z ? `${z.text}: ${z.anzeige}. ${z.hilft}` : ''; };
  const ausAmpel = ({ wert, text }: (typeof rot)[number], eilt: boolean): Sorge => ({ titel: text, text: wert === 'strom' ? stromsorge(p, SPIELER)?.hilft ?? '' : schlimmste(wert), eilt, zuerst: false, ziel: null, wert, knopf: SORGE.warum, gleich: null });
  if (sturz !== null) {
    const grund = warum(p, 'stimmung').zeilen.find(z => !z.gut && z.hilft);
    return { titel: fuelle(SORGE.umsturz, { wann: inMonaten(sturz) }), text: fuelle(SORGE.umsturzText, { n: ganzeProzent(s.politik.zustimmung), ab: WAHL.umsturzUnter, grund: grund ? fuelle(SORGE.umsturzGrund, { was: grund.text, hilft: grund.hilft! }) : '' }), eilt: true, zuerst: true, ziel: volk, wert: null, knopf: SORGE.hin, gleich: null };
  }
  // Steht das nächste Kraftwerk schon im Bau, ist der Strom kein Grund, alles andere zu verschweigen.
  const imBau = stromsorge(p, SPIELER)?.art === 'imBau', wort = stand?.sorge?.art === 'wort', jetzt = rot.find(a => a.wert === 'versorgung' || !wort && (a.wert === 'geld' || a.wert === 'strom' && !imBau));
  if (jetzt) return ausAmpel(jetzt, true);
  if (stand?.sorge && stand.sorge.art !== 'strom') {
    const { art, text, zahl, hilft, wunsch, thema } = stand.sorge, steuer = wunsch ? undefined : STEUERLISTE.find(x => STEUERTHEMA[x] === thema), gesetz = !wunsch && (thema === 'gesetz' || thema === 'rauch'), zeile = wunsch && amtszeit(p)?.wuensche.find(w => w.was === wunsch), auf = zeile && zeile.aufgabe, x = auf && ministerVon(s, auf.amt), sonst = abgeben(p, s, wunsch || !thema ? undefined : aufgabeGegen(thema, !!s.amtszeit));
    return {
      titel: art === 'wort' ? fuelle(SORGE.wort, { was: text, punkte: punkteText(-zahl) }) : fuelle(stand.dann !== null ? SORGE.bald : SORGE.titel, { was: text, punkte: punkteText(Math.max(1, -zahl)) }),
      text: [zeile ? `${gross(zeile.anzeige)}.` : '', zeile?.dran ? fuelle(WUNSCHZETTEL.dran, { name: zeile.dran }) : hilft, sonst.dran, art !== 'wort' && s.geld > LANDRAT.reich ? fuelle(SORGE.kasse, { n: Math.floor(s.geld) }) : ''].filter(Boolean).join(' '),
      eilt: stand.fehlt > 0 && stand.in <= VORAUS.eilt || wort, zuerst: false, wert: null,
      // Der Knopf führt dorthin, wo es sich ändern lässt.
      ...(steuer ? { ziel: { art: 'staat', reiter: 'steuern', steuer }, knopf: SORGE.steuern } : gesetz ? { ziel: { art: 'staat', reiter: 'parlament' }, knopf: SORGE.gesetze } : { ziel: volk, knopf: wunsch ? SORGE.wunsch : SORGE.hin }),
      // Wer schon etwas tut, lässt es dafür liegen. Das entscheidest du auf dem Wunschzettel.
      gleich: auf && x && !x.aufgabe ? { text: kuemmern(x.wer), aktion: { art: 'auftrag', ...auf } } : steuer && gesenkt(p, s, steuer) || sonst.gleich,
    };
  }
  return rot[0] ? ausAmpel(rot[0], false) : null;
}
