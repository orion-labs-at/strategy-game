import { BESUCH, GRUPPEN, GRUPPENLISTE, NEUANFANG, PARTEIEN, PARTEILISTE, STIMMUNG, STREIK, WAHL, type Gruppe } from '../werte/politik';
import { aufgabeGegen, aufgabenwerte } from '../werte/kabinett';
import { WAHLABEND } from '../werte/kabinetttexte';
import { imBezirk, inMonaten as in_, zitat } from '../werte/themen';
import { antreten, raeumeAmt } from './amtszeit';
import { je, klemme } from './felder';
import { buendle, druckeSieg, gegenlauf, hinterher, istStation, nachDemSieg, uebernimm } from './gegner';
import { gibAus } from './haushalt';
import { monat } from './kennzahlen';
import { raeumeStuehle } from './treue';
import { melde } from './meldungen';
import { drucke } from './presse';
import { fasseZusammen, landesgruende, stoss } from './stimmung';
import { stromsorge } from './strom';
import { schreibeUrteil } from './urteil';
import { wahlerinnerung } from './wort';
import type { Bezirk, Ende, Ergebnis, Grund, Partie, Staat } from './typen';

const nein = (grund: string): Ergebnis => ({ ok: false, grund });

/* ---------- Wer hingeht ---------- */

/** So ginge die Wahl heute aus. `beteiligung` steht nur bei knappem Stand da: wie viele von 100 Anhängern und Gegnern hingehen und um wie viele Punkte das den Ausgang verschiebt. */
export interface Wahlaussicht { anteil: number; bezirke: number[]; beteiligung: { anhaenger: number; gegner: number; punkte: number } | null }

/** Kein Würfel: Das Ergebnis ist die Stimmung. Nur wenn sie fast genau an der Hälfte liegt, entscheidet, wer wählen geht. Wer zufrieden ist, geht eher hin, wer hungert oder friert, bleibt eher zu Hause. */
export function wahlaussicht(s: Staat): Wahlaussicht {
  const B = WAHL.beteiligung, volk = s.bezirke.reduce((n, b) => n + b.einwohner, 0) || 1, stand = s.bezirke.reduce((n, b) => n + b.einwohner * b.zustimmung, 0) / volk;
  if (Math.abs(stand - WAHL.noetig) >= WAHL.knapp) return { anteil: stand, bezirke: s.bezirke.map(b => b.zustimmung), beteiligung: null };
  const eifer = (b: Bezirk, g: Gruppe): number => klemme(B.grund + (b.stimmung[g] - 50) * B.jePunkt - (s.hunger + s.kaelte) * B.not, B.von, B.bis) / 100;
  const urnen = s.bezirke.map(b => { const dafuer = GRUPPENLISTE.reduce((n, g) => n + b.anteile[g] * b.stimmung[g] / 100 * eifer(b, g), 0); return { dafuer, dagegen: (1 - b.zustimmung / 100) * B.grund / 100 }; });
  const summe = (was: 'dafuer' | 'dagegen'): number => urnen.reduce((n, u, i) => n + u[was] * s.bezirke[i].einwohner, 0) / volk, dafuer = summe('dafuer'), dagegen = summe('dagegen');
  const punkte = klemme(dafuer / (dafuer + dagegen) * 100 - stand, -WAHL.knapp, WAHL.knapp);
  // Jeder Bezirk verschiebt sich gleich weit. So ergeben die Bezirke am Wahlabend zusammen genau das Ergebnis.
  return { anteil: stand + punkte, bezirke: s.bezirke.map(b => klemme(b.zustimmung + punkte, 0, 100)), beteiligung: { anhaenger: dafuer / stand * 1e4, gegner: B.grund, punkte } };
}

/* ---------- Wahlkampf ---------- */

export interface Umfrage extends Wahlaussicht { /** Monate bis zur Wahl */ in: number; noetig: number; /** Nummer des Bezirks, in dem am wenigsten für dich stimmen */ schwach: number; /** Je Gruppe die zwei stärksten Gründe mit ihrer Wirkung in Punkten */ gruende: Record<Gruppe, Grund[]> }
/** Umfrage je Bezirk. Es gibt sie nur im Wahlkampf, sonst null. Ohne Wahlen auch keine Umfragen. */
export function umfrage(p: Partie, staat: number): Umfrage | null {
  const s = p.staaten[staat], rest = s.politik.wahl - monat(p), heute = wahlaussicht(s);
  return p.frei && s.nr === 0 || rest > WAHL.wahlkampf ? null : { ...heute, in: Math.max(0, rest), noetig: WAHL.noetig, schwach: heute.bezirke.indexOf(Math.min(...heute.bezirke)), gruende: je(GRUPPENLISTE, g => s.politik.gruende[g].slice(0, WAHL.gruende)) };
}

/** Warum ein Besuch gerade nicht geht, oder null */
export function besuchProblem(p: Partie, s: Staat, nr: number): string | null {
  const b = s.bezirke[nr], m = monat(p);
  if (!b) return 'Diesen Bezirk gibt es nicht.';
  if (s.politik.besuchAb > m) return `Du bist gerade erst zurück. Nächster Besuch ${in_(s.politik.besuchAb - m)}.`;
  // Wo jemand gegen dich redet, darfst du immer hin.
  if (b.besuchAb > m && !istStation(s, nr, m)) return `Du warst erst vor Kurzem ${imBezirk(b.name)}. Wieder sinnvoll ${in_(b.besuchAb - m)}.`;
  return s.geld < BESUCH.kosten ? `Ein Besuch kostet ${BESUCH.kosten} Geld. Es fehlt: ${Math.ceil(BESUCH.kosten - s.geld)} Geld.` : null;
}
/** So viel hebt ein Besuch jetzt die Stimmung im Bezirk. */
export const besuchswirkung = (s: Staat): number => s.hunger > 0.05 || s.kaelte > 0.05 ? BESUCH.inNot : BESUCH.wirkung;

export function besuche(p: Partie, s: Staat, nr: number): Ergebnis {
  const grund = besuchProblem(p, s, nr), m = monat(p), b = s.bezirke[nr];
  if (grund) return nein(grund);
  gibAus(s, 'entscheidungen', BESUCH.kosten);
  s.politik.besuchAb = m + (s.politik.wahl - m <= WAHL.wahlkampf ? BESUCH.ruheWahlkampf : BESUCH.ruhe);
  b.besuchAb = m + BESUCH.ruheBezirk;
  stoss(s, 'Dein Besuch', besuchswirkung(s), [nr]);
  melde(p, s.nr, hinterher(p, s, nr) ?? `Du warst ${imBezirk(b.name)} und hast zugehört. Die Stimmung dort steigt.`, 'gut');
  drucke(p, s, 'besuch', nr);
  return { ok: true };
}

/* ---------- Wahltag ---------- */

const komma = (n: number): string => zehntelProzent(n).toFixed(1).replace('.', ',');

/** Was dem ganzen Volk am meisten schadet, das Schlimmste zuerst. Die Gegenseite ist ein Posten, wie in der Tabelle am Wahlabend. */
const schlimmste = (s: Staat, gruende: Urnen['lage']['gruende']) => buendle(gegenlauf(s)?.partei, gruende).filter(x => x.zahl < 0).slice(0, 3);

/** Ganze Prozent, die nie so tun, als wäre die Hälfte schon erreicht: 49,8 sind noch keine 50. */
export const ganzeProzent = (n: number): number => n < WAHL.noetig ? Math.min(Math.round(n), WAHL.noetig - 1) : Math.round(n);

/** Dasselbe mit einer Stelle hinter dem Komma: 49,97 sind noch keine 50,0. */
export const zehntelProzent = (n: number): number => { const x = Math.round(n * 10) / 10; return n < WAHL.noetig ? Math.min(x, WAHL.noetig - 0.1) : x; };

/** Wo du für die nächste Wahl stehst. null, solange sie weit weg ist oder keine mehr kommt */
export interface Wahlstand { in: number; heute: number; noetig: number; /** Punkte bis zur Hälfte, 0 = heute würde es reichen */ fehlt: number; /** So knapp, dass zählt, wer wählen geht */ knapp: boolean; /** Warum es anders ausgeht, als die Stimmung vermuten lässt, sonst null */ warum: string | null; /** Was gerade am meisten kostet, solange noch etwas fehlt */ sorge: { text: string; hilft: string; zahl: number } | null; text: string }
export function wahlstand(p: Partie, s: Staat): Wahlstand | null {
  const rest = s.politik.wahl - monat(p), { anteil, beteiligung } = wahlaussicht(s), heute = ganzeProzent(anteil), fehlt = Math.max(0, WAHL.noetig - heute), mehr = heute - WAHL.noetig;
  if (p.frei || rest > WAHL.rueckstandAb) return null;
  // Nur wenn die Beteiligung das Ergebnis wirklich dreht, braucht es eine Erklärung.
  const gedreht = !!beteiligung && anteil >= WAHL.noetig !== anteil - beteiligung.punkte >= WAHL.noetig, warum = gedreht ? fehlt ? 'viele deiner Anhänger bleiben zu Hause' : 'deine Anhänger gehen eher hin' : null;
  const stand = fehlt ? `Dir ${fehlt === 1 ? 'fehlt noch ein Punkt' : `fehlen noch ${fehlt} Punkte`} zum Wahlsieg.` : mehr ? `Heute würdest du gewinnen, mit ${mehr === 1 ? 'einem Punkt' : `${mehr} Punkten`} Vorsprung.` : 'Heute würdest du gerade so gewinnen.';
  // Wer gewinnen würde, hört trotzdem, wenn das Licht ausgeht.
  const dunkel = fehlt ? null : stromsorge(p, s.nr), gruende = fehlt || dunkel ? landesgruende(p, s).gruende : [], sorge = fehlt ? schlimmste(s, gruende)[0] ?? null : dunkel && { ...dunkel, zahl: gruende.find(x => x.text === dunkel.text)?.zahl ?? 0 };
  return { in: Math.max(0, rest), heute, noetig: WAHL.noetig, fehlt, knapp: !!beteiligung, warum, sorge: sorge && { text: sorge.text, hilft: sorge.hilft ?? '', zahl: sorge.zahl }, text: `${stand}${beteiligung ? ` So knapp zählt, wer wählen geht${warum ? `, und ${warum}` : ''}.` : ''}` };
}

/** Was am Wahltag in den Urnen liegt */
export interface Urnen { aussicht: Wahlaussicht; lage: ReturnType<typeof landesgruende> }
/** Wer gewählt wird, entscheidet die Stimmung am letzten Tag des Monats, vor der Monatsabrechnung. So stimmt die Umfrage, die eben noch auf dem Schreibtisch lag. null, wenn keine Wahl ist */
export const wahltag = (p: Partie, s: Staat): Urnen | null => p.frei && s.nr === 0 || monat(p) < s.politik.wahl ? null : { aussicht: wahlaussicht(s), lage: landesgruende(p, s) };

export function waehle(p: Partie, s: Staat, { aussicht, lage }: Urnen = { aussicht: wahlaussicht(s), lage: landesgruende(p, s) }): void {
  const q = s.politik, m = monat(p), { anteil, bezirke, beteiligung } = aussicht;
  const gewonnen = anteil >= WAHL.noetig, stark = bezirke.indexOf(Math.max(...bezirke)), schwach = bezirke.indexOf(Math.min(...bezirke)), prozent = ganzeProzent(anteil);
  const { grundwert, gruende, unterwegs } = lage, schlimm = schlimmste(s, gruende);
  const thema = gruende.find(x => x.text === schlimm[0]?.text)?.thema, aufgabe = s.kabinett && thema && aufgabeGegen(thema, gewonnen);
  q.letzteWahl = { monat: m, anteil, bezirke, gewonnen, rechnung: { grundwert, gruende: gruende.map((x): Grund => [x.text, x.zahl]), unterwegs, tag: beteiligung?.punkte ?? 0 }, lehre: schlimm.length ? `Am teuersten war ${zitat(schlimm[0].text)}. ${schlimm[0].hilft}${aufgabe ? ` ${WAHLABEND.lehre.replace('{titel}', aufgabenwerte(aufgabe).titel)}` : ''}` : null };
  q.wahl = m + WAHL.alle;
  // Sitze: Der Aufbaubund folgt der Zustimmung, der Rest verteilt sich nach Größe und Unmut der Wähler.
  const S = WAHL.sitze, eigen = Math.round(klemme(S.grund + (anteil - S.beiAnteil) * S.jePunkt, S.von, S.bis)), andere = PARTEILISTE.filter(x => x !== 'volksbund');
  const gewicht = andere.map(x => PARTEIEN[x].sitze * klemme(1.6 - q.stimmung[PARTEIEN[x].gruppe as Gruppe] / 85, 0.5, 1.6)), summe = gewicht.reduce((n, x) => n + x, 0);
  let rest = 100 - eigen;
  q.sitze.volksbund = eigen;
  andere.forEach((x, i) => { const n = i === andere.length - 1 ? rest : Math.round((100 - eigen) * gewicht[i] / summe); q.sitze[x] = n; rest -= n; });
  if (!gewonnen) {
    drucke(p, s, 'wahlVerloren', schwach, { p: prozent });
    verliere(p, s, 'abgewaehlt', `Nur ${komma(anteil)} % haben für dich gestimmt. Nötig waren ${WAHL.noetig} %.`, schlimm);
    return;
  }
  // Gemerkt wird, was der Wahlkampf versprach und offen ließ. Gleich danach ist es vergessen.
  const merkt = wahlerinnerung(p, s, gruende);
  schreibeUrteil(p, s, 'sieg');
  const mehr = s.bezirke.length > 1 ? ` Am stärksten warst du ${imBezirk(s.bezirke[stark].name)}, am schwächsten ${imBezirk(s.bezirke[schwach].name)}.` : '';
  melde(p, s.nr, `Wahl gewonnen mit ${komma(anteil)} %. Der Aufbaubund hat jetzt ${eigen} Sitze.${mehr}`, 'gut');
  druckeSieg(p, s, stark, prozent);
  stoss(s, 'Wahlsieg', WAHL.sieg);
  nachDemSieg(s, m);
  // Mit dem neuen Auftrag fragt das Land bald nach dem Programm.
  if (!s.ziel) s.zielAb = m + 1;
  antreten(p, s, merkt);
}

export function verliere(p: Partie, s: Staat, art: Ende['art'], text: string, schlimm = schlimmste(s, landesgruende(p, s).gruende)): void {
  const namen = schlimm.map(x => zitat(x.text)), warum = namen.length ? ` Am meisten geschadet ${namen.length > 1 ? 'haben' : 'hat'} dir ${namen.length > 1 ? `${namen.slice(0, -1).join(', ')} und ${namen.at(-1)}` : namen[0]}.` : '';
  melde(p, s.nr, art === 'abgewaehlt' ? `Wahl verloren. ${text}` : text, 'warnung');
  if (s.nr === 0) { schreibeUrteil(p, s, art === 'abgewaehlt' ? 'abwahl' : 'sturz'); p.ende = { art, monat: monat(p), text: text + warum, gruende: schlimm.map((x): Grund => [x.text, x.zahl]) }; return; }
  // Ohne Ende der Amtszeit beginnt eine neue Regierung mit frischem Vertrauen.
  for (const b of s.bezirke) { b.stimmung = je(GRUPPENLISTE, g => Math.max(b.stimmung[g], STIMMUNG.start)); b.nachhall = []; b.streik = null; }
  s.politik.gefahr = 0;
  fasseZusammen(s);
}

/**
 * Nach dem Ende im freien Spiel: Eine neue Regierung fängt mit frischem Vertrauen an, und Wahlen gibt es nicht mehr.
 * Umsonst ist das nicht. Alte Versprechen sind hinfällig, ein Teil der Kasse ist weg, und wer dich abgewählt hat, hat sein Gesetz schon eingeführt.
 */
export function neuanfang(p: Partie): Ergebnis {
  const s = p.staaten[0], q = s.politik, m = monat(p), kostet = Math.floor(Math.max(0, s.geld) * NEUANFANG.kasse);
  if (!p.ende) return nein('Deine Amtszeit läuft noch.');
  const erbe = p.ende.art === 'abgewaehlt' ? uebernimm(p, s, p.ende.monat) : '';
  p.ende = null;
  p.frei = true;
  delete s.gegner;
  raeumeStuehle(s);
  raeumeAmt(p, s);
  for (const b of s.bezirke) { b.stimmung = je(GRUPPENLISTE, g => Math.max(b.stimmung[g], NEUANFANG.vertrauen)); b.nachhall = []; b.streik = null; b.streikAb = m + STREIK.pause; }
  q.gefahr = 0;
  q.versprechen = null;
  delete q.wahlwort;
  q.zusagen = [];
  if (kostet) gibAus(s, 'entscheidungen', kostet);
  fasseZusammen(s);
  melde(p, s.nr, `Neue Regierung, zweite Chance. Das Vertrauen ist wieder da, deine alten Versprechen gelten nicht mehr.${kostet ? ` ${kostet} Geld gehen für die Schulden der alten Regierung drauf.` : ''} Gewählt wird nicht mehr.${erbe}`, 'info');
  drucke(p, s, 'neuanfang');
  return { ok: true };
}

/** Monate, bis eine Regierung ohne jeden Rückhalt stürzt. null, solange niemand daran denkt */
export const umsturzIn = (p: Partie, s: Staat): number | null => !p.frei && s.politik.gefahr ? Math.max(1, WAHL.umsturzMonate - s.politik.gefahr) : null;

/** Zählt die Monate am Rand des Umsturzes. Gibt zurück, ob die Regierung gestürzt ist. */
export function pruefeUmsturz(p: Partie, s: Staat): boolean {
  const q = s.politik;
  // Im freien Spiel stürzt niemand mehr. Schlechte Stimmung kostet dann Streiks und Steuern.
  if (p.frei && s.nr === 0 || q.zustimmung >= WAHL.umsturzUnter) { q.gefahr = 0; return false; }
  q.gefahr++;
  const [wut] = [...GRUPPENLISTE].sort((a, b) => q.stimmung[a] - q.stimmung[b]), wer = GRUPPEN[wut].name;
  if (q.gefahr >= WAHL.umsturzMonate) { verliere(p, s, 'gestuerzt', `Die Leute haben den Regierungssitz gestürmt, allen voran die ${wer}. Deine Regierung ist Geschichte.`); return true; }
  melde(p, s.nr, `Umsturz droht ${in_(WAHL.umsturzMonate - q.gefahr)}, wenn die Zustimmung so niedrig bleibt. Am wütendsten sind die ${wer}.`, 'warnung');
  return false;
}

/** Wahltag oder Neues aus dem Wahlkampf */
export function wahlMonat(p: Partie, s: Staat, urnen: Urnen | null): void {
  if (urnen) { waehle(p, s, urnen); return; }
  const u = umfrage(p, s.nr);
  if (!u) return;
  const prozent = ganzeProzent(u.anteil), gut = u.anteil >= WAHL.noetig;
  if (u.in === WAHL.wahlkampf) {
    melde(p, s.nr, `In sechs Monaten wird gewählt. Umfragen sehen dich bei ${prozent} %.${s.bezirke.length > 1 ? ` Am schwersten hast du es ${imBezirk(s.bezirke[u.schwach].name)}.` : ''}`, gut ? 'info' : 'warnung');
    drucke(p, s, 'wahlkampf', u.schwach, { p: prozent });
  } else if (u.in === 3 || u.in === 1) drucke(p, s, gut ? 'umfrageGut' : 'umfrageSchlecht', u.schwach, { p: prozent });
}
