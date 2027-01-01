import { ANTWORTWERT as A } from '../werte/bots';
import { EREIGNISLISTE, EREIGNISREGEL as R, ereigniswerte, type Ereignisart, type Folgen, type Lagewert, type Wahl } from '../werte/ereignisse';
import { FIGURENLISTE, figurwerte, type Figur } from '../werte/figuren';
import { BLICK, MINISTER, REGLER, SITZUNG, type Amt } from '../werte/kabinett';
import { GRUPPENLISTE, type Gruppe } from '../werte/politik';
import { GRUNDPREIS } from '../werte/handel';
import { ideeZu } from '../werte/schnapsideen';
import { aktengrund, bezirksworte, fuelle, satz, zitat } from '../werte/themen';
import type { Mengen, Ware } from '../werte/waren';
import { REGIONEN } from '../werte/welt';
import { notiere } from './chronik';
import { aendereBeziehung, weltstaaten } from './handel';
import { gehoertGegner } from './gegner';
import { gibAus } from './haushalt';
import { eintraege, monat } from './kennzahlen';
import { kriegszeit } from './krieg';
import { lagewerte, ortsbezirk } from './lagewerte';
import { melde } from './meldungen';
import { druckeEntscheidung } from './presse';
import { fehltDafuer, regionenVon } from './regionen';
import { raeumeBezirk } from './bauen';
import { darfScherzen } from './scherz';
import { landesanteil, stoss } from './stimmung';
import { STAEDTE } from './szenario';
import { anlass, istThema, merkeThema, themenplan } from './themen';
import { gehoertMinister, kabinettVon, ministerVon, sitzungOffen, sitzungsart, sitzungstermin } from './treue';
import type { Erlebnis, Ergebnis, Partie, Schnapslauf, Staat, Vorfall, Vorwurf } from './typen';
import { grosserTag, grossGenug, merkeAntwort, platzFrei, zuSpaet } from './vereine';
import { westenProblem } from './wehr';
import { waehleAus, wuerfel } from './zufall';

/* ---------- Reifen ---------- */

/** Was eine Figur von dir hält: Summe aus dem, was sie sich gemerkt hat */
export const gunst = (s: Staat, f: Figur): number => (s.gedaechtnis[f] ?? []).reduce((n, e) => n + (ereigniswerte(e.art).wahlen[e.wahl]?.gunst ?? 0), 0);

/** So viel reift ein Ereignis in diesem Monat. Unter 0 verliert es, weil seine Ursache fehlt. `weil` nennt die stärksten Gründe zuerst. */
export function reifung(p: Partie, s: Staat, art: Ereignisart, lage = lagewerte(p, s)): { zuwachs: number; weil: Lagewert[] } {
  const w = ereigniswerte(art), { reift } = w;
  if (!reift) return { zuwachs: 0, weil: [] };
  if (eintraegeVon(reift.braucht ?? {}).some(([k, ab]) => lage[k] < ab)) return { zuwachs: -R.schwund, weil: [] };
  const teile = eintraegeVon(reift.durch).map(([k, mal]): [Lagewert, number] => [k, lage[k] * mal]).filter(([, n]) => n > 0.5).sort((a, b) => b[1] - a[1]);
  const mal = w.figur ? 1 + Math.max(0, -gunst(s, w.figur)) * R.groll : 1;
  return { zuwachs: (reift.grund + teile.reduce((n, [, x]) => n + x, 0)) * mal, weil: teile.slice(0, 2).map(([k]) => k) };
}
const eintraegeVon = (x: Partial<Record<Lagewert, number>>): [Lagewert, number][] => Object.entries(x) as [Lagewert, number][];

/** Kann dieses Ereignis im Monat `da` passieren? */
function passt(p: Partie, art: Ereignisart, da: number): boolean {
  const w = ereigniswerte(art);
  return w.umfang === p.umfang && da >= (w.ab ?? 0) + (w.streut ? Math.floor(wuerfel(p.startwert, EREIGNISLISTE.indexOf(art), 17) * (w.streut + 1)) : 0) && (!w.monate || w.monate.includes(da % 12));
}

/** Eine Zeile am Kopf des Briefs: Stadt im Bezirk, in `europa` eine echte Region des Landes */
function ortVon(p: Partie, s: Staat, art: Ereignisart, bezirk: number): string {
  const w = ereigniswerte(art), m = monat(p), ort = w.absender?.ort ?? (w.figur && figurwerte(w.figur).ort);
  if (ort) return ort;
  if (p.umfang === 'land') return stadtIn(p, bezirk, EREIGNISLISTE.indexOf(art));
  const eigene = regionenVon(p, s.nr);
  return eigene.length ? REGIONEN[waehleAus(eigene, p.startwert, m, s.nr)].name : s.bezirke[0].name;
}
/** Eine der Städte im Bezirk, bei gleichem Wurf immer dieselbe */
export function stadtIn(p: Partie, bezirk: number, wurf: number): string {
  const da = STAEDTE.filter(x => bezirk < 0 ? x.sitz : p.bezirk[x.feld] === bezirk);
  return da.length ? waehleAus(da, p.startwert, wurf, 5).name : '';
}

/** Texte mit Ort und Stadt gefüllt */
export function vorfalltext(p: Partie, s: Staat, v: Vorfall, text: string): string {
  return fuelle(text, { ...bezirksworte(s.bezirke[v.bezirk]?.name), stadt: p.umfang === 'land' ? stadtIn(p, v.bezirk, EREIGNISLISTE.indexOf(v.art)) : v.ort });
}

/* ---------- Antworten ---------- */

/** Was eine Wahl kostet, als Menge und Geld. Gutschriften zählen nicht. */
function preis(f: Folgen): { kosten: Mengen; geld: number } {
  return { kosten: Object.fromEntries(eintraege(f.vorrat ?? {}).filter(([, n]) => n < 0).map(([w, n]) => [w, -n])), geld: Math.max(0, -(f.geld ?? 0)) };
}
/** Was für eine Wahl fehlt, oder null */
export function kostenProblem(s: Staat, wahl: Wahl): string | null {
  const { kosten, geld } = preis(wahl.folgen);
  return fehltDafuer(s, kosten, geld);
}
/** Warum eine Wahl nicht geht, oder null */
export const wahlProblem = (p: Partie, s: Staat, wahl: Wahl): string | null => (wahl.westen && westenProblem(p, s)) || kostenProblem(s, wahl);

/** Setzt Folgen um. `titel` steht als Ursache in der Stimmung und neben jeder Rate. */
export function wirke(p: Partie, s: Staat, f: Folgen, titel: string, bezirk: number): void {
  const m = monat(p), grund = aktengrund(titel);
  if (f.geld) gibAus(s, 'entscheidungen', -f.geld);
  for (const [w, n] of [...eintraege(f.vorrat ?? {}), ...eintraege(f.verlust ?? {}).map(([w, n]): [Ware, number] => [w, -n])]) {
    const um = Math.max(-s.vorrat[w], n);
    s.vorrat[w] += um;
    if (um > 0) { s.buch.zu[w] += um; s.buch.fremd[w] += um; } else s.buch.ab[w] -= um;
  }
  if (f.stimmung) stoss(s, grund, f.stimmung, undefined, true);
  if (f.hier) stoss(s, grund, f.hier, bezirk < 0 ? undefined : [bezirk], true);
  if (f.suchende) { const b = s.bezirke[Math.max(0, bezirk)]; b.suchende = Math.max(0, b.suchende + f.suchende); }
  if (f.raeumt && bezirk >= 0) raeumeBezirk(p, s, bezirk, f.raeumt);
  s.ansehen += f.ansehen ?? 0;
  if (f.tempo) s.sonder.push({ mehr: f.tempo.mehr, bis: m + f.tempo.monate, text: titel });
  if (f.laufend) { const ab = m + (f.laufend.ab ?? 0); s.nachwirkung.push({ text: titel, ab, bis: ab + f.laufend.monate, geld: f.laufend.geld ?? 0, stimmung: { ...f.laufend.stimmung } }); }
  if (f.danach) s.nachspiel.push({ art: f.danach.art as Ereignisart, ab: m + f.danach.monate, bezirk });
  if (f.beziehung) for (const x of weltstaaten(p)) aendereBeziehung(p, s.nr, x.nr, f.beziehung);
}

/** Wie oft du selbst oder ein Minister entschieden hat und wie oft die Frist verstrich. Nur für die Titel am Wahlabend, Bots bekommen keine. */
const zaehle = (s: Staat, was: 'selbst' | 'versaeumt' | 'minister'): void => { const { zaehler } = s.politik.druck; if (!s.kern) zaehler[was] = (zaehler[was] ?? 0) + 1; };

/** Beantwortet die offene Akte. `amt`: Ein Minister unterschreibt, nicht du. */
export function entscheide(p: Partie, s: Staat, nr: number, amt?: Amt): Ergebnis {
  if (!s.ereignis) return { ok: false, grund: 'Es gibt nichts zu entscheiden.' };
  const wahl = ereigniswerte(s.ereignis.art).wahlen[nr];
  if (!wahl) return { ok: false, grund: 'Diese Möglichkeit gibt es nicht.' };
  const problem = wahlProblem(p, s, wahl);
  if (problem) return { ok: false, grund: problem };
  zaehle(s, amt ? 'minister' : 'selbst');
  beende(p, s, nr, false, amt);
  return { ok: true };
}

/** Die Schnapsidee, die noch läuft, wenn dieses Ereignis ihr Nachspiel ist */
export const laufendeIdee = (s: Staat, art: Ereignisart): Schnapslauf | null => { const x = s.schnaps?.at(-1); return x && x.ende === undefined && x.was === ideeZu(art) ? x : null; };

function beende(p: Partie, s: Staat, nr: number, verpasst = false, amt?: Amt): void {
  const { art, bezirk } = s.ereignis!;
  s.ereignis = null;
  vollziehe(p, s, art, bezirk, nr, verpasst, amt);
}
/** Alles, was eine Antwort auslöst, von den Folgen bis zur Zeitung */
export function vollziehe(p: Partie, s: Staat, art: Ereignisart, bezirk: number, nr: number, verpasst = false, amt?: Amt): void {
  const w = ereigniswerte(art), wahl: Wahl = w.wahlen[nr], { stimmung = {}, hier = {} } = wahl.folgen, idee = laufendeIdee(s, art);
  if (idee) Object.assign(idee, { ende: monat(p), wahl: nr });
  merkeAntwort(s, art, nr);
  if (s.amtszeit && !verpasst && !amt) s.amtszeit.antworten[art] = nr;
  merkeThema(p, s, art, nr);
  wirke(p, s, wahl.folgen, w.titel, bezirk);
  if (w.figur) {
    const merkt = s.gedaechtnis[w.figur] ??= [];
    merkt.push({ art, wahl: nr, monat: monat(p), ...(verpasst && { verpasst }), ...(amt && { amt }) });
    if (merkt.length > R.gedaechtnis) merkt.shift();
  }
  // Vor dem Druck: Schon die Ausgabe über ein Unglück kommt ohne Anzeige.
  if (w.ernst && !s.kern) s.politik.druck.zaehler.ernst = monat(p);
  druckeEntscheidung(p, s, wahl.schlagzeile ?? w.titel, Object.fromEntries(GRUPPENLISTE.map(g => [g, (stimmung[g] ?? 0) + (hier[g] ?? 0) / Math.max(1, s.bezirke.length / 2)])), s.bezirke.length > 1 ? bezirk : -1, w.ernst, wahl.presse ?? w.presse);
  const wer = amt && ministerVon(s, amt)?.wer, so = wer ? `${MINISTER[wer].kurz} hat entschieden:` : verpasst && s.amtszeit ? 'Du hast nicht geantwortet. Es blieb bei' : 'Deine Antwort:';
  notiere(p, s, `${satz(w.titel)} ${so} ${zitat(wahl.name)}.`, 'entscheidung', bezirk, 'beides', wer ? { wer } : {});
}

/* ---------- Gedächtnis ---------- */

/** Das jüngste Erlebnis einer Figur, das sie heute anspricht. Nachgeschichten beziehen sich auf ihren Anfang. */
export function erinnerung(s: Staat, art: Ereignisart): string | null {
  const { figur } = ereigniswerte(art);
  if (!figur) return null;
  const alle = s.gedaechtnis[figur] ?? [], anfang = alle.filter(e => ereigniswerte(e.art).wahlen[e.wahl]?.folgen.danach?.art === art), e: Erlebnis | undefined = (anfang.length ? anfang : alle).at(-1), wahl = e && ereigniswerte(e.art).wahlen[e.wahl];
  return wahl?.merk ? merksatz(figur, wahl.merk, wahl.gunst) : null;
}
const merksatz = (figur: Figur, merk: string, gunst?: number): string => { const f = figurwerte(figur); return (gunst === 1 ? f.dank : gunst === -1 ? f.groll : f.neutral).replace('{merk}', merk); };
/** Was ein Zeuge der Gegenseite dir nachträgt. null, wenn er es vergessen hat */
export function zeugensatz(s: Staat, { was, war }: Vorwurf): string | null {
  const wahl = s.gedaechtnis[was as Figur]?.filter(e => e.monat === war).map(e => ereigniswerte(e.art).wahlen[e.wahl]).find(w => w?.gunst === -1 && w.merk);
  return wahl?.merk ? merksatz(was as Figur, wahl.merk, -1) : null;
}
/** Alle Figuren, die sich schon etwas gemerkt haben */
export const bekannte = (s: Staat): Figur[] => FIGURENLISTE.filter(f => s.gedaechtnis[f]?.length);

/* ---------- Monatswechsel ---------- */

/** Ist weg, was dieses Ereignis braucht? Nachgeschichten kommen trotzdem, ihre Ursache ist deine frühere Antwort. Ein Verein braucht seinen Marktplatz, und den kann ihn dein Brief noch kosten. */
function entwarnt(p: Partie, s: Staat, v: Vorfall, lage: Record<Lagewert, number>): boolean {
  const { reift, verein } = ereigniswerte(v.art), braucht = reift?.braucht;
  if (verein) return !grossGenug(s, v.art) || zuSpaet(p, s);
  return !!braucht && !!v.weil.length && eintraegeVon(braucht).some(([k, ab]) => lage[k] < ab);
}

/** Lässt alles reifen, kündigt das Nächste an, lässt es eintreten oder die Bedenkzeit ablaufen. */
export function ereignisMonat(p: Partie, s: Staat): void {
  const m = monat(p), regel = R[p.umfang], lage = lagewerte(p, s);
  s.sonder = s.sonder.filter(x => x.bis > m);
  s.nachwirkung = s.nachwirkung.filter(x => x.bis > m);
  for (const art of EREIGNISLISTE) {
    const w = ereigniswerte(art);
    if (w.umfang !== p.umfang || !w.reift || m + 3 < (w.ab ?? 0) || s.ereignis?.art === art || s.naht?.art === art || s.werke?.some(x => x.was === art)) continue;
    const alt = s.reife[art] ?? 0, { zuwachs } = reifung(p, s, art, lage);
    // Unter 0 zählt es die Monate Ruhe seit dem letzten Mal herunter.
    s.reife[art] = alt < 0 ? alt + 1 : Math.max(0, alt + zuwachs);
  }
  if (s.ereignis && m >= s.ereignis.bis) {
    const w = ereigniswerte(s.ereignis.art);
    melde(p, s.nr, `${satz(w.titel)} Du hast nicht entschieden. Es gilt ${zitat(w.wahlen[0].name)}.`, 'warnung');
    zaehle(s, 'versaeumt');
    beende(p, s, 0, true);
  }
  if (s.naht && m >= s.naht.ab && entwarnt(p, s, s.naht, lage)) {
    melde(p, s.nr, `Entwarnung: ${zitat(ereigniswerte(s.naht.art).titel)} bleibt dir erspart. ${ereigniswerte(s.naht.art).verein && zuSpaet(p, s) ? 'Dafür ist es inzwischen zu spät.' : 'Der Grund dafür ist verschwunden.'}`, 'gut');
    s.naht = null;
    s.ereignisAb = m + 1;
  }
  // Kommt nach der Ankündigung doch noch Not ins Land, wartet auch der größte Verein.
  if (s.naht && ereigniswerte(s.naht.art).verein && !darfScherzen(p, s)) { s.nachspiel.push({ art: s.naht.art, ab: m + 1, bezirk: s.naht.bezirk }); s.naht = null; }
  if (s.naht && m >= s.naht.ab && !s.ereignis) {
    const { ab: _, ...v } = s.naht;
    s.naht = null;
    s.ereignis = { ...v, bis: m + regel.bedenkzeit };
    s.ereignisAb = m + regel.von;
    const idee = laufendeIdee(s, v.art);
    if (idee) Object.assign(idee, { da: m, nach: v.art, bezirk: v.bezirk });
    grosserTag(p, s, v);
    if (!gehoertMinister(s, v.art)) melde(p, s.nr, `${satz(ereigniswerte(v.art).titel)} Deine Entscheidung ist gefragt.`, 'warnung');
  }
  if (!s.naht) kuendigeAn(p, s, lage);
}

/** Sucht das reifste Ereignis. Ist zu lange Ruhe, muss es nicht mehr ganz reif sein, wohl aber schon wachsen. */
function kuendigeAn(p: Partie, s: Staat, lage: Record<Lagewert, number>): void {
  const m = monat(p), regel = R[p.umfang], spaetestens = s.ereignisAb + regel.bis - regel.von, sitzung = sitzungstermin(p, s, REGLER[kabinettVon(s).mitreden].abstand);
  // Mit einem Kabinett kommt der Lohnstreit von selbst, als eine Sitzung mit allen am Tisch.
  if (sitzung !== null) { sageAn(p, s, SITZUNG.art, sitzung - m, ortsbezirk(p, s, 1, 0), ['zechen']); s.reife[SITZUNG.art] = -R.ruhe; return; }
  // Was im Monat des Radioduells fällig würde, wartet, und solange er mobil macht oder geschossen wird, alles. Nur Ernstes kommt immer. Ist eine große Frage dran, gehört ihr der Platz ganz.
  const krieg = kriegszeit(p), plan = themenplan(p, s), frei = (art: Ereignisart, da: number): boolean => istThema(art) || !(plan && da > plan.ab) && (!!ereigniswerte(art).ernst || !krieg && !gehoertGegner(s, da));
  const bereit = (art: Ereignisart): boolean => { const w = ereigniswerte(art), da = m + (w.vorlauf ?? 1); return !!w.reift && !(art === sitzungsart(s) && sitzungOffen(s)) && (s.reife[art] ?? 0) > 0 && da >= s.ereignisAb && passt(p, art, da) && frei(art, da); };
  // Eine Vereinsakte lässt den anderen den Vortritt, auch dem Ernsten, das reif ist und jetzt kommen kann.
  const spass = platzFrei(p, s) && !EREIGNISLISTE.some(art => ereigniswerte(art).ernst && (s.reife[art] ?? 0) >= R.reif && bereit(art));
  const faellig = s.nachspiel.filter(x => m + 1 >= x.ab && m + 1 >= s.ereignisAb && frei(x.art, m + 1)), folge = faellig.find(x => !ereigniswerte(x.art).verein) ?? (spass ? faellig[0] : undefined);
  if (folge) { s.nachspiel = s.nachspiel.filter(x => x !== folge); sageAn(p, s, folge.art, 1, folge.bezirk, istThema(folge.art) ? anlass(p, s, folge.art).weil : []); return; }
  let best: Ereignisart | null = null, wert = -1e9;
  for (const art of EREIGNISLISTE) {
    const w = ereigniswerte(art), da = m + (w.vorlauf ?? 1), reife = s.reife[art] ?? 0;
    if (!bereit(art)) continue;
    if (reife < R.reif && (m + 1 < spaetestens || da > m + 1)) continue;
    // Was erst nach der Frist da wäre, kommt nur, wenn sonst gar nichts ansteht.
    const n = reife + wuerfel(p.startwert, EREIGNISLISTE.indexOf(art), s.nr, Math.floor(m / 12)) * R.gleichstand - (da > spaetestens ? 1e6 : 0);
    if (n > wert) { wert = n; best = art; }
  }
  if (!best) return;
  const w = ereigniswerte(best);
  sageAn(p, s, best, w.vorlauf ?? 1, w.wo === -1 ? -1 : ortsbezirk(p, s, w.wo, wuerfel(p.startwert, m, 3)), reifung(p, s, best, lage).weil);
  for (const [art, n] of Object.entries(s.reife) as [Ereignisart, number][]) if (n > 0) s.reife[art] = n * R.bremse;
  s.reife[best] = w.einmal ? -1e9 : -R.ruhe;
}

function sageAn(p: Partie, s: Staat, art: Ereignisart, vorlauf: number, bezirk: number, weil: Lagewert[]): void {
  const m = monat(p), v: Vorfall = { art, bezirk, ort: ortVon(p, s, art, bezirk), weil };
  s.naht = { ...v, ab: m + vorlauf };
  melde(p, s.nr, vorfalltext(p, s, v, ereigniswerte(art).anzeichen), 'info');
}

/** Kam dieses einmalige Ereignis schon, und ist es erledigt? Bei der Ankündigung fällt seine Reife ins Bodenlose, danach wartet nichts mehr. */
export const vorbei = (s: Staat, art: Ereignisart): boolean => (s.reife[art] ?? 0) < -R.reif * 1e3 && s.naht?.art !== art && s.ereignis?.art !== art;

/** Wie genau ein Minister hinsieht. `geld` und `lager` verschieben Gewichte, Raten, Dauer und Nachspiele sieht nur, wer genug kann. */
export interface Blick { geld: number; lager: Gruppe | null; dauer: boolean; nachspiel: boolean }
/** Wie gut eine Wahl für einen Bot aussieht. Leere Kassen und schlechte Stimmung verschieben das Gewicht. Mit `blick` rechnet sie ein Minister. */
export function wahlwert(s: Staat, wahl: Wahl, reserve: number, blick?: Blick): number {
  const f = wahl.folgen, knapp = (s.geld < reserve * A.kasseLeerUnter ? A.geldKnapp : A.geldSonst) * (blick?.geld ?? 1), unmut = s.politik.zustimmung < A.unmutUnter ? A.laune : A.launeSonst, l = blick?.dauer === false ? undefined : f.laufend;
  const laune = (x: Folgen['stimmung'], mal: number) => GRUPPENLISTE.reduce((n, g) => n + (x?.[g] ?? 0) * landesanteil(s, g) * (blick?.lager === g ? BLICK.lager : 1), 0) * unmut * mal;
  return ((f.geld ?? 0) + (l?.geld ?? 0) * (l?.monate ?? 0)) * knapp / 10 + eintraege(f.vorrat ?? {}).reduce((n, [w, m]) => n + m * GRUNDPREIS[w] / 10, 0) - eintraege(f.verlust ?? {}).reduce((n, [w, m]) => n + m * GRUNDPREIS[w] / 10, 0)
    + laune(f.stimmung, 1) + laune(f.hier, 1 / s.bezirke.length) + laune(l?.stimmung, A.aufDauer) + (f.ansehen ?? 0) * A.ansehen + (f.tempo ? f.tempo.mehr * f.tempo.monate * A.tempo : 0) + (f.beziehung ?? 0) * A.beziehung - (f.suchende ?? 0) * A.suchende - (blick?.nachspiel && f.danach ? BLICK.nachspiel : 0);
}
