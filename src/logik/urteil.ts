/* Das Urteil der Geschichte: Titel und Gründe einer Amtszeit. Rein aus dem Stand, ohne Würfel. */
import { STADTSTILE } from '../werte/innenstadt';
import { GESETZE, GESETZLISTE, gesetzwerte, VERSPRECHEN, WAHL, type Gesetz } from '../werte/politik';
import { aufgabenwerte } from '../werte/kabinett';
import type { Kriegsausgang } from '../werte/krieg';
import { SPIELER } from '../werte/staaten';
import { fuelle, imBezirk, satz } from '../werte/themen';
import { EINWAENDE, GRUENDE, URTEILE, URTEILSREGEL as R, URTEILSTEXTE, urteilswerte, type Quelle, type Urteilstitel, type Urteilswerte } from '../werte/urteile';
import { WERKREGEL } from '../werte/amtszeit';
import { MENSCHEN } from '../werte/feldzug';
import { werkstufe, werktitel } from './amtszeit';
import { bestand, istBilanz, notiere } from './chronik';
import { arbeitskraefte, beschaeftigte, datum, monat } from './kennzahlen';
import { ausgangVon, feldzugVon, gabGefallene, zuwachs, type Kriegsende } from './krieg';
import type { Bestand, Chronikeintrag, Partie, Staat, Urteil } from './typen';
import { ganzeProzent, zehntelProzent } from './wahl';

/** Eine Amtszeit in Zahlen: wie sie begann, wie sie endet und was die Chronik dazwischen aufschrieb */
interface Zeitraum { p: Partie; s: Staat; ende: Urteil['ende']; /** Ab der zweiten liegt die Messlatte anders */ spaeter: 0 | 1; /** Ergebnis der Wahl, ohne gezählte Wahl die Zustimmung. Bei Sturz ohne Bedeutung */ anteil: number; von: number; bis: number; a: Bestand; b: Bestand; chronik: Chronikeintrag[] }
/** `id`: Nie steht zweimal dasselbe im Buch. `tag`: Es ist an einem Tag geschehen und nicht erst am letzten zusammengezählt. */
interface Grund { id: string; text: string; monat: number; ton: 'gut' | 'schlecht'; tag: boolean }

const haeuser = (b: Bestand): number => b.wohnungen.reduce((n, x) => n + x, 0);
const anteil = (n: number, von: number): number => von > 0 ? n / von : 0;
const punkte = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
/** In welcher Amtszeit ein Monat liegt. Am Wahltag endet sie. */
export const amtszeitIm = (m: number): number => 1 + Math.max(0, Math.ceil((m - WAHL.erste) / WAHL.alle));

/* ---------- Was geschah ---------- */

const mit = ({ chronik }: Zeitraum, ...anlass: string[]): Chronikeintrag[] => chronik.filter(x => x.anlass && anlass.includes(x.anlass)).reverse();
/** Hunger und Kälte. Leichte zählen erst ab der zweiten Amtszeit, und nur, wenn es oft genug vorkam. */
function notzeiten(z: Zeitraum, art: string[], landweit = false): Chronikeintrag[] {
  const alle = mit(z, 'hunger', 'kaelte'), schwer = alle.filter(x => x.was === 'schwer'), oft = z.spaeter && alle.length + schwer.length / 2 >= R.meldungen;
  // Hunger im ganzen Land steht später immer im Buch, auch wenn er nur einmal kam.
  return alle.filter(x => art.includes(x.anlass!) && (oft || schwer.includes(x) || landweit && !!z.spaeter && x.anlass === 'hunger' && x.bezirk < 0));
}
/** Welche Stufe ein Beschluss einführte, -1 bei jedem anderen Eintrag */
const beschluss = (g: Gesetz, x: Chronikeintrag): number => x.anlass ? -1 : gesetzwerte(g).stufen.findIndex(w => x.text === `Beschlossen: ${w.beschluss}`);
/** Gesetze, die am Ende weiter gehen als am Anfang, und um wie viele Stufen. Das Jüngste zuerst. */
function gesetzesschritte({ p, s, spaeter, chronik }: Zeitraum): { g: Gesetz; mehr: number; monat: number }[] {
  const davor = p.chronik.slice(0, p.chronik.length - chronik.length);
  return GESETZLISTE.flatMap(g => {
    const { gesetze, wechsel } = s.politik, eigene = chronik.filter(x => beschluss(g, x) >= 0), alt = davor.findLast(x => beschluss(g, x) >= 0);
    // Steht der Anfang nicht mehr in der Chronik, zählt lieber nichts als zu viel.
    const vorher = eigene.length === 1 && wechsel[g] ? wechsel[g].von : alt ? beschluss(g, alt) : spaeter ? gesetzwerte(g).stufen.length : GESETZE[g].start, mehr = gesetze[g] - vorher;
    return eigene.length && beschluss(g, eigene.at(-1)!) === gesetze[g] && mehr > 0 ? [{ g, mehr, monat: eigene.at(-1)!.monat }] : [];
  }).sort((x, y) => y.monat - x.monat);
}
type Ausgang = keyof typeof GRUENDE.krieg;
const AUSGAENGE: Partial<Record<Kriegsausgang, Ausgang>> = { sieg: 'gewonnen', teilerfolg: 'teilerfolg', waffenstillstand: 'offen', niederlage: 'verloren' };
/** Kriege dieser Amtszeit. Das Kriegsende steht erst einen Monat später in der Zeitung, deshalb zählt der Krieg selbst mit. */
function kriege(z: Zeitraum): { wie: Ausgang; monat: number; ende?: Kriegsende }[] {
  const e = z.p.krieg?.ende, liste: ReturnType<typeof kriege> = [];
  if (feldzugVon(z.p)) liste.push({ wie: 'laeuft', monat: z.bis });
  if (e?.friede && e.monat >= z.von) liste.push({ wie: AUSGAENGE[ausgangVon(e)]!, monat: e.monat, ende: e });
  for (const x of mit(z, 'friedeGut', 'friedeOffen', 'friedeSchlecht')) if (x.monat !== (e?.monat ?? NaN) + 1) liste.push({ wie: x.anlass === 'friedeGut' ? x.was === 'teil' ? 'teilerfolg' : 'gewonnen' : x.anlass === 'friedeOffen' ? 'offen' : 'verloren', monat: x.monat });
  return liste;
}
/** In welchem Monat dieser Amtszeit er nachgab, ohne dass geschossen wurde. Wer sich mit Zoll Ruhe kauft, steht dafür in keinem Buch. */
const uebergabe = (z: Zeitraum): number | undefined => { const e = z.p.krieg?.ende; return e?.ohne === 'uebergabe' && e.monat >= z.von ? e.monat : undefined; };
const wieKrieg = (wie: Ausgang) => (z: Zeitraum): number => +kriege(z).some(k => k.wie === wie);

/* ---------- Der Titel ---------- */

/** Messgröße je Titel. Geteilt durch seine Messlatte ergibt sie den Wert. */
const MASS: Record<Urteilstitel, (z: Zeitraum) => number> = {
  verjagt: z => +(z.ende === 'sturz'),
  verloren: wieKrieg('verloren'), imKrieg: wieKrieg('laeuft'), ohneSieger: wieKrieg('offen'), teilerfolg: wieKrieg('teilerfolg'), krieg: wieKrieg('gewonnen'),
  teller: z => notzeiten(z, ['hunger']).length && notzeiten(z, ['kaelte']).length ? 1 : 0,
  not: z => anteil(notzeiten(z, ['hunger', 'kaelte']).length, R.not),
  wortbruch: z => mit(z, 'gebrochen').length,
  rotstift: z => +(z.s.politik.gesetze.presse > 0),
  angefangen: z => +(z.ende === 'abwahl' && !!z.s.werke?.some(w => w.fertig === undefined && werkstufe(w) > 0)),
  baumeister: z => haeuser(z.b) - haeuser(z.a),
  reformer: z => gesetzesschritte(z).filter(x => x.g !== 'presse').reduce((n, x) => n + x.mehr, 0),
  steine: z => z.a.truemmer < R.truemmer ? 0 : anteil(z.a.truemmer - z.b.truemmer, z.a.truemmer),
  dach: ({ p, b, spaeter }) => { const [erste, dann] = URTEILE.dach.ab, grenze = spaeter ? dann : erste, ohne = anteil(b.suchende, b.einwohner + b.suchende); return p.umfang === 'land' && ohne <= grenze ? (1 + (grenze - ohne) * R.dach[spaeter]) * grenze : 0; },
  schaufenster: z => { const gut = besser(z.b), { gueter } = z.s.politik, [ab] = URTEILE.schaufenster.ab; return gut >= ab && gueter >= R.gueter[z.spaeter] ? (gut + gueter) / R.schaufenster[z.spaeter] * ab : 0; },
  geldschrank: z => z.s.geld,
  tisch: z => Math.min(...Object.values(z.s.politik.stimmung)),
  waechst: z => anteil(z.b.einwohner, z.a.einwohner) - 1,
  arbeit: z => anteil(beschaeftigte(z.p, z.s.nr), arbeitskraefte(z.p, z.s.nr)),
  wort: z => mit(z, 'gebrochen').length ? 0 : mit(z, 'gehalten').length,
  schluessel: z => uebergabe(z) === undefined ? 0 : R.uebergabe,
  // Eine genaue 1: Jeder andere passende Titel geht vor.
  knapp: z => +(z.ende === 'abwahl' && z.anteil >= WAHL.noetig - R.knapp),
  verwaltet: () => 0,
};
const besser = (b: Bestand): number => anteil(haeuser(b) - b.wohnungen[0], haeuser(b));
/** Wert ab 1 heißt: Der Titel passt. */
export function titelwerte(z: Zeitraum): Record<Urteilstitel, number> {
  return Object.fromEntries(Object.entries(MASS).map(([t, m]) => { const { ab } = urteilswerte(t as Urteilstitel); return [t, m(z) / (ab?.[z.spaeter] ?? 1) + (t === 'baumeister' && z.s.werke?.some(w => (w.fertig ?? -1) >= z.von) ? R.werk : 0)]; })) as Record<Urteilstitel, number>;
}
function waehleTitel(z: Zeitraum): Urteilstitel {
  const werte = titelwerte(z), passend = (Object.keys(URTEILE) as Urteilstitel[]).filter(t => werte[t] >= 1);
  return passend.find(t => urteilswerte(t).schwer) ?? passend.sort((x, y) => werte[y] - werte[x])[0] ?? 'verwaltet';
}

/* ---------- Die Gründe ---------- */

const wort = (n: number, eins: string): string => n === 1 ? eins : n ? punkte(n) : 'keins';
/** Was jede Quelle über diese Amtszeit weiß, das Beste zuerst */
const QUELLEN: Record<Quelle, (z: Zeitraum, w: Urteilswerte) => Omit<Grund, 'id'>[]> = {
  sturm: z => z.ende === 'sturz' ? [am(z.bis, GRUENDE.sturm, 'schlecht')] : [],
  // Oben auf der Seite steht das Wahlergebnis. Zeigt die Stimmung im Land in die andere Richtung, schweigt sie.
  rueckhalt: z => z.ende !== 'sturz' && z.b.zustimmung < WAHL.noetig !== (z.ende === 'abwahl') ? [] : [ende(z, fuelle(GRUENDE.rueckhalt, { n: ganzeProzent(z.b.zustimmung) }), z.b.zustimmung < WAHL.noetig ? 'schlecht' : 'gut')],
  wahl: z => z.ende === 'abwahl' ? [am(z.bis, fuelle(GRUENDE.wahl, { p: zehntelProzent(z.anteil).toFixed(1).replace('.', ',') }), 'schlecht')] : [],
  krieg: z => kriege(z).map(k => am(k.monat, GRUENDE.krieg[k.wie], k.wie === 'gewonnen' || k.wie === 'teilerfolg' ? 'gut' : 'schlecht')),
  opfer: z => kriege(z).flatMap(({ ende: e, monat }) => {
    const zahlen = e ? [...e.gefallen, e.zivil].map(n => Math.round(n / MENSCHEN.runden) * MENSCHEN.runden) : [];
    return zahlen.some(Boolean) ? [{ ...am(monat, zahlen.flatMap((n, i) => n ? [fuelle(GRUENDE.opfer[i], { n: punkte(n) })] : []).join(' '), 'schlecht'), tag: false }] : [];
  }),
  streit: z => { const m = uebergabe(z); return m === undefined ? [] : [am(m, GRUENDE.streit)]; },
  // Hunger und Kälte stehen beide da, bevor sich eins wiederholt.
  not: z => { const [h, k] = (['hunger', 'kaelte'] as const).map(x => notzeiten(z, [x], true)); return [h[0], k[0], ...h.slice(1), ...k.slice(1)].filter(Boolean).map(x => am(x.monat, GRUENDE[x.anlass as 'hunger' | 'kaelte'], 'schlecht')); },
  gebrochen: z => mit(z, 'gebrochen').map(x => am(x.monat, wortsatz(x, GRUENDE.gebrochen), 'schlecht')),
  gehalten: z => mit(z, 'gehalten').map(x => am(x.monat, wortsatz(x, GRUENDE.gehalten))),
  // Was am Wahltag am meisten kostete. Erst ab der zweiten Amtszeit, und nur, wenn es ins Gewicht fiel.
  posten: z => {
    const w = z.s.politik.letzteWahl, teuer = z.spaeter && w?.monat === z.bis ? [...w.rechnung.gruende].sort((x, y) => x[1] - y[1])[0] : undefined;
    return teuer && teuer[1] <= R.posten ? [ende(z, fuelle(GRUENDE.posten, { was: teuer[0] }), 'schlecht')] : [];
  },
  streik: z => mit(z, 'streik', 'streikBauern').map(x => am(x.monat, satz(x.text), 'schlecht')),
  abgewendet: z => mit(z, 'streikAbgewendet').map(x => am(x.monat, fuelle(GRUENDE.abgewendet, { im: imBezirk(z.s.bezirke[x.bezirk]?.name ?? 'Land') }))),
  presse: z => gesetzesschritte(z).filter(x => x.g === 'presse').map(x => gesetz(z, x, 'schlecht')),
  gesetz: z => gesetzesschritte(z).filter(x => x.g !== 'presse').map(x => gesetz(z, x)),
  werk: z => (z.s.werke ?? []).filter(w => (w.fertig ?? -1) >= z.von).map(w => am(w.fertig!, fuelle(GRUENDE.werk, { titel: werktitel(w) }))).reverse(),
  stufen: z => (z.s.werke ?? []).filter(w => w.fertig === undefined && (w.stufen.at(-1) ?? -1) >= z.von).map(w => am(w.stufen.at(-1)!, fuelle(GRUENDE.stufen, { titel: werktitel(w), n: werkstufe(w), von: WERKREGEL.stufen }), z.ende === 'sieg' ? 'gut' : 'schlecht')),
  raeumung: z => mit(z, 'geraeumt').map(x => am(x.monat, satz(x.text))),
  aufbau: z => z.chronik.filter(x => !x.anlass && Object.values(STADTSTILE).some(w => x.text.endsWith(w.chronik.replace('{stadt}', '')))).reverse().map(x => am(x.monat, x.text)),
  aufgabe: (z, { aufgaben = [] }) => z.chronik.filter(x => aufgaben.some(a => x.text.includes(`${GESCHAFFT}${aufgabenwerte(a).titel.split(' {')[0]}`))).reverse().map(x => am(x.monat, x.text)),
  aerger: z => mit(z, 'zusageGebrochen', 'ministerRuecktritt', 'duellSchlecht').map(x => am(x.monat, satz(x.text), 'schlecht')),
  antwort: z => z.chronik.filter(x => x.art === 'entscheidung' && !x.wer && x.text.includes(DEINE)).reverse().map(x => am(x.monat, x.text.replace(DEINE, `${GRUENDE.antwort} `))),
  steuer: z => mit(z, 'lohnTief', 'gewinnTief', 'verbrauchTief', 'lohnHoch', 'gewinnHoch', 'verbrauchHoch').map(x => am(x.monat, satz(x.text))),
  haeuser: z => { const n = haeuser(z.b) - haeuser(z.a); return n > 0 ? [ende(z, fuelle(GRUENDE.haeuser, { n, zahl: wort(n, 'ein'), seit: datum(z.a.monat) }))] : []; },
  bessere: z => [ende(z, fuelle(GRUENDE.bessere, { n: Math.round(besser(z.b) * 100) }))],
  truemmer: ({ a, b, ...z }) => a.truemmer ? [ende(z, fuelle(GRUENDE.truemmer, { a: a.truemmer, n: b.truemmer || 1, zahl: wort(b.truemmer, 'eins') }), b.truemmer * 2 > a.truemmer ? 'schlecht' : 'gut')] : [],
  dach: ({ b, ...z }) => { const n = Math.round(anteil(b.suchende, b.einwohner + b.suchende) * 100); return [ende(z, fuelle(n ? GRUENDE.dach : GRUENDE.dachFast, { n, zahl: wort(n, 'einer') }), n >= R.ohneWohnung * 100 ? 'schlecht' : 'gut')]; },
  gueter: z => [ende(z, fuelle(GRUENDE.gueter, { n: Math.round(z.s.politik.gueter * 100) }))],
  kasse: z => [ende(z, fuelle(GRUENDE.kasse, { n: punkte(Math.floor(z.s.geld)) }))],
  tisch: z => [ende(z, fuelle(GRUENDE.tisch, { n: Math.floor(MASS.tisch(z)) }))],
  einwohner: ({ a, b, ...z }) => [ende(z, gabGefallene(z.p) ? fuelle(GRUENDE.zuwachs, { n: zuwachs(a.einwohner, b.einwohner) }) : fuelle(GRUENDE.einwohner, { a: punkte(a.einwohner), b: punkte(b.einwohner) }))],
  arbeit: z => [ende(z, fuelle(GRUENDE.arbeit, { n: Math.floor(MASS.arbeit(z) * 100) }))],
};
/** So steht eine eigene Entscheidung in der Chronik. Das Geschichtsbuch duzt niemanden. */
const DEINE = 'Deine Antwort: ', GESCHAFFT = ' hat es geschafft: ';
const am = (m: number, text: string, ton: Grund['ton'] = 'gut'): Omit<Grund, 'id'> => ({ text, monat: m, ton, tag: true });
const ende = ({ bis }: Pick<Zeitraum, 'bis'>, text: string, ton: Grund['ton'] = 'gut'): Omit<Grund, 'id'> => ({ text, monat: bis, ton, tag: false });
const gesetz = ({ s }: Zeitraum, { g, monat: m }: { g: Gesetz; monat: number }, ton?: Grund['ton']): Omit<Grund, 'id'> => am(m, fuelle(GRUENDE.gesetz, { was: gesetzwerte(g).stufen[s.politik.gesetze[g]].beschluss }), ton);
const wortsatz = (x: Chronikeintrag, text: string): string => fuelle(text, { titel: VERSPRECHEN[x.was as keyof typeof VERSPRECHEN].titel });

/** Zwei Gründe für den Titel, bei einem ernsten drei, und höchstens ein Einwand. Ein Krieg fehlt nie, ein fertiges Werk nur unter einem schweren Titel, und mindestens einer geschah an einem Tag, den die Chronik kennt. */
function begruende(z: Zeitraum, t: Urteilstitel): Urteil['gruende'] {
  const w = urteilswerte(t), aus = (q: Quelle): Grund[] => QUELLEN[q](z, w).map(x => ({ ...x, id: `${x.monat} ${x.text}` })), gruende: Grund[] = [];
  const nimm = (liste: Grund[], bis: number): void => { for (const x of liste) if (gruende.length < bis && !gruende.some(y => y.id === x.id)) gruende.push(x); };
  nimm(w.aus.includes('krieg') ? [] : aus('krieg'), 1);
  // Ein Werk steht für immer. Wurde es in dieser Zeit fertig, steht es auch hier.
  if (!w.schwer) nimm(aus('werk'), gruende.length + 1);
  // Erst jede Quelle einmal, dann was sie sonst noch weiß.
  const je = w.aus.map(aus), dafuer = w.ernst ? R.ernst : gruende.length + R.dafuer;
  nimm(je.flatMap(l => l.slice(0, 1)), dafuer);
  nimm(je.flatMap(l => l.slice(1)), dafuer);
  // Weiß keine Quelle einen Tag, steht der jüngste wichtige Eintrag dieser Zeit da.
  const passt = (x: Chronikeintrag): boolean => x.wichtig && !x.anlass?.startsWith('wahl') && (w.schwer ? x.ton !== 'keiner' : x.ton === 'gut' || x.ton === 'beides'), wichtig = gruende.some(x => x.tag) ? undefined : z.chronik.findLast(passt);
  if (wichtig) gruende.splice(R.dafuer - 1, 1, { ...am(wichtig.monat, satz(wichtig.text.replace(DEINE, `${GRUENDE.antwort} `)), wichtig.ton === 'schlecht' ? 'schlecht' : 'gut'), id: 'wichtig' });
  const gegen = w.schwer ? 'gut' : 'schlecht', einwand = EINWAENDE[w.schwer ? 'schwer' : 'gut'].flatMap(aus).find(x => x.ton === gegen && !gruende.some(y => y.text === x.text));
  if (einwand && gruende.filter(x => x.ton === gegen).length < R.dagegen) gruende.push(einwand);
  return gruende.sort((x, y) => x.monat - y.monat).map(({ text, monat: m, ton }) => ({ text, monat: m, ton }));
}

/** Schreibt am letzten Tag einer Amtszeit ihre Seite ins Geschichtsbuch, dazu die Bilanz in die Chronik. */
export function schreibeUrteil(p: Partie, s: Staat, art: Urteil['ende']): void {
  if (s.nr !== SPIELER) return;
  const vorige = s.urteile?.at(-1), a = vorige?.bestand ?? p.anfang, b = bestand(p, s), bis = monat(p), von = vorige ? Math.min(vorige.bis + 1, bis) : a.monat;
  const seit = p.chronik.findLastIndex(istBilanz), z: Zeitraum = { p, s, ende: art, spaeter: amtszeitIm(von) > 1 ? 1 : 0, anteil: s.politik.letzteWahl?.anteil ?? b.zustimmung, von, bis, a, b, chronik: p.chronik.slice(seit + 1).filter(x => x.monat >= von) };
  const titel = waehleTitel(z), gruende = begruende(z, titel);
  (s.urteile ??= []).push({ nr: amtszeitIm(bis), von, bis, titel, gruende, ende: art, anteil: art === 'sturz' ? null : z.anteil, bestand: b });
  if (s.urteile.length > R.hoechstens) s.urteile.shift();
  notiere(p, s, fuelle(gabGefallene(p) ? URTEILSTEXTE.bilanzKrieg : URTEILSTEXTE.bilanz, { a: a.einwohner, b: b.einwohner, n: zuwachs(a.einwohner, b.einwohner), c: haeuser(a), d: haeuser(b), e: a.truemmer, f: b.truemmer }), 'wende', -1, 'keiner');
}
