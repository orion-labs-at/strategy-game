import { ABWEG, aktenamt, AMTLISTE, AUFGABEN, BERICHT, GEGENTEIL, GESETZHALTUNG, KUCHENHALTUNG, MINISTER, ministerwerte, RUECKLAGE as R, RUHE, SITZUNG, STREIKHALTUNG, TREUE, TREUEGRUENDE, WERTNAMEN, WOCHEN, type Amt, type Aufgabe, type Mitreden, type Treuegrund, type Wert } from '../werte/kabinett';
import { EREIGNISREGEL, ereigniswerte, type Ereignisart } from '../werte/ereignisse';
import { gesetzwerte, type Gesetz } from '../werte/politik';
import { fuelle, zitat } from '../werte/themen';
import { klemme } from './felder';
import { gibAus, saldo } from './haushalt';
import { monat } from './kennzahlen';
import { melde } from './meldungen';
import { drucke } from './presse';
import { stoss } from './stimmung';
import type { Aktion, Bucheintrag, Kabinett, Minister, Partie, Staat, Vorfall } from './typen';

/* Wer im Kabinett sitzt, was im Buch steht, wie treu jemand ist und wer geht. Was die Minister tun, steht in kabinett.ts und akten.ts. */

const leer = (mitreden: Mitreden): Kabinett => ({ mitreden, stuehle: {}, akten: [], letzte: -99, akte: null, staedte: { stil: null, behalten: [] }, buch: [], bericht: 0, fort: [], hand: [] });
/** Das Kabinett zum Lesen. Fehlt es, sind alle Stühle leer, und alles läuft wie ohne. */
export const kabinettVon = (s: Staat): Kabinett => s.kabinett ?? leer('viel');
/** Das Kabinett zum Schreiben. Es entsteht mit dem ersten Befehl dazu. */
export const kabinettAnlegen = (s: Staat): Kabinett => s.kabinett ??= leer('normal');

export const ministerVon = (s: Staat, amt: Amt): Minister | null => (AMTLISTE.includes(amt) && s.kabinett?.stuehle[amt]) || null;
/** Besetzte Stühle in fester Reihenfolge */
export const besetzte = (s: Staat): { amt: Amt; x: Minister }[] => AMTLISTE.flatMap(amt => { const x = ministerVon(s, amt); return x ? [{ amt, x }] : []; });
export const nameVon = (x: Minister): string => MINISTER[x.wer].kurz;
const hat = (x: Minister, geheimnis: string): boolean => ministerwerte(x.wer).geheimnis.art === geheimnis;

/** Schreibt ins Buch, was im Büro nachzulesen ist. */
export function trageEin(p: Partie, s: Staat, amt: Amt, e: Omit<Bucheintrag, 'monat' | 'amt' | 'wer' | 'feld'> & { feld?: number }): void {
  const k = s.kabinett, x = ministerVon(s, amt);
  if (!k || !x) return;
  k.buch.unshift({ monat: monat(p), amt, wer: x.wer, feld: -1, ...e });
  if (k.buch.length > BERICHT.buch) k.buch.pop();
}

/* ---------- Treue ---------- */

/** So viel Treue kostet oder bringt ein Grund bei dieser Person. Ehrgeizige tragen mehr nach. Gerundet wird von der Null weg. */
export function treuewert(x: Minister, art: Treuegrund, mal = 1): number {
  const { wert } = TREUEGRUENDE[art], roh = wert * mal * (wert < 0 ? 1 + Math.max(0, ministerwerte(x.wer).ehrgeiz - 3) * TREUE.nachtragend : 1);
  return Math.sign(roh) * Math.ceil(Math.abs(roh) - 1e-9);
}
/** Einziger Weg, auf dem sich die Treue ändert. Jede Änderung steht mit Monat und Grund beim Porträt. */
export function aendereTreue(p: Partie, x: Minister, art: Treuegrund, werte: Parameters<typeof fuelle>[1] = {}, mal = 1): void {
  const neu = klemme(x.treue + treuewert(x, art, mal), 0, 100), wert = neu - x.treue;
  if (!wert) return;
  x.treue = neu;
  x.gruende.unshift({ monat: monat(p), art, text: fuelle(TREUEGRUENDE[art].text, werte), wert });
  if (x.gruende.length > TREUE.gruende) x.gruende.pop();
}

/** Wie jemand zu einer Haltung steht: passt, passt nicht oder egal */
export const passtZu = (x: Minister, wert: Wert | null | undefined): -1 | 0 | 1 => { const { werte } = ministerwerte(x.wer); return !wert ? 0 : werte.includes(wert) ? 1 : werte.includes(GEGENTEIL[wert]) ? -1 : 0; };
/** Du hast entschieden, und alle am Tisch haben eine Meinung dazu. `was` ist deine Antwort oder das Gesetz. Dagegen zählt höchstens einmal im Monat. */
export function merkeHaltung(p: Partie, s: Staat, wert: Wert | null | undefined, was: string): void {
  const m = monat(p);
  if (wert) for (const { x } of besetzte(s)) {
    const wie = passtZu(x, wert);
    if (wie > 0) aendereTreue(p, x, 'nachWerten', { was, wert: WERTNAMEN[wert] });
    else if (wie < 0 && !x.gruende.some(g => g.art === 'gegenWerte' && g.monat === m)) aendereTreue(p, x, 'gegenWerte', { was, wert: WERTNAMEN[GEGENTEIL[wert]] });
  }
}

/** Woran man wiedererkennt, was jemand gebaut, gesetzt oder beantragt hat */
export function handzeichen(p: Partie, a: Aktion): string | null {
  switch (a.art) {
    case 'bauen': return `haus:${p.bebaut[a.feld]}`;
    case 'abreissen': return `haus:${a.gebaeude}`;
    case 'steuer': return `steuer:${a.was}`;
    case 'handelsregel': return `handel:${a.ware}`;
    case 'antrag': return `gesetz:${a.gesetz}`;
    case 'besuch': return 'besuch';
    default: return null;
  }
}
/** Wer das zuletzt angefasst hat, solange es noch nachwirkt */
export const handVon = (s: Staat, was: string | null): Kabinett['hand'][number] | undefined => s.kabinett?.hand.find(h => h.was === was);
export function merkeHand(p: Partie, s: Staat, was: string, wer: 'dir' | Amt, weg?: { von: number; nach: number }): void {
  const k = s.kabinett!;
  k.hand = [...k.hand.filter(h => h.was !== was), { was, wer, monat: monat(p), ...weg }];
}
const RICHTUNG = { kaufen: 1, verkaufen: -1 };
/** Der Stand vor und nach einem Befehl als Zahl, bei Steuern, Handelsregeln und Gesetzen. Sonst undefined */
export function wegVon(s: Staat, a: Aktion): { von: number; nach: number } | undefined {
  switch (a.art) {
    case 'steuer': return { von: s.steuern[a.was], nach: a.satz };
    case 'handelsregel': { const alt = s.regeln[a.ware]; return { von: alt ? RICHTUNG[alt.art] : 0, nach: a.regel ? RICHTUNG[a.regel.art] : 0 }; }
    case 'antrag': return { von: s.politik.gesetze[a.gesetz], nach: a.stufe };
    default: return undefined;
  }
}
/** Dreht `nach` zurück, was da entschieden war? Wer in dieselbe Richtung weitergeht, wirft nichts um. */
const wirftUm = (h: Kabinett['hand'][number], nach: number | undefined): boolean => nach === undefined || h.von === undefined || h.nach === undefined || (nach - h.nach) * (h.von - h.nach) > 0;

/** Wer zu welcher Antwort geraten hat. `tagt`: in der Sitzung, dort zählt auch, wem du folgst */
export interface Fuersprache { tagt: boolean; liste: Pick<Vertretung, 'amt' | 'wahl' | 'auch'>[] }
/** So ändert eine Antwort die Treue am Tisch. Wer dazu geraten hat, nimmt sie dir nie übel. Wen du in der Sitzung überstimmst, der freut sich nicht, auch wenn sie zu seinen Werten passt. Reine Abfrage, gebucht wird in `merkeBefehl`. */
export function antworttreue(p: Partie, s: Staat, art: Ereignisart, { tagt, liste }: Fuersprache, wahl: number): { amt: Amt; x: Minister; gruende: Treuegrund[]; wert: number }[] {
  const haltung = aktenamt(art)?.haltung[wahl];
  return besetzte(s).map(({ amt, x }) => {
    const wie = passtZu(x, haltung), fuer = liste.find(v => v.amt === amt || v.auch.includes(amt)), dafuer = fuer?.wahl === wahl, gruende: Treuegrund[] = [];
    if (wie > 0 && (dafuer || !tagt || !fuer)) gruende.push('nachWerten');
    if (wie < 0 && !dafuer && !x.gruende.some(g => g.art === 'gegenWerte' && g.monat === monat(p))) gruende.push('gegenWerte');
    if (tagt && fuer) { if (dafuer) gruende.push('gefolgt'); else if (x.niederlagen + 1 >= SITZUNG.niederlagen) gruende.push('niederlage'); }
    return { amt, x, gruende, wert: gruende.reduce((n, g) => n + treuewert(x, g), 0) };
  });
}
/** Was sich das Kabinett zu einem Befehl von dir merkt. `akte` ist die Akte, die davor offen lag, `antrag` das Gesetz im Parlament. */
export function merkeBefehl(p: Partie, s: Staat, a: Aktion, akte: Vorfall | null, fuer: Fuersprache, antrag: Gesetz | undefined, weg = wegVon(s, a)): void {
  const m = monat(p);
  if (a.art === 'entscheide' && akte) {
    const was = zitat(ereigniswerte(akte.art).wahlen[a.wahl].name), haltung = aktenamt(akte.art)?.haltung[a.wahl];
    for (const { amt, x, gruende } of antworttreue(p, s, akte.art, fuer, a.wahl)) {
      for (const g of gruende) aendereTreue(p, x, g, { was, wert: haltung ? WERTNAMEN[g === 'gegenWerte' ? GEGENTEIL[haltung] : haltung] : '' });
      if (fuer.tagt && fuer.liste.some(v => v.amt === amt || v.auch.includes(amt))) x.niederlagen = gruende.includes('gefolgt') || gruende.includes('niederlage') ? 0 : x.niederlagen + 1;
    }
    return;
  }
  if (a.art === 'schnapsidee') for (const { amt, x } of besetzte(s)) if (ministerwerte(x.wer).bedingung.art === 'keineSchnapsidee') brich(p, s, amt, x);
  const was = a.art === 'zurueckziehen' ? antrag && `gesetz:${antrag}` : handzeichen(p, a);
  if (!was) return;
  const h = handVon(s, was), x = h && h.wer !== 'dir' ? ministerVon(s, h.wer) : null;
  if (h && x && h.monat >= x.seit && m - h.monat < TREUE.gehoert && wirftUm(h, weg?.nach)) {
    x.umgeworfen = [...x.umgeworfen.filter(n => m - n < 12), m];
    if (ministerwerte(x.wer).bedingung.art === 'freieHand') brich(p, s, h.wer as Amt, x);
    if (x.umgeworfen.length > TREUE.umwerfen) aendereTreue(p, x, 'uebergangen');
  }
  if (a.art === 'abreissen') s.kabinett!.hand = s.kabinett!.hand.filter(y => y.was !== was); else merkeHand(p, s, was, 'dir', weg);
}
/** Ein Gesetz kam durch. Es zählt nur, was du selbst eingebracht hast. */
export function merkeGesetz(p: Partie, s: Staat, gesetz: Gesetz, stufe: number): void {
  if (s.kabinett && handVon(s, `gesetz:${gesetz}`)?.wer === 'dir') merkeHaltung(p, s, GESETZHALTUNG[gesetz][stufe], zitat(gesetzwerte(gesetz).stufen[stufe].beschluss));
}

/* ---------- Bedingungen ---------- */

export function brich(p: Partie, s: Staat, amt: Amt, x: Minister): void {
  if (x.bedingung) return;
  const { bedingungText: was, kurz } = ministerwerte(x.wer);
  x.bedingung = 'gebrochen';
  aendereTreue(p, x, 'bedingung', { was });
  trageEin(p, s, amt, { art: 'treue', text: `Versprochen und gebrochen: ${was}`, gut: false });
  melde(p, s.nr, `${kurz} hatte dein Wort: ${zitat(was)} Das war abgemacht.`, 'warnung');
}
/** Wann du zuletzt selbst in einem Bezirk warst. Gezählt wird, seit der Minister im Amt ist. */
export const letzterBesuch = (s: Staat, x: Minister): number => Math.max(x.seit, handVon(s, 'besuch')?.monat ?? 0);
function pruefeBedingung(p: Partie, s: Staat, amt: Amt, x: Minister): void {
  if (x.bedingung) return;
  const { bedingung: b } = ministerwerte(x.wer), m = monat(p), halte = () => { x.bedingung = 'gehalten'; };
  switch (b.art) {
    case 'freieHand': if (m - x.seit >= b.monate) halte(); break;
    case 'gewinnsteuer': if (s.steuern.gewinn > x.satz!) brich(p, s, amt, x); break;
    // Wo gehungert oder gefroren wird, fragt niemand nach der Reserve.
    case 'kasse': if (s.geld < b.mindestens && !s.hunger && !s.kaelte) brich(p, s, amt, x); break;
    case 'gesetz': if (s.politik.gesetze[b.gesetz] >= b.stufe) halte(); else if (m - x.seit >= b.monate) brich(p, s, amt, x); break;
    case 'pressefrei': if (s.politik.gesetze.presse) brich(p, s, amt, x); break;
    case 'besuch': if (m - letzterBesuch(s, x) > b.alle) brich(p, s, amt, x); break;
    default: break;
  }
}

/** So viel Geld muss danach noch in der Kasse liegen. Für Dringendes zählt nur, was fest abgemacht ist: Oelkers’ Bedingung und die Aufgabe, die Kasse sicher zu halten. Fehlte zuletzt Geld im Monat, liegt es obendrauf, sonst reißt der nächste Monat das Versprechen. */
export function ruecklage(s: Staat, dringend = false): number {
  const f = ministerVon(s, 'finanzen'), w = f && ministerwerte(f.wer), auf = f?.aufgabe?.was, fehlt = Math.max(0, -saldo(s.vormonat)), sicher = (n: number): number => n && Math.ceil(n + R.puffer + fehlt);
  const wort = s.hunger || s.kaelte ? 0 : Math.max(w?.bedingung.art === 'kasse' && !f!.bedingung ? w.bedingung.mindestens : 0, auf === 'polster' ? AUFGABEN.polster.menge : 0);
  if (dringend) return sicher(wort);
  const eigen = !w ? R.sonst : w.werte.includes('sparsamkeit') ? R.sparsamkeit : w.werte.includes('gleichheit') ? R.gleichheit : R.sonst;
  return Math.max(eigen, sicher(wort), besetzte(s).some(b => b.x.richtlinien.includes('ruecklage')) ? sicher(R.richtlinie) : 0, auf === 'kasse' ? f!.aufgabe!.stand + AUFGABEN.kasse.menge : 0);
}

/* ---------- Wer geht ---------- */

export interface Entlassungsfolgen { /** Punkte im ganzen Land */ stimmung: number; /** Dazu, weil jemand Ehrgeiziges woanders weiterredet */ gegenseite: number; aufgabe: Aufgabe | null }
/** Was eine Entlassung heute kostet. Dieselbe Rechnung steht vor dem Klick da. */
export function entlassungsfolgen(p: Partie, s: Staat, amt: Amt): Entlassungsfolgen | null {
  const x = ministerVon(s, amt), { stimmung } = TREUE;
  return x && { stimmung: monat(p) - x.seit < TREUE.kurz ? stimmung.entlassungKurz : stimmung.entlassung, gegenseite: ministerwerte(x.wer).ehrgeiz >= TREUE.ehrgeizAb ? stimmung.gegenseite : 0, aufgabe: x.aufgabe?.was ?? null };
}
/** Der Stuhl wird leer. Was in der Dose lag, gehört wieder allen, und eine angekündigte Akte landet bei dir. */
export function verlasse(p: Partie, s: Staat, amt: Amt, warum: 'entlassen' | 'ruecktritt'): void {
  const k = s.kabinett!, x = k.stuehle[amt]!, { ganz, kurz } = ministerwerte(x.wer);
  if (x.dose) gibAus(s, 'entscheidungen', -x.dose);
  trageEin(p, s, amt, { art: 'person', text: warum === 'entlassen' ? `${kurz} ist entlassen.` : `${kurz} wirft hin.`, gut: false });
  delete k.stuehle[amt];
  if (k.akte?.an === amt) k.akte.an = 'dir';
  k.fort.push({ wer: x.wer, amt, monat: monat(p), warum });
  drucke(p, s, warum === 'entlassen' ? 'ministerEntlassen' : 'ministerRuecktritt', -1, { ganz, kurz });
}
/** Nach einer Niederlage kommt eine neue Regierung. Alle Stühle sind leer, und jeder darf sich wieder bewerben. */
export function raeumeStuehle(s: Staat): void {
  for (const { x } of besetzte(s)) if (x.dose) gibAus(s, 'entscheidungen', -x.dose);
  if (s.kabinett) Object.assign(s.kabinett, { stuehle: {}, akte: null, fort: [], hand: [] });
}

/* ---------- Monatswechsel ---------- */

/** Bedingungen, Umfrage, Geldnot, Geheimnisse, Vertrauliches und zuletzt, wer hinwirft */
export function treueMonat(p: Partie, s: Staat): void {
  const k = s.kabinett, m = monat(p);
  if (!k) return;
  // Deine eigenen Steuersätze merkt sich das Kabinett ab dem ersten Wahlsieg, bis du sie änderst.
  k.hand = k.hand.filter(h => h.was === 'besuch' || m - h.monat < RUHE.satz || !!s.amtszeit && h.wer === 'dir' && h.was.startsWith('steuer:'));
  for (const { amt, x } of besetzte(s)) {
    const { kurz, geheimnis } = ministerwerte(x.wer), je = WOCHEN.filter(w => w === amt).length * TREUE.geldMonate;
    pruefeBedingung(p, s, amt, x);
    if (s.politik.zustimmung < TREUE.umfrageUnter && !hat(x, 'standhaft')) aendereTreue(p, x, 'umfrage');
    if (x.klamm >= je) { x.klamm = -3 * je; aendereTreue(p, x, 'geldFehlt'); }
    if (hat(x, 'stammtisch') && s.gegner?.partei === 'hofbund' && s.gegner.seit === m) aendereTreue(p, x, 'jagdfreund');
    if (x.dose !== undefined) spare(s, x);
    if (!x.bekannt && m - x.seit >= TREUE.geheimnis + TREUE.geheimnisAbstand * AMTLISTE.indexOf(amt)) {
      x.bekannt = true;
      const text = fuelle(geheimnis.text, { n: Math.round(x.dose ?? 0) });
      trageEin(p, s, amt, { art: 'treue', text });
      melde(p, s.nr, `${geheimnis.titel}. ${text}`, 'info');
      if (geheimnis.art === 'schwager') stoss(s, 'Neue Vorhänge vom Schwager', { arbeiter: TREUE.stimmung.schwager });
    }
    if (x.treue < TREUE.ruecktritt && m - x.seit >= TREUE.fruehestens) {
      stoss(s, 'Rücktritt im Kabinett', TREUE.stimmung.ruecktritt);
      melde(p, s.nr, `${kurz} wirft hin. Der Stuhl ist leer, bis du jemanden holst.`, 'warnung');
      verlasse(p, s, amt, 'ruecktritt');
    } else if (x.treue < (hat(x, 'plaudertasche') ? TREUE.widerspruch : TREUE.interna) && m - (x.interna ?? -99) >= TREUE.internaAlle) {
      x.interna = m;
      stoss(s, 'Interna aus dem Kabinett', TREUE.stimmung.interna);
      trageEin(p, s, amt, { art: 'treue', text: `Vertrauliches steht in der Zeitung. Es kam von ${kurz}.`, gut: false });
      drucke(p, s, 'interna', -1, { kurz });
    }
  }
}
/** Der Notgroschen: Er wächst, wenn genug da ist, und liegt wieder in der Kasse, wenn sie leer wird. */
function spare(s: Staat, x: Minister): void {
  const { monat: je, hoechstens, ab, unter } = TREUE.notgroschen;
  if (s.geld < unter && x.dose) { gibAus(s, 'entscheidungen', -x.dose); x.dose = 0; } else if (s.geld > ab && x.dose! < hoechstens) { gibAus(s, 'entscheidungen', je); x.dose! += je; }
}
/** Geht dieses Vorhaben an Aufgabe und Richtlinien vorbei, weil jemand nicht mehr auf dich hört? */
export const gehtFremd = (x: Minister): boolean => x.treue < TREUE.widerspruch && x.getan % ABWEG.widerspruch === ABWEG.widerspruch - 1;

/* ---------- Sitzung ---------- */

/** Worüber in dieser Wahlperiode alle am Tisch streiten: erst über den Lohnstreit, nach dem ersten Sieg über den Aufschwung */
export const sitzungsart = (s: Staat): Ereignisart => s.amtszeit ? 'aufschwung' : SITZUNG.art;
/** Steht die eine Sitzung dieser Wahlperiode noch aus? */
export const sitzungOffen = (s: Staat): boolean => besetzte(s).length >= SITZUNG.stuehle && (s.kabinett!.sitzung ?? -1) < (s.politik.letzteWahl?.monat ?? 0);
/** Monat, in dem der Lohnstreit auf den Tisch kommt, wenn er heute angekündigt wird, oder null. Vor der Wahl fängt niemand mehr damit an. Wann der Kuchen kommt, steht in themen.ts. */
export function sitzungstermin(p: Partie, s: Staat, abstand: number): number | null {
  const m = monat(p), seit = s.politik.letzteWahl?.monat ?? 0;
  if (s.amtszeit || !sitzungOffen(s) || s.ereignis?.art === SITZUNG.art || m < seit + SITZUNG.ab - SITZUNG.vorlauf) return null;
  const ab = Math.max(seit + SITZUNG.ab, s.kabinett!.letzte + abstand, m + SITZUNG.vorlauf);
  return p.frei || ab + EREIGNISREGEL.land.bedenkzeit < s.politik.wahl ? ab : null;
}
/** Ist die Akte, die gerade offen liegt, die Sitzung? */
export const istSitzung = (s: Staat): boolean => !!s.ereignis && s.ereignis.art === sitzungsart(s) && besetzte(s).length >= SITZUNG.stuehle && s.kabinett!.sitzung === s.ereignis.bis - EREIGNISREGEL.land.bedenkzeit;
export interface Vertretung { amt: Amt; wahl: number; satz: string; auch: Amt[] }
/** Wer in der Sitzung welche Antwort vertritt. Reine Abfrage, leer ohne Sitzung */
export function vertretungen(s: Staat): Vertretung[] {
  const liste: Vertretung[] = [], haltung = s.amtszeit ? KUCHENHALTUNG : STREIKHALTUNG;
  if (istSitzung(s)) for (const amt of ['inneres', 'finanzen', 'wirtschaft'] as const) {
    const x = ministerVon(s, amt);
    if (!x) continue;
    const frei = haltung[x.wer].find(([wahl]) => !liste.some(v => v.wahl === wahl));
    // Sind beide Meinungen vergeben, schließt er sich seiner ersten an.
    if (frei) liste.push({ amt, wahl: frei[0], satz: frei[1], auch: [] }); else liste.find(v => v.wahl === haltung[x.wer][0][0])!.auch.push(amt);
  }
  return liste;
}

/** Bekommt ein Minister die Akte, die gleich eintrifft? Dann braucht niemand nach dir zu rufen. */
export const gehoertMinister = (s: Staat, art: Ereignisart): boolean => { const a = s.kabinett?.akte; return !!a && a.art === art && a.an !== 'dir' && !!ministerVon(s, a.an); };
