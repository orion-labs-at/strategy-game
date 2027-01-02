/**
 * Lageteil der Schnittstelle: Ampel, Warum-Fragen, Zeitleiste, offene Fäden, Vergleich, Chronik, Bürger und Leserbriefe.
 * Hier wird nur gelesen. Keine dieser Abfragen verändert die Partie oder verbraucht Zufall.
 */
import {
  besetzung, bestand, bezirkslage, bilanz, briefProblem, briefschreiber, datum, duellSteht, faelltAus, gebaeudeVon, gegenlauf, haltungen, inMillionen, innenstadtBauten, lage, laufendeAusgaben, laufendesWerk, monat, noetig, preisziel, projektwerte, saldo, schritteProMonat, sekundenProMonat, STAEDTE,
  ganzeProzent, kommtAn, kraftwerke, kriegsspanne, landesgruende, offenesWort, schnapstermin, stadtBei, steuereinnahme, strom, stromzustand, umfeld, umsturzIn, vorfalltext, wahlaussicht, wahlstand, zehntelProzent, vorratslage, vorschau, werkstufe, werktitel, winterluecke, winterNah, zielFortschritt,
  type Aktion, type Partie, type Staat, type Zustand,
} from './logik';
import { WERKREGEL, WORT, WUNSCH, WUNSCHLISTE, WUNSCHREGEL } from './werte/amtszeit';
import { ereigniswerte, WELTLAGEN } from './werte/ereignisse';
import { KRIEGSWORTE } from './werte/feldzugtexte';
import { gebaeudeWerte, type GebaeudeTyp } from './werte/gebaeude';
import { GEGNER } from './werte/gegner';
import { gegnerfigur, GEGNERRAHMEN, gegnerworte } from './werte/gegnertexte';
import { GRUNDPREIS } from './werte/handel';
import { STADTSTILE } from './werte/innenstadt';
import { AMPEL, AMPELNAMEN, HILFT, LAGE, type Kernwert, type Wertfrage } from './werte/lage';
import { briefwerte } from './werte/leserbriefe';
import { gesetzwerte, GRUPPEN, GRUPPENLISTE, LADENGRUND, PARTEIEN, VERSPRECHEN, WAHL } from './werte/politik';
import { VORAUSTEXTE } from './werte/rat';
import { STROM } from './werte/regionen';
import { ideeZu, schnapswerte } from './werte/schnapsideen';
import { SPIELER } from './werte/staaten';
import { AUSGABEN, STEUERLISTE, steuerwerte } from './werte/steuern';
import { anzahlText, ausBezirk, bezirksworte, fuelle, gross, imBezirk, inMonaten, satz, THEMEN, zitat } from './werte/themen';
import { WAREN, WARENLISTE, type Ware } from './werte/waren';
import { TRAEGER, WINTER, WOHNEN } from './werte/wirtschaft';
import { zielwerte } from './werte/ziele';
import { amtstermine } from './amtszeitsicht';
import { streittermine } from './streitsicht';
import { fasseGegenseite, nachspiel, type Nachspiel } from './gegnersicht';
import { vereinspost, type Vereinspost } from './vereinssicht';

export type { Kernwert, Wertfrage, Zustand };

const eins = (n: number): string => (Math.round(Math.abs(n) * 10) / 10).toString().replace('.', ',');
const mitVorzeichen = (n: number): string => `${eins(n) === '0' ? '±' : n < 0 ? '−' : '+'}${eins(n)}`;
const monate = (n: number): string => n <= 0 ? 'in diesem Monat' : n === 1 ? 'im nächsten Monat' : `in ${n} Monaten`;
const spieler = (p: Partie): Staat => p.staaten[SPIELER];

/* ---------- Warum? ---------- */

export interface Warumzeile {
  text: string;
  zahl: number;
  /** Fertig zum Anzeigen, mit Vorzeichen und Einheit */
  anzeige: string;
  gut: boolean;
  /** Ein Satz, was dagegen hilft. null, wenn nichts zu tun ist */
  hilft: string | null;
  /** Nur bei der Stimmung: gewöhnlicher Grund oder eine der Zeilen am Ende, die zur Summe gehören und keine Ursache nennen */
  art?: 'grund' | 'rest' | 'unterwegs' | 'vertrauen' | 'tag';
  /** Zum Aufklappen: woraus sich „Alles Übrige“ und am Wahlabend die Zeile der Gegenseite zusammensetzen */
  posten?: Warumzeile[];
}
export interface Warum { wert: Wertfrage; titel: string; /** Der Stand in einem Satz */ stand: string; /** Stärkste Wirkung zuerst. Bei der Stimmung ergeben alle Zeilen zusammen genau die Zustimmung. */ zeilen: Warumzeile[] }

const TITEL: Record<Wertfrage, string> = { ...AMPELNAMEN, preise: 'Preise' };

/** Sortiert nach Wirkung und lässt weg, was gerundet null ist */
const ordne = (zeilen: Warumzeile[], hoechstens = LAGE.zeilen): Warumzeile[] => zeilen.filter(z => Math.abs(z.zahl) >= 0.05).sort((a, b) => Math.abs(b.zahl) - Math.abs(a.zahl)).slice(0, hoechstens);

export function warum(p: Partie, wert: Wertfrage): Warum {
  const f: Record<Wertfrage, (p: Partie, s: Staat) => Omit<Warum, 'wert' | 'titel'>> = { stimmung: warumStimmung, geld: warumGeld, versorgung: warumVersorgung, arbeit: warumArbeit, strom: warumStrom, preise: warumPreise };
  return { wert, titel: TITEL[wert], ...f[wert](p, spieler(p)) };
}

const zehntel = (n: number): number => Math.round(n * 10) / 10;
/** Ist der Wunsch nach vollen Läden erfüllt, sagen er und die Ware im Laden dasselbe. Dann steht es als eine Zeile da. */
function eineZeileLaeden<T extends { text: string; zahl: number }>(gruende: T[]): T[] {
  const wunsch = gruende.find(x => x.text === WUNSCH.laeden.grund && x.zahl > 0), ware = wunsch && gruende.find(x => LADENGRUND.includes(x.text) && x.zahl > 0);
  return ware ? gruende.filter(x => x !== wunsch).map(x => x === ware ? { ...x, text: WUNSCH.laeden.titel, zahl: x.zahl + wunsch!.zahl } : x).sort((a, b) => Math.abs(b.zahl) - Math.abs(a.zahl)) : gruende;
}
/**
 * Aus Gründen werden Zeilen, die sich auch gerundet genau zu `summe` addieren: das Stärkste zuerst, dann der Rest, was noch unterwegs ist und das Grundvertrauen.
 * Warum-Karte und Wahlabend zeigen dieselbe Rechnung.
 */
function stimmungszeilen(summe: number, { gruende: alle, ...r0 }: { grundwert: number; gruende: { text: string; zahl: number; hilft?: string; immer?: boolean; posten?: { text: string; zahl: number }[] }[]; unterwegs: number; tag?: number }): Warumzeile[] {
  const zeile = (text: string, zahl: number, art: Warumzeile['art'], hilft: string | null = null): Warumzeile => ({ text, zahl: zehntel(zahl), anzeige: mitVorzeichen(zahl), gut: zahl > 0, hilft, art }), r = { ...r0, gruende: eineZeileLaeden(alle) };
  const wichtig = r.gruende.filter(x => x.immer || Math.abs(x.zahl) >= LAGE.stimmungAb), fest = wichtig.filter(x => x.posten), platz = LAGE.zeilen - 3 - (r.tag === undefined ? 0 : 1) - fest.length, frei = wichtig.filter(x => !x.posten).slice(0, platz);
  // Die Zeilen der Gegenseite stehen immer da, notfalls statt der letzten, die noch Platz hätte.
  const oben = wichtig.filter(x => fest.includes(x) || frei.includes(x)).map(x => ({ ...zeile(x.text, x.zahl, 'grund', x.zahl > 0 ? null : x.hilft), ...(x.posten && { posten: x.posten.map(y => zeile(y.text, y.zahl, 'grund')) }) }));
  const ende = [
    r.unterwegs > 0 ? zeile('Wirkt noch von früher nach', r.unterwegs, 'unterwegs') : zeile('Spricht sich erst noch herum', r.unterwegs, 'unterwegs', HILFT.geduld),
    ...(r.tag === undefined ? [] : [zeile(r.tag > 0 ? 'Deine Anhänger gingen eher wählen' : 'Viele deiner Anhänger blieben zu Hause', r.tag, 'tag')]), zeile('Grundvertrauen', r.grundwert, 'vertrauen'),
  ];
  const rest = zehntelProzent(summe) - [...oben, ...ende].reduce((n, x) => n + x.zahl, 0);
  // Auch der Rest lässt sich nachlesen: die stärksten Gründe einzeln, der Bruchteil danach in einer Zeile.
  const klein = r.gruende.filter(x => !oben.some(y => y.text === x.text) && Math.abs(x.zahl) >= 0.05).sort((a, b) => Math.abs(b.zahl) - Math.abs(a.zahl)).slice(0, LAGE.uebrige).map(x => zeile(x.text, x.zahl, 'grund')), bleibt = rest - klein.reduce((n, x) => n + x.zahl, 0);
  const uebrig: Warumzeile = { ...zeile('Alles Übrige zusammen', rest, 'rest'), ...(klein.length > 1 && { posten: [...klein, ...Math.abs(bleibt) >= 0.05 ? [zeile('Kleinigkeiten', bleibt, 'rest')] : []] }) };
  return [...oben, ...[uebrig, ...ende].filter(x => x.zahl)];
}

/** Dieselben Ursachen, aus denen die Stimmung entsteht, gewichtet nach Gruppen und Bezirken */
function warumStimmung(p: Partie, s: Staat): Omit<Warum, 'wert' | 'titel'> {
  const { zustimmung } = s.politik;
  return { stand: `${ganzeProzent(zustimmung)} von 100 stehen hinter dir.${p.frei ? '' : ` Für die Wahl brauchst du ${WAHL.noetig}.`}`, zeilen: stimmungszeilen(zustimmung, landesgruende(p, s)) };
}

function warumGeld(p: Partie, s: Staat): Omit<Warum, 'wert' | 'titel'> {
  // Im ersten Monat gibt es noch kein Buch. Dann zählt die Schätzung.
  const b = s.vormonat, neu = monat(p) === 0, aus = laufendeAusgaben(p, s);
  const zeile = (text: string, zahl: number, hilft: string): Warumzeile => ({ text, zahl, anzeige: `${mitVorzeichen(zahl)} Geld`, gut: zahl > 0, hilft: zahl > 0 ? null : hilft });
  const zeilen = ordne([
    ...STEUERLISTE.map(x => zeile(steuerwerte(x).name, neu ? steuereinnahme(p, s, x) : b.steuern[x], HILFT.steuern)),
    zeile('Verkauf im Land', b.verkauf, HILFT.steuern), zeile('Regionen', b.regionen, HILFT.steuern), zeile('Handel', b.handel, HILFT.handel),
    ...(['verwaltung', 'gebaeude', 'gesetze', 'raten'] as const).map(x => zeile(AUSGABEN[x].name, -(neu ? aus[x] : b.ausgaben[x]), HILFT[x])),
  ]);
  const rest = zeilen.reduce((n, z) => n + z.zahl, 0);
  return { stand: `${Math.floor(s.geld)} Geld in der Kasse, ${rest < 0 ? `${eins(rest)} weniger` : `${eins(rest)} mehr`} in einem gewöhnlichen Monat.`, zeilen };
}

function warumVersorgung(p: Partie, s: Staat): Omit<Warum, 'wert' | 'titel'> {
  const v = vorschau(p, SPIELER), zeilen: Warumzeile[] = [];
  const zeile = (text: string, zahl: number, einheit: string, gut: boolean, hilft: string) => zeilen.push({ text, zahl, anzeige: `${mitVorzeichen(zahl)} ${einheit}`, gut, hilft: gut ? null : hilft });
  for (const w of ['nahrung', 'kohle'] as const) {
    const { name } = WAREN[w], reicht = v.imMonat[w] >= 0;
    zeile(`${name} aus eigenen Betrieben`, v.zu[w], `${name} im Monat`, true, '');
    zeile(`${name} aus der Einfuhr`, v.einfuhr[w], `${name} im Monat`, true, '');
    zeile(w === 'nahrung' ? 'Was gegessen wird' : 'Was Öfen und Werke verheizen', -v.ab[w], `${name} im Monat`, reicht, HILFT[w]);
    zeile(`${name}, die du verkaufst`, -v.ausfuhr[w], `${name} im Monat`, reicht, HILFT.verkauf);
  }
  if (v.winter > 1 && winterNah(p)) zeile('Fehlt bis zum Ende des Winters', -v.winter, 'Kohle', false, HILFT.kohle);
  // Betriebe der Brotkette, die auf Rohstoffe warten
  const u = umfeld(p, SPIELER), still = new Map<string, { n: number; ware: Ware }>();
  for (const g of gebaeudeVon(p, SPIELER)) {
    if (g.bau || !['muehle', 'baeckerei', 'schlachthof', 'viehhof'].includes(g.typ)) continue;
    const { fehlt } = lage(p, g, u);
    if (fehlt) { const k = `${gebaeudeWerte(g.typ).name} ohne ${WAREN[fehlt].name}`, x = still.get(k); if (x) x.n++; else still.set(k, { n: 1, ware: fehlt }); }
  }
  const geordnet = ordne(zeilen, LAGE.zeilen - 2);
  for (const [text, { n, ware }] of [...still].sort((x, y) => y[1].n - x[1].n).slice(0, 2)) geordnet.push({ text, zahl: -n, anzeige: n === 1 ? '1 Betrieb steht' : `${n} Betriebe stehen`, gut: false, hilft: fuelle(HILFT.wartet, { ware: WAREN[ware].name }) });
  return { stand: versorgungstext(p, s).text, zeilen: geordnet };
}

function warumArbeit(p: Partie, s: Staat): Omit<Warum, 'wert' | 'titel'> {
  const lagen = bezirkslage(p, SPIELER), haben = lagen.reduce((n, l) => n + Math.min(l.kraefte, l.stellen), 0), zeilen: Warumzeile[] = [];
  lagen.forEach((l, i) => {
    const wo = imBezirk(s.bezirke[i].name), ohne = l.kraefte - l.stellen;
    if (ohne > 0) zeilen.push({ text: `Ohne Arbeit ${wo}`, zahl: -ohne, anzeige: ohne === 1 ? '1 Mensch' : `${ohne} Menschen`, gut: false, hilft: THEMEN.arbeitslos.hilft });
    if (ohne < 0) zeilen.push({ text: `Unbesetzte Stellen ${wo}`, zahl: ohne, anzeige: -ohne === 1 ? '1 Stelle' : `${-ohne} Stellen`, gut: false, hilft: THEMEN.leute.hilft });
  });
  const oben: Warumzeile = { text: 'Menschen mit Arbeit', zahl: haben, anzeige: `${haben} Menschen`, gut: true, hilft: null };
  return { stand: arbeitstext(p, s).text, zeilen: [oben, ...ordne(zeilen, LAGE.zeilen - 1)] };
}

function warumStrom(p: Partie): Omit<Warum, 'wert' | 'titel'> {
  const lage = strom(p, SPIELER), je = new Map<string, { n: number; zahl: number; hilft: string }>();
  const plus = (name: string, zahl: number, hilft: string = HILFT.strom, n = 1) => { const x = je.get(name); if (x) { x.n += n; x.zahl += zahl; } else je.set(name, { n, zahl, hilft }); };
  plus('Werk am Regierungssitz', STROM.sitz);
  for (const g of gebaeudeVon(p, SPIELER)) {
    if (g.bau) continue;
    const { name } = gebaeudeWerte(g.typ), erzeugt = STROM.erzeugung[g.typ], braucht = STROM.verbrauch[g.typ] ?? (g.typ === 'wohnhaus' ? WOHNEN.stufen[(g.stufe ?? 1) - 1].strom : 0);
    // Auf der Karte zählt, was die Leitung verspricht. Was davon fehlt, steht darunter als eigene Zeile.
    if (erzeugt) plus(name, erzeugt);
    if (braucht) plus(g.typ === 'wohnhaus' ? WOHNEN.stufen[(g.stufe ?? 1) - 1].name : name, -braucht);
  }
  for (const k of kraftwerke(p, SPIELER)) if (k.kalt) plus('Kraftwerke ohne Kohle', -k.voll, HILFT.brennstoff); else if (k.voll - k.liefert > 0.05) plus('Kraftwerke mit zu wenig Arbeitern', k.liefert - k.voll, HILFT.personal);
  const ausfall = new Set(['Kraftwerke ohne Kohle', 'Kraftwerke mit zu wenig Arbeitern']);
  const summe = [...je.values()].reduce((n, x) => n + x.zahl, 0), rest = lage.erzeugt - lage.bedarf - summe;
  const knapp = lage.bedarf > lage.erzeugt, zeilen: Warumzeile[] = [...je].map(([name, { n, zahl, hilft }]) => ({ text: n > 1 && !ausfall.has(name) ? `${name}, ${n} Mal` : name, zahl, anzeige: `${mitVorzeichen(zahl)} Strom`, gut: zahl > 0 || !knapp && !ausfall.has(name), hilft: zahl < 0 && (knapp || ausfall.has(name)) ? hilft : null }));
  // In `europa` hängt auch das Netz der Regionen daran.
  if (Math.abs(rest) > 0.05) zeilen.push({ text: rest > 0 ? 'Kraftwerke der Regionen' : 'Verbrauch der Regionen', zahl: rest, anzeige: `${mitVorzeichen(rest)} Strom`, gut: rest > 0, hilft: rest > 0 ? null : HILFT.brennstoff });
  return { stand: stromtext(p).text, zeilen: ordne(zeilen) };
}

function warumPreise(p: Partie, s: Staat): Omit<Warum, 'wert' | 'titel'> {
  const b = bilanz(p, SPIELER), zeilen = WARENLISTE.flatMap((w): Warumzeile[] => {
    const um = p.markt[w].preis / GRUNDPREIS[w] - 1, { grund } = preisziel(p, w), verkaeufer = b.zu[w] > b.ab[w] || s.regeln[w]?.art === 'verkaufen', gut = um > 0 === verkaeufer;
    if (Math.abs(um) < LAGE.preisAb) return [];
    return [{ text: `${WAREN[w].name}: ${grund ?? (um > 0 ? 'Gerade teurer als üblich.' : 'Gerade billiger als üblich.')}`, zahl: um * 100, anzeige: `${um < 0 ? '−' : '+'}${Math.round(Math.abs(um) * 100)} %`, gut, hilft: gut ? null : um > 0 ? HILFT.teuer : HILFT.billig }];
  });
  const teuer = zeilen.filter(z => z.zahl > 0).length, billig = zeilen.length - teuer, viele = anzahlText(teuer || billig, 'Ware ist', 'Waren sind');
  return { stand: !zeilen.length ? 'Alle Preise sind wie üblich.' : teuer ? `${viele} teurer als üblich${billig ? `, ${billig} billiger` : ''}.` : `${viele} billiger als üblich.`, zeilen: ordne(zeilen) };
}

/* ---------- Ampel ---------- */

export interface Ampelwert { wert: Kernwert; name: string; zustand: Zustand; /** Kurzer Text, damit nie nur die Farbe spricht */ text: string; /** Nur bei der Versorgung: worum es geht, wenn es eng wird */ ware?: 'nahrung' | 'kohle' | null }
type Befund = Pick<Ampelwert, 'zustand' | 'text' | 'ware'>;

function geldtext(p: Partie, s: Staat): Befund {
  const A = AMPEL.geld, m = monat(p), im = m ? saldo(s.vormonat) : STEUERLISTE.reduce((n, x) => n + steuereinnahme(p, s, x), 0) - Object.values(laufendeAusgaben(p, s)).reduce((n, x) => n + x, 0), reicht = im < 0 ? s.geld / -im : Infinity;
  if (s.geld < A.leer && im < 5) return { zustand: 'schlecht', text: 'Die Kasse ist leer.' };
  if (reicht < A.achtung) return { zustand: reicht < A.schlecht ? 'schlecht' : 'achtung', text: `Die Kasse reicht bei diesem Verlust noch ${reicht < 1.5 ? 'einen Monat' : `${Math.round(reicht)} Monate`}.` };
  return { zustand: 'gut', text: im >= 0 ? `Jeden Monat bleiben ${Math.round(im)} übrig.` : `Etwas Verlust, aber die Kasse reicht noch ${Math.round(reicht)} Monate.` };
}
function stimmungstext(p: Partie, s: Staat): Befund {
  const { zustimmung } = s.politik, stand = wahlstand(p, s), sturz = umsturzIn(p, s), wann = stand && (stand.in ? inMonaten(stand.in) : 'in diesem Monat');
  const zustand = zustimmung < AMPEL.stimmung.schlecht ? 'schlecht' : zustimmung < AMPEL.stimmung.achtung ? 'achtung' : 'gut';
  const dahinter = sturz !== null ? ` ${gross(inMonaten(sturz))} droht der Umsturz.` : !stand ? '' : stand.fehlt ? ` Zur Wahl ${wann} ${stand.fehlt === 1 ? 'fehlt ein Punkt' : `fehlen ${stand.fehlt} Punkte`}${stand.warum ? `, denn ${stand.warum}` : ''}.` : ` Die Wahl ist ${wann}.${stand.warum ? ` Es reicht knapp, denn ${stand.warum}.` : ''}`;
  return { zustand, text: `${ganzeProzent(zustimmung)} von 100 sind für dich.${dahinter}` };
}
const versorgungstext = (p: Partie, s: Staat): Befund => { const { zustand, text, ware } = vorratslage(p, s); return { zustand, text, ware }; };
function arbeitstext(p: Partie, s: Staat): Befund {
  const A = AMPEL.arbeit, lagen = bezirkslage(p, SPIELER), kraefte = lagen.reduce((n, l) => n + l.kraefte, 0), ohne = lagen.reduce((n, l) => n + Math.max(0, l.kraefte - l.stellen), 0), anteil = ohne / Math.max(1, kraefte), voll = besetzung(p, SPIELER, lagen);
  const frei = lagen.reduce((n, l) => n + Math.max(0, l.stellen - l.kraefte), 0), leer = lagen.reduce((a, l, i) => l.stellen - l.kraefte > lagen[a].stellen - lagen[a].kraefte ? i : a, 0);
  if (anteil > A.achtung) return { zustand: anteil > A.schlecht ? 'schlecht' : 'achtung', text: `${anzahlText(ohne, 'Mensch hat', 'Menschen haben')} keine Arbeit.` };
  if (voll < A.leute) return { zustand: 'achtung', text: `${anzahlText(frei, 'Stelle ist', 'Stellen sind')} frei, ${frei === 1 ? 'und zwar' : 'die meisten'} ${imBezirk(s.bezirke[leer].name)}.` };
  return { zustand: 'gut', text: ohne ? 'Fast alle haben Arbeit.' : 'Alle haben Arbeit.' };
}
function stromtext(p: Partie): Befund {
  const lage = strom(p, SPIELER), zustand = stromzustand(lage), text = `${eins(lage.erzeugt)} erzeugt, ${eins(lage.bedarf)} gebraucht.`;
  return { zustand, text: `${lage.deckung < 1 ? 'Es fehlt Strom' : zustand === 'achtung' ? 'Reicht gerade so' : 'Strom ist genug da'}: ${text}` };
}

/** Die fünf Kernwerte, immer in derselben Reihenfolge */
export function ampel(p: Partie): Ampelwert[] {
  const s = spieler(p), f: Record<Kernwert, Befund> = { geld: geldtext(p, s), stimmung: stimmungstext(p, s), versorgung: versorgungstext(p, s), arbeit: arbeitstext(p, s), strom: stromtext(p) };
  return (Object.keys(AMPELNAMEN) as Kernwert[]).map(wert => ({ wert, name: AMPELNAMEN[wert], ...f[wert] }));
}

/* ---------- Zeitleiste ---------- */

export type Terminart = 'wahl' | 'abstimmung' | 'bau' | 'bedenkzeit' | 'ankuendigung' | 'winter' | 'versprechen' | 'ziel' | 'steuer' | 'raten' | 'streik' | 'wunsch' | 'werk' | 'armee' | 'streit';
export interface Termin {
  art: Terminart;
  /** Monate ab heute, 0 = noch in diesem Monat */
  in: number; monat: number; datum: string;
  titel: string; text: string;
  /** Feld auf der Karte, -1 = keines */
  feld: number;
  bezirk: number;
  /** Der Zeitpunkt ist geschätzt */
  etwa: boolean;
}

/** Städte sind Orientierung: „bei Essen“ */
const stadtNahe = (p: Partie, feld: number): string | null => p.umfang === 'land' ? stadtBei(p, feld) : null;

/** Fertigstellung in Spielmonaten ab jetzt. Bezahlt ist schon alles, es zählen Bauzeit und Anlieferung. */
function bauende(p: Partie, g: { typ: GebaeudeTyp; pfad: number[]; bau: { offen: { menge: number }[]; warten: number; zeit: number } | null }): number {
  const { offen, warten, zeit } = g.bau!, fuhren = offen.reduce((n, x) => n + Math.ceil(x.menge / TRAEGER.lastBau), 0), weg = Math.max(0, g.pfad.length - 1) / TRAEGER.tempo;
  return Math.max(gebaeudeWerte(g.typ).bauzeit - zeit, fuhren ? Math.max(0, warten) + (fuhren - 1) * TRAEGER.abstandBau + weg : 0) / sekundenProMonat(p);
}

/** Alles, was in den nächsten zwölf Monaten ansteht, das Nächste zuerst */
export function zeitleiste(p: Partie): Termin[] {
  const s = spieler(p), q = s.politik, m = monat(p), liste: Termin[] = [];
  const neu = (art: Terminart, wann: number, titel: string, text: string, mehr: Partial<Termin> = {}) => { if (wann >= m && wann <= m + LAGE.zeitleiste) liste.push({ art, in: wann - m, monat: wann, datum: datum(wann), titel, text, feld: -1, bezirk: -1, etwa: false, ...mehr }); };
  const sturz = umsturzIn(p, s), offen = offenesWort(p, s);
  if (!p.frei) neu('wahl', q.wahl, 'Wahl', `Du brauchst ${WAHL.noetig} von 100. Heute wären es ${ganzeProzent(wahlaussicht(s).anteil)}.`);
  if (sturz !== null) neu('streik', m + sturz, 'Umsturz droht', `Nur ${ganzeProzent(q.zustimmung)} von 100 sind für dich. Ab ${WAHL.umsturzUnter} ist die Gefahr vorbei.`);
  if (q.antrag) {
    const w = gesetzwerte(q.antrag.gesetz), ja = haltungen(p, s, q.antrag.gesetz, q.antrag.stufe).reduce((n, h) => n + h.ja, 0);
    neu('abstimmung', q.antrag.am, `Abstimmung: ${w.name}`, `${w.stufen[q.antrag.stufe].beschluss}. Zurzeit ${ja === 1 ? 'ist eine Stimme' : `sind ${ja} Stimmen`} dafür, nötig sind ${noetig(q.antrag.gesetz)}.`);
  }
  for (const z of q.zusagen) neu('versprechen', z.bis, `Zusage an ${PARTEIEN[z.partei].wen}`, `Bis dahin musst du es beschließen lassen: ${gesetzwerte(z.gesetz).stufen[z.stufe].beschluss}.`);
  if (q.versprechen) neu('versprechen', q.versprechen.bis, `Versprechen: ${VERSPRECHEN[q.versprechen.was].titel}`, offen ? fuelle(VORAUSTEXTE.sonst, { text: VERSPRECHEN[offen.was].text, n: offen.kostet }) : WORT.steht);
  if (s.ziel) { const z = zielwerte(s.ziel.was); neu('ziel', s.ziel.bis, `Ziel: ${z.titel}`, `${Math.min(z.menge, Math.max(0, Math.floor(zielFortschritt(p, s))))} von ${z.menge} geschafft. ${z.text}.`); }
  if (s.ereignis) neu('bedenkzeit', s.ereignis.bis, `Bedenkzeit: ${ereigniswerte(s.ereignis.art).titel}`, `Danach gilt ${zitat(ereigniswerte(s.ereignis.art).wahlen[0].name)}.`, { bezirk: s.bezirke.length > 1 ? s.ereignis.bezirk : -1 });
  if (s.naht) neu('ankuendigung', s.naht.ab, 'Es liegt etwas in der Luft', vorfalltext(p, s, s.naht, ereigniswerte(s.naht.art).anzeichen), { bezirk: s.bezirke.length > 1 ? s.naht.bezirk : -1 });
  const gegen = gegenlauf(s), rede = gegen?.reise.find(x => x.monat > m && !faelltAus(gegen, x.monat));
  if (gegen && duellSteht(gegen, m)) neu('ankuendigung', gegen.wahl - GEGNER.duell, fuelle(GEGNERRAHMEN.terminDuell, gegnerworte(gegen.partei)), GEGNERRAHMEN.terminDuellText);
  if (rede) neu('ankuendigung', rede.monat, fuelle(GEGNERRAHMEN.terminRede, { kurz: gegnerfigur(gegen!.partei).kurz, im: imBezirk(s.bezirke[rede.bezirk].name) }), rede.leer ? GEGNERRAHMEN.schonDa : GEGNERRAHMEN.terminRedeText, { bezirk: rede.bezirk });
  const idee = s.schnaps?.at(-1), nachspiel = idee && idee.ende === undefined && s.nachspiel.some(x => ideeZu(x.art) === idee.was) ? schnapstermin(p, s) : null;
  if (nachspiel !== null) neu('ankuendigung', nachspiel, `Nachspiel: ${schnapswerte(idee!.was).titel}`, 'Was daraus wird, weiß noch niemand.', { etwa: true });
  if (p.weltlage && p.weltlage.ab > m) { const w = WELTLAGEN[p.weltlage.nr], { name } = WAREN[w.ware]; neu('ankuendigung', p.weltlage.ab, `Weltmarkt: ${name} wird ${w.faktor > 1 ? 'teurer' : 'billiger'}`, `${w.vorbote} ${w.faktor > 1 ? 'Wer viel davon braucht, deckt sich vorher ein.' : 'Wer verkaufen will, tut es besser vorher.'}`); }
  for (const a of p.angebote) if (a.an === SPIELER || a.von === SPIELER) neu('bedenkzeit', a.bis, `Bedenkzeit: Vertrag über ${WAREN[a.ware].name}`, 'Danach verfällt das Angebot.');
  if (s.brief) neu('bedenkzeit', s.brief.bis, 'Leserbrief', 'Danach wandert er in die Ablage.', { bezirk: s.brief.bezirk });
  s.bezirke.forEach((b, bezirk) => { if (b.streik) neu('streik', b.streik.ab > m ? b.streik.ab : b.streik.bis, b.streik.ab > m ? `Streik droht ${imBezirk(b.name)}` : `Streik ${imBezirk(b.name)} endet`, b.streik.ab > m ? 'Hebst du dort vorher die Stimmung, fällt er aus.' : 'Dann wird wieder gearbeitet.', { bezirk }); });

  // Bauten, nach Art und Monat zusammengefasst
  const anteil = p.takt / schritteProMonat(p) - m, bauten = new Map<string, { typ: GebaeudeTyp; wann: number; n: number; feld: number }>();
  for (const g of gebaeudeVon(p, SPIELER)) if (g.bau) {
    const wann = m + Math.floor(anteil + bauende(p, g)), k = `${g.typ}/${wann}`, x = bauten.get(k);
    if (x) x.n++; else bauten.set(k, { typ: g.typ, wann, n: 1, feld: g.feld });
  }
  for (const { typ, wann, n, feld } of bauten.values()) { const { name } = gebaeudeWerte(typ), ort = stadtNahe(p, feld); neu('bau', wann, n > 1 ? `${name}, ${n} Mal` : name, `Voraussichtlich fertig${ort ? n > 1 ? `, eines davon bei ${ort}` : `, bei ${ort}` : ''}.`, { feld, bezirk: p.umfang === 'land' ? p.bezirk[feld] : -1, etwa: true }); }
  for (const x of innenstadtBauten(p)) neu('bau', x.bis, `${x.stadt} ist fertig`, STADTSTILE[x.stil].termin, { feld: x.feld, bezirk: p.bezirk[x.feld] });
  p.regionen.forEach((r, i) => { if (r.staat === SPIELER && r.bau) neu('bau', r.bau.fertig, projektwerte(p, i, r.bau.was).name, 'Dann ist das Projekt fertig.'); });

  const kal = m % 12, bis = (ziel: number) => m + ((ziel - kal + 12) % 12 || 12), [start] = WINTER.monate, ende = (WINTER.monate[WINTER.monate.length - 1] + 1) % 12, luecke = Math.ceil(winterluecke(p, SPIELER));
  if (WINTER.monate.includes(kal)) neu('winter', bis(ende), 'Der Winter ist vorbei', luecke > 0 ? `Bis dahin ${luecke === 1 ? 'fehlt' : 'fehlen'} etwa ${luecke} Kohle.` : 'Die Kohle reicht bis dahin.');
  else neu('winter', bis(start), 'Der Winter beginnt', luecke > 0 ? `Für alle Öfen ${luecke === 1 ? 'fehlt' : 'fehlen'} noch etwa ${luecke} Kohle.` : 'Die Kohle reicht nach heutigem Stand.');
  for (const x of STEUERLISTE) if (s.steuerAb[x] > m) neu('steuer', s.steuerAb[x], steuerwerte(x).name, 'Ab dann lässt sie sich wieder ändern.');
  const rate = (x: { geld: number }): string => x.geld > 0 ? 'Einnahme' : 'Rate';
  for (const { art, wann, titel, text, feld, etwa } of amtstermine(p)) neu(art, wann, titel, text, { feld, bezirk: feld < 0 ? -1 : p.bezirk[feld], etwa });
  for (const { wann, titel, text, feld } of streittermine(p)) neu('streit', wann, titel, text, { feld, bezirk: p.bezirk[feld] });
  for (const x of s.nachwirkung) if (x.geld && !x.werk) { if (x.ab > m) neu('raten', x.ab + 1, `Erste ${rate(x)}: ${x.text}`, `Dann ${mitVorzeichen(x.geld)} Geld im Monat.`); else neu('raten', x.bis, `Letzte ${rate(x)}: ${x.text}`, `Bis dahin ${mitVorzeichen(x.geld)} Geld im Monat.`); }
  return liste.sort((a, b) => a.in - b.in);
}

/* ---------- Offene Fäden ---------- */

/** Drei bis fünf Sätze für den Abschied: Was läuft gerade, worauf lohnt es sich zurückzukommen? Das Spannendste zuerst. */
export function faeden(p: Partie): string[] {
  const s = spieler(p), q = s.politik, m = monat(p), liste: [number, string][] = [], sag = (rang: number, satz: string) => { liste.push([rang, satz]); }, rund = ganzeProzent(q.zustimmung), wahl = q.wahl - m, sturz = umsturzIn(p, s);
  if (sturz !== null) sag(99, `Nur ${rund} von 100 sind noch für dich. ${gross(inMonaten(sturz))} droht der Umsturz.`);
  else if (p.frei) sag(55, `${rund} von 100 sind für dich.`);
  else sag(wahl <= 12 ? 95 : 55, wahl <= 1 ? `Die Wahl steht vor der Tür, und ${rund} von 100 sind für dich.` : `Wahl in ${wahl} Monaten, zurzeit sind ${rund} von 100 für dich.`);
  if (s.ereignis) sag(100, `Auf deinem Tisch wartet eine Entscheidung: ${satz(ereigniswerte(s.ereignis.art).titel)}`);
  if (s.naht) sag(90, vorfalltext(p, s, s.naht, ereigniswerte(s.naht.art).anzeichen));
  if (q.versprechen) sag(85, `Dein Versprechen ${zitat(VERSPRECHEN[q.versprechen.was].titel)} wird ${monate(q.versprechen.bis - m)} fällig.`);
  if (q.antrag) sag(80, `Das Parlament stimmt ${monate(q.antrag.am - m)} über ${gesetzwerte(q.antrag.gesetz).name} ab.`);
  s.bezirke.forEach(b => { if (b.streik) sag(88, b.streik.ab > m ? `${GRUPPEN[b.streik.gruppe].name} drohen ${imBezirk(b.name)} mit Streik.` : `${gross(imBezirk(b.name))} wird gestreikt.`); });
  if (s.ziel) { const z = zielwerte(s.ziel.was), stand = Math.min(z.menge, Math.max(0, Math.floor(zielFortschritt(p, s)))), rest = s.ziel.bis - m; sag(70, `Dein Ziel ${zitat(z.titel)}: ${stand} von ${z.menge} geschafft, ${rest <= 1 ? 'die Frist läuft ab' : `noch ${rest} Monate`}.`); }
  const idee = s.schnaps?.at(-1);
  if (idee && idee.ende === undefined && idee.da === undefined) sag(68, `Es läuft noch eine Schnapsidee, ${zitat(schnapswerte(idee.was).titel)}, und das Nachspiel kommt bestimmt.`);
  const [naechster] = gebaeudeVon(p, SPIELER).filter(g => g.bau).map(g => ({ g, rest: bauende(p, g) })).sort((a, b) => a.rest - b.rest);
  if (naechster) { const ort = stadtNahe(p, naechster.g.feld), { name } = gebaeudeWerte(naechster.g.typ); sag(65, `Auf der Baustelle${ort ? ` bei ${ort}` : ''} ist es bald so weit: ${name}, ${naechster.rest < 1 ? 'fast fertig' : `noch etwa ${anzahlText(Math.ceil(naechster.rest), 'Monat', 'Monate')}`}.`); }
  const w = laufendesWerk(s);
  if (w && !p.frei) sag(62, `Dein großes Werk wächst: ${werktitel(w)}, ${werkstufe(w)} von ${WERKREGEL.stufen} Stufen stehen.`);
  const [stadt] = innenstadtBauten(p);
  if (stadt) sag(45, `${gross(inMonaten(Math.max(1, stadt.bis - m)))} ist ${stadt.stadt} fertig. ${STADTSTILE[stadt.stil].termin}`);
  const [aerger] = [...GRUPPENLISTE].sort((a, b) => q.stimmung[a] - q.stimmung[b]), [klage] = q.gruende[aerger].filter(([, n]) => n < 0);
  if (klage && q.stimmung[aerger] < 52) sag(q.stimmung[aerger] < 46 ? 82 : 60, `${GRUPPEN[aerger].name} sind unzufrieden. Ihr größter Grund: ${klage[0].replace(': ', ', ')}.`);
  const luecke = Math.ceil(winterluecke(p, SPIELER)), suchende = Math.floor(s.bezirke.reduce((n, b) => n + b.suchende, 0)), voll = s.bezirke.reduce((a, b) => b.suchende > a.suchende ? b : a), ruinen = gebaeudeVon(p, SPIELER).filter(g => g.typ === 'ruine').length;
  if (s.hunger > 0.02) sag(98, 'Im Land wird gehungert.');
  if (luecke > 5) sag(m % 12 >= 7 || m % 12 <= 1 ? 78 : 40, `Für den Winter fehlen noch etwa ${luecke} Kohle.`);
  if (suchende > 5) sag(50, `${suchende} Menschen suchen eine Wohnung${s.bezirke.length > 1 ? `, die meisten ${imBezirk(voll.name)}` : ''}.`);
  if (s.brief) sag(58, `Ein Leserbrief ${ausBezirk(s.bezirke[s.brief.bezirk].name)} wartet auf eine Antwort.`);
  if (ruinen) sag(35, ruinen === 1 ? 'Ein letztes Trümmerfeld liegt noch da.' : `${ruinen} Trümmerfelder warten auf Schaufeln.`);
  sag(20, `In der Kasse: ${Math.floor(s.geld)} Geld.`);
  sag(10, `${Math.round(s.einwohner)} Menschen leben in deinem Land.`);
  return liste.sort((a, b) => b[0] - a[0]).slice(0, LAGE.faeden.bis).map(([, satz]) => satz);
}

/* ---------- Wahlabend ---------- */

/** Ein Monat, nach dem sich die Stimmung deutlich bewegt hat, und was damals geschah */
export interface Wendepunkt { monat: number; datum: string; text: string; /** Zustimmung in diesem Monat */ wert: number; /** Zustimmung im Vormonat und zwei Monate danach, bei einem Wunsch, sobald er ganz zählt. Das ist, was sich damals insgesamt bewegt hat, nicht die Wirkung dieses einen Ereignisses. */ von: number; nach: number; um: number }
export interface Wahlabend {
  datum: string; anteil: number; noetig: number; gewonnen: boolean;
  /** Dieselbe Rechnung wie in der Warum-Karte, eingefroren am Wahltag. Alle Zeilen zusammen ergeben genau den Anteil. */
  zeilen: Warumzeile[];
  /** Zustimmung Monat für Monat bis zur Wahl, das Älteste zuerst, höchstens eine Amtszeit */
  kurve: { monat: number; wert: number }[];
  /** Höchstens vier, in der Reihenfolge der Zeit */
  wendepunkte: Wendepunkt[];
  /** Ein Satz für die nächste Partie: was am meisten gekostet hat und was dagegen hilft. null, wenn nichts gekostet hat */
  lehre: string | null;
  /** Wer gegen dich angetreten ist, sonst null */
  gegner: Nachspiel | null;
}
/** `nuechtern` heißt: Der Schalter „Satire“ ist aus. */
export function wahlabend(p: Partie, nuechtern = false): Wahlabend | null {
  const s = spieler(p), { letzteWahl: w, verlauf } = s.politik, erster = monat(p) - verlauf.length + 1;
  if (!w) return null;
  const kurve = verlauf.map((wert, i) => ({ monat: erster + i, wert })).filter(x => x.monat <= w.monat && x.monat > w.monat - WAHL.alle).map(x => x.monat === w.monat ? { ...x, wert: w.anteil } : x), bei = (m: number): number => (kurve.find(x => x.monat === m) ?? kurve[m < w.monat ? 0 : kurve.length - 1]).wert;
  // Je Monat zählt nur das Wichtigste, das zur Richtung passt: Keine schlechte Nachricht erklärt, warum es bergauf ging. Der Wahltag selbst ist keine Wende, sondern das Ergebnis.
  // Ein gehaltenes oder gebrochenes Wort bewegt mehr als jede Steuer im Monat davor. Was ein Minister entschieden hat, steht nur da, wenn sonst nichts war.
  const RANG = { entscheidung: 3, wende: 2, schlagzeile: 0, verein: 0 }, WORTRANG = 4, rang = (x: (typeof p.chronik)[number]): number => x.anlass === 'gebrochen' || x.anlass === 'gehalten' ? WORTRANG : x.wer ? 1 : RANG[x.art], je = new Map<number, (typeof p.chronik)[number]>();
  const um = (m: number, bis = m + 2): number => bei(bis) - bei(m - 1), passt = (x: (typeof p.chronik)[number]): boolean => x.ton === 'beides' || x.ton === (um(x.monat) > 0 ? 'gut' : 'schlecht');
  for (const x of p.chronik) if (kurve.length && x.monat > kurve[0].monat && x.monat < w.monat && passt(x) && rang(x) > (je.has(x.monat) ? rang(je.get(x.monat)!) : -1)) je.set(x.monat, x);
  const wende = ({ monat: m, text, bis = m + 2 }: { monat: number; text: string; bis?: number }): Wendepunkt => ({ monat: m, datum: datum(m), text, wert: bei(m), von: bei(m - 1), nach: bei(bis), um: um(m, bis) });
  const { grundwert, gruende, unterwegs, tag } = w.rechnung;
  // Wollen die Leute auf einmal mehr und bekommen es bis zur Wahl nicht, geht es deshalb Monat für Monat bergab. Dafür kann der Streik mittendrin nichts.
  const wuensche = WUNSCHLISTE.flatMap(was => { const m = s.amtszeit ? s.amtszeit.erste + WUNSCH[was].ab : 0, bis = Math.min(m + WUNSCHREGEL.anlauf, w.monat); return kurve.length && m > kurve[0].monat && m < w.monat && um(m, bis) <= -LAGE.wendeAb && gruende.some(([text, zahl]) => text === WUNSCH[was].grund && zahl < 0) ? [{ monat: m, bis, text: `Neuer Wunsch: ${WUNSCH[was].titel}` }] : []; });
  // Ein fertiges großes Werk gehört immer dazu, solange es danach nicht bergab ging.
  const werke = (s.werke ?? []).flatMap(x => { const m = x.fertig ?? -1; return kurve.length && m > kurve[0].monat && m < w.monat && um(m) >= 0 ? [wende({ monat: m, text: `${werktitel(x)} ist fertig` })] : []; });
  const punkte = [...je.values()].filter(x => !wuensche.some(y => x.monat >= y.monat && x.monat <= y.bis && um(x.monat) < 0 && um(x.monat) >= um(y.monat, y.bis))).map(x => ({ ...wende({ monat: x.monat, text: x.text }), wort: Number(rang(x) === WORTRANG) })).filter(x => Math.abs(x.um) >= LAGE.wendeAb).sort((a, b) => b.wort - a.wort || Math.abs(b.um) - Math.abs(a.um)).map(({ wort: _, ...x }) => x);
  // Ein Krieg gehört immer dazu, vom ersten Schuss bis zum Vertrag. Auch dann, wenn sich in dieser Zeit wenig bewegt hat.
  const k = kriegsspanne(p), erst = kurve.length ? kurve[0].monat + 1 : Infinity, krieg = k && k.bis >= erst && Math.max(k.ab, erst) < w.monat ? [wende({ monat: Math.max(k.ab, erst), bis: Math.min(k.bis, w.monat), text: KRIEGSWORTE.leiste.krieg })] : [];
  const wahl = [...krieg, ...wuensche.map(wende), ...werke];
  for (const x of punkte) if (wahl.length < LAGE.wendepunkte && wahl.every(y => Math.abs(y.monat - x.monat) >= LAGE.wendeAbstand)) wahl.push(x);
  return {
    datum: datum(w.monat), anteil: w.anteil, noetig: WAHL.noetig, gewonnen: w.gewonnen, kurve, wendepunkte: wahl.sort((a, b) => a.monat - b.monat), lehre: w.lehre, gegner: nachspiel(p, w, nuechtern),
    zeilen: stimmungszeilen(w.anteil, { grundwert, gruende: fasseGegenseite(p, w.monat, gruende), unterwegs, tag }),
  };
}

/* ---------- Damals und heute ---------- */

export interface Vergleichszeile { name: string; damals: number; heute: number; /** Hat es sich zum Guten entwickelt? null = unverändert oder weder noch */ besser: boolean | null; /** Nach einem Krieg: in Millionen, weil Gefallene daneben stehen */ mio?: true }
export interface Vergleich { damals: string; heute: string; zeilen: Vergleichszeile[] }

export function vergleich(p: Partie): Vergleich {
  const a = p.anfang, b = bestand(p, spieler(p)), summe = (n: readonly number[]): number => n.reduce((x, y) => x + y, 0);
  const zeile = (name: string, damals: number, heute: number, mehrIstGut: boolean | null): Vergleichszeile => { const x = Math.round(damals), y = Math.round(heute); return { name, damals: x, heute: y, besser: x === y || mehrIstGut === null ? null : y > x === mehrIstGut }; }, mio = inMillionen(p) && { mio: true as const };
  return {
    damals: datum(a.monat), heute: datum(b.monat),
    zeilen: [
      zeile('Trümmerfelder', a.truemmer, b.truemmer, false),
      // Weniger Notwohnungen sind nur dann ein Erfolg, wenn daraus bessere Häuser wurden und keins fehlt.
      ...WOHNEN.stufen.map((w, i) => zeile(w.name, a.wohnungen[i] ?? 0, b.wohnungen[i], i ? true : summe(b.wohnungen) >= summe(a.wohnungen) && b.wohnungen[0] < (a.wohnungen[0] ?? 0) ? false : null)),
      { ...zeile('Einwohner', a.einwohner, b.einwohner, true), ...mio }, { ...zeile('Wohnungssuchende', a.suchende, b.suchende, false), ...mio },
      zeile('Nahrung im Lager', a.nahrung, b.nahrung, true), zeile('Kohle im Lager', a.kohle, b.kohle, true), zeile('Güter im Lager', a.gueter, b.gueter, true),
      zeile('Strom', a.strom, b.strom, true), zeile('Zustimmung', ganzeProzent(a.zustimmung), ganzeProzent(b.zustimmung), true),
    ],
  };
}

/* ---------- Chronik und Leserbriefe ---------- */

export interface Chronikzeile { nr: number; monat: number; datum: string; text: string; art: 'schlagzeile' | 'wende' | 'entscheidung' | 'verein'; /** -1 = das ganze Land */ bezirk: number; ort: string | null; wichtig: boolean; /** Ein Minister hat entschieden, nicht du. */ vomKabinett: boolean }
/** Geschichte der Partie, das Neueste zuerst */
export const chronik = (p: Partie): Chronikzeile[] => p.chronik.map(({ wer, ...x }) => ({ ...x, vomKabinett: !!wer, datum: datum(x.monat), ort: spieler(p).bezirke.length > 1 ? spieler(p).bezirke[x.bezirk]?.name ?? null : null })).reverse();

export interface Leserbrief {
  schluessel: string; titel: string; text: string;
  absender: { name: string; beruf: string; ort: string }; bezirk: number;
  /** Monate, bis er in die Ablage wandert */
  in: number;
  antworten: { name: string; text: string; folgen: { text: string; gut: boolean }[]; /** Was aus dem Verein wird, der geschrieben hat */ verein: string | null; grund: string | null; aktion: Aktion }[];
  /** Schreibt ein Verein, steht hier, wer das ist und was daraus werden kann. */
  verein: Vereinspost | null;
  weglegen: Aktion;
}
export function leserbrief(p: Partie): Leserbrief | null {
  const s = spieler(p), { brief } = s;
  if (!brief) return null;
  const w = briefwerte(brief.art), { name: bezirk } = s.bezirke[brief.bezirk], [stadt] = STAEDTE.filter(x => p.bezirk[x.feld] === brief.bezirk), verein = vereinspost(s, brief.art);
  return {
    schluessel: `l-${brief.art}-${brief.nr}`, titel: w.titel, text: fuelle(w.text, { ...bezirksworte(bezirk), stadt: stadt.name }),
    absender: { ...briefschreiber(p, brief), ort: w.absender?.stadt ?? bezirk }, bezirk: brief.bezirk, in: Math.max(0, brief.bis - monat(p)),
    antworten: w.antworten.map((a, i) => ({
      name: a.name, text: a.text, grund: briefProblem(s, i), aktion: { art: 'leserbrief', antwort: i }, verein: verein && a.stand ? `Der Verein ${a.stand > 0 ? 'wächst' : 'schrumpft'}` : null,
      folgen: [...(a.geld ? [{ text: `−${-a.geld} Geld`, gut: false }] : []), ...GRUPPENLISTE.flatMap(g => { const n = kommtAn(s, a.stimmung[g] ?? 0); return n ? [{ text: `${GRUPPEN[g].name} ${imBezirk(bezirk)} ${mitVorzeichen(n)}`, gut: n > 0 }] : []; })],
    })),
    verein, weglegen: { art: 'leserbrief', antwort: null },
  };
}
