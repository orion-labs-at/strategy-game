import { DANK, MUEDE, NEUBAU, WUNSCH, WUNSCHLISTE, WUNSCHREGEL, type Wunsch } from '../werte/amtszeit';
import { gebaeudeWerte } from '../werte/gebaeude';
import { innenstadtpreis, STADTSTILE, STILLISTE, type Stadtstil } from '../werte/innenstadt';
import { ANTEILE, GESETZLISTE, gesetzwerte, GRUPPENLISTE, LADENGRUND, PARLAMENT, STIMMUNG, STREIK, URSACHEN, WAHL, type Anteile, type Gesetz, type Gruppe, type Stufe } from '../werte/politik';
import { aufgabeGegen } from '../werte/kabinett';
import { HEIMAT } from '../werte/krieg';
import { LANDRAT } from '../werte/rat';
import { STROMAUSFALL } from '../werte/lage';
import { STROM } from '../werte/regionen';
import { SPIELER } from '../werte/staaten';
import { STEUERLISTE, steuerwerte } from '../werte/steuern';
import { aktengrund, bezirksworte, fuelle, imBezirk, THEMEN, type Thema, type Themenwerte } from '../werte/themen';
import { WAREN, type Ware } from '../werte/waren';
import { bezirkslage, bezirkVon, essen } from './bezirke';
import { je, klemme } from './felder';
import { giltJetzt, steuerlaune } from './haushalt';
import { anzahl, betriebsart, eintraege, fehlendeRohstoffe, monat } from './kennzahlen';
import { feldzugVon, kriegsgruende } from './krieg';
import { bezahlterTeil } from './politik';
import { kohlekraftwerke, strom } from './strom';
import type { Bezirk, Gebaeude, Grund, Nachhall, Partie, Staat } from './typen';

/* Was die drei Gruppen in jedem Bezirk denken und warum. Alle Ursachen stehen in `ursachen`. */

export function neuerBezirk(name: string, einwohner: number, suchende = 0, anteile: Anteile = ANTEILE.europa): Bezirk {
  return {
    name, einwohner, suchende, anteile: { ...anteile }, stimmung: je(GRUPPENLISTE, () => STIMMUNG.start), gruende: je(GRUPPENLISTE, () => []), zustimmung: STIMMUNG.start, vormonat: STIMMUNG.start,
    aufbau: 0, nachhall: [], streik: null, streikAb: 0, besuchAb: 0,
  };
}

/* ---------- Lage vor Ort ---------- */

export interface Blick { ruinen: number; hoefe: number; getreidehoefe: number; viehhoefe: number; hofwege: number; werke: number; still: number; fehlt: Partial<Record<Ware, number>>; haeuser: number; stufen: number; stadtbild: Record<Stadtstil, Record<Gruppe, number>> }

/** Zählt in einem Durchgang, was in jedem Bezirk steht. */
export function blicke(p: Partie, s: Staat): Blick[] {
  const liste = s.bezirke.map((): Blick => ({ ruinen: 0, hoefe: 0, getreidehoefe: 0, viehhoefe: 0, hofwege: 0, werke: 0, still: 0, fehlt: {}, haeuser: 0, stufen: 0, stadtbild: je(STILLISTE, () => je(GRUPPENLISTE, () => 0)) }));
  const zaehle = (b: Blick, typ: Gebaeude['typ'], n: number, fehlt: Ware[]) => {
    const { betrieb } = gebaeudeWerte(typ);
    if (!betrieb || !n) return;
    if (betriebsart(typ) === 'hof') { b.hoefe += n; if (typ === 'viehhof') b.viehhoefe += n; else b.getreidehoefe += n; return; }
    b.werke += n;
    if (fehlt.length) { b.still += n; b.fehlt[fehlt[0]] = (b.fehlt[fehlt[0]] ?? 0) + n; }
  };
  if (s.kern) {
    const [b] = liste, { haeuser, stufe } = s.kern;
    for (const [typ, n] of Object.entries(haeuser) as [Gebaeude['typ'], number][]) zaehle(b, typ, n, eintraege(gebaeudeWerte(typ).betrieb?.eingang ?? {}).filter(([w]) => s.vorrat[w] < 0.5).map(([w]) => w));
    b.haeuser = haeuser.wohnhaus; b.stufen = haeuser.wohnhaus * stufe;
    return liste;
  }
  for (const g of Object.values(p.gebaeude)) {
    if (g.staat !== s.nr || g.bau) continue;
    const b = liste[bezirkVon(p, g.feld)];
    if (g.typ === 'ruine') b.ruinen++;
    else if (g.typ === 'wohnhaus') { b.haeuser++; b.stufen += g.stufe ?? 1; }
    else {
      if (g.innenstadt?.fertig) { const { stil } = g.innenstadt, { stimmung } = innenstadtpreis(g.name!, stil); for (const x of GRUPPENLISTE) b.stadtbild[stil][x] += stimmung[x]; }
      zaehle(b, g.typ, 1, g.imGang ? [] : fehlendeRohstoffe(g).filter(w => s.vorrat[w] < 1));
      if (betriebsart(g.typ) === 'hof') b.hofwege += Math.max(0, g.pfad.length - 1);
    }
  }
  return liste;
}

/* ---------- Ursachen ---------- */

/** Eine Ursache mit ihrer Wirkung auf den Zielwert. `n`, `ware` und `name` füllen die Sätze in THEMEN und in der Zeitung. */
export interface Ursache { thema: Thema; text: string; wert: number; n?: number; ware?: Ware; name?: string }
export type Ursachen = Record<Gruppe, Ursache[]>;

/** Um welchen Anteil die Wirtschaft in zwölf Monaten gewachsen ist. Im ersten Jahr null. */
export function wachstum(s: Staat): number | null { const vor = s.verlauf[s.verlauf.length - 13]; return vor ? s.kraft / vor - 1 : null; }

/** So viele Höfe erwarten die Bauern eines Bezirks. */
export const bedarfHoefe = (b: Bezirk): number => Math.max(0.6, Math.max(1, b.einwohner) * b.anteile.bauern / URSACHEN.bauernJeHof);

/* Was erst nach dem ersten Wahlsieg gilt. Ohne `amtszeit` bewegt nichts davon etwas. */

/** Wie weit ein Wunsch ist: `ist` und `soll` von 0 bis 1, bei der Arbeitszeit in Stunden. `wert` von -1 bis 0,25, sobald er ganz gilt, `gilt` von 0 bis 1 */
export interface Wunschstand { ist: number; soll: number; wert: number; gilt: number }
export function wunschstand(p: Partie, s: Staat, was: Wunsch): Wunschstand {
  const w = WUNSCH[was], q = s.politik, a = s.amtszeit, m = monat(p), gilt = a ? klemme((m - a.erste - w.ab) / WUNSCHREGEL.anlauf, 0, 1) : 0;
  if (was === 'freizeit') {
    const { arbeitszeit: teil, stunden } = WUNSCHREGEL, w = q.wechsel.arbeitszeit, jetzt = q.gesetze.arbeitszeit, neu = w ? Math.min(1, (m - w.seit) / PARLAMENT.anlauf) : 1;
    return { ist: stunden[jetzt], soll: stunden.at(-1)!, wert: (w ? teil[w.von] * (1 - neu) : 0) + teil[jetzt] * neu, gilt };
  }
  const haeuser = was === 'wohnung' ? Object.values(p.gebaeude).filter(g => g.staat === s.nr && g.typ === 'wohnhaus' && !g.bau) : [];
  const ist = was === 'laeden' ? q.gueter : haeuser.length ? haeuser.filter(g => (g.stufe ?? 1) > 1).length / haeuser.length : 0;
  return { ist, soll: w.soll, wert: ist < w.soll ? Math.max(-1, (ist - w.soll) / w.spanne) : (ist - w.soll) / (1 - w.soll) * WUNSCHREGEL.hoechstens, gilt };
}

/**
 * Neue Mieter sind neue Kunden. Solange nach dem ersten Wahlsieg zu wenig im Laden liegt, bringt ein Werk mehr als ein Haus. Etwas Luft über dem Wunsch muss sein, sonst machen die ersten Häuser ihn gleich wieder zunichte. Wer Wohnungen versprochen hat, baut trotzdem.
 * Alle Räte fragen hier nach: Beraterin, Minister, Kabinettstisch, Wunschzettel, Baumenü, Bauzeiger und Wahlabend.
 */
export const erstLaeden = (p: Partie, s: Staat): boolean => { const w = s.amtszeit && wunschstand(p, s, 'laeden'), wort = s.politik.versprechen?.was; return !!w && w.ist < LANDRAT.laeden.ziel && wort !== 'wohnraum' && wort !== 'neubau'; };
/** Zu Häusern rät auch kein „Was hilft“, solange erst die Läden dran sind. */
const LAEDEN_ZUERST = `${NEUBAU.laeden} ${NEUBAU.zuerst}`;
const wasHilft = (p: Partie, s: Staat, thema: Thema, sonst: string): string => aufgabeGegen(thema, true) === 'wohnungen' && erstLaeden(p, s) ? LAEDEN_ZUERST : sonst;

/** Was von der Freude über eine Stufe dieses Gesetzes noch übrig ist, `DANK.rest` bis 1. Frisch ist nur, was es noch nie gab. */
export function dankrest(p: Partie, s: Staat, k: Gesetz, stufe: number): number {
  const d = s.amtszeit?.dank[k];
  if (!d || stufe > d.stufe) return 1;
  const rest = 1 - (1 - DANK.rest) * klemme((monat(p) - d.seit - DANK.nach) / DANK.ueber, 0, 1);
  return stufe < d.stufe ? Math.min(d.vorher ?? rest, rest) : rest;
}

/** Punkte, die ab der dritten Amtszeit alle Gruppen drücken, 0 bis 4 */
export function muedigkeit(p: Partie, { amtszeit: a }: Staat): number {
  return a && a.nr >= MUEDE.abNr ? klemme((monat(p) - a.seit + (a.nr - MUEDE.abNr) * WAHL.alle) * MUEDE.imMonat, 0, MUEDE.hoechstens + a.erfolge) - a.erfolge : 0;
}

/** Alle Ursachen je Bezirk und Gruppe, ohne Nachhall. Reine Abfrage. */
export function ursachen(p: Partie, s: Staat): Ursachen[] {
  const m = monat(p), q = s.politik, U = URSACHEN, lagen = bezirkslage(p, s.nr), orte = blicke(p, s), { deckung } = strom(p, s.nr), dunkel = deckung < STROM.ausfallUnter ? (1 - deckung) * U.strom : 0;
  const rauch = Math.min(U.rauchHoechstens, kohlekraftwerke(p, s.nr) * U.rauch) * (q.gesetze.auflagen ? U.rauchGefiltert : 1);
  const erwartet = 1 + Math.min(STIMMUNG.wohnenHoechstens, Math.max(0, m - STIMMUNG.erwartungAb) / 12 * STIMMUNG.wohnenJeJahr), gewohnt = m > STIMMUNG.erwartungAb ? 1 : 0;
  const muehlen = anzahl(p, s.nr, 'muehle') + anzahl(p, s.nr, 'viehhof'), schlachthoefe = anzahl(p, s.nr, 'schlachthof');
  const verkauft = (w: Ware) => s.regeln[w]?.art === 'verkaufen' || s.vormonat.ausfuhr[w] > 0, hoefe = orte.reduce((n, o) => n + o.getreidehoefe, 0), stall = orte.reduce((n, o) => n + o.viehhoefe, 0);
  const wuchs = wachstum(s);
  // Freude macht ein Gesetz nur, soweit es bezahlt wird. Der Ärger darüber bleibt.
  const lob = (st: Stufe, g: Gruppe, rest = 1): number => { const wert = st.stimmung[g] ?? 0; return wert > 0 ? wert * bezahlterTeil(s, st) * rest : wert; };
  const wuensche = s.amtszeit ? WUNSCHLISTE.map(was => ({ w: WUNSCH[was], stand: wunschstand(p, s, was) })) : [], muede = Math.max(0, muedigkeit(p, s)), wartet = s.nr === SPIELER && feldzugVon(p) ? HEIMAT.wuensche : 1;
  return s.bezirke.map((b, i) => {
    const o = orte[i], l = lagen[i], leute = Math.max(1, b.einwohner), stufe = o.haeuser ? o.stufen / o.haeuser : 1, liste: Ursachen = { arbeiter: [], bauern: [], unternehmer: [] };
    const an = (g: Gruppe, thema: Thema, text: string, wert: number, mehr: Partial<Ursache> = {}) => { if (wert) liste[g].push({ thema, text, wert, ...mehr }); };
    const alle = (thema: Thema, text: string, wert: Record<Gruppe, number>, mal: number, mehr?: Partial<Ursache>) => { for (const g of GRUPPENLISTE) an(g, thema, text, wert[g] * mal, mehr); };
    const gleich = { arbeiter: 1, bauern: 1, unternehmer: 1 };

    // Not und Aufbau treffen alle.
    if (s.hunger > 0.05) alle('hunger', 'Hunger', U.hunger, s.hunger); else if (s.vorrat.nahrung >= essen(p, s) * U.sattAb) alle('hunger', 'Genug zu essen', U.satt, 1);
    alle('kaelte', 'Kalte Wohnungen', U.kaelte, s.kaelte);
    alle('truemmer', 'Trümmer im Bezirk', gleich, -Math.min(U.truemmerHoechstens, o.ruinen * U.truemmer), { n: o.ruinen });
    alle('aufbau', 'Es wird aufgebaut', gleich, Math.min(U.aufbauHoechstens, b.aufbau * U.aufbau * 100 / Math.max(60, leute)));
    for (const stil of STILLISTE) alle('innenstadt', STADTSTILE[stil].grund, o.stadtbild[stil], 1);
    alle('strom', STROMAUSFALL, gleich, -dunkel);
    alle('rauch', 'Rauch aus den Kraftwerken', U.rauchTrifft, -rauch);
    const besser = stufe - erwartet;
    alle('wohnen', besser >= 0 ? 'Gute Wohnungen' : 'Warten auf bessere Wohnungen', U.wohnen, besser);
    for (const g of GRUPPENLISTE) { const wert = q.gueter * U.gueter[g] - gewohnt * U.gewohnt[g]; an(g, 'gueter', g === 'unternehmer' ? wert < 0 ? 'Kaum Ware zu verkaufen' : 'Die Läden verkaufen gut' : wert < 0 ? 'Leere Läden' : LADENGRUND[q.gueter >= U.gueterVoll ? 0 : 1], wert); }
    for (const t of STEUERLISTE) { const w = steuerwerte(t), satz = s.steuern[t]; for (const g of GRUPPENLISTE) an(g, t === 'lohn' ? 'lohnsteuer' : t === 'gewinn' ? 'gewinnsteuer' : 'brotpreis', satz > w.ueblich ? w.hoch : w.tief, steuerlaune(t, satz, g)); }
    for (const k of GESETZLISTE) {
      const { stufen, name } = gesetzwerte(k), w = q.wechsel[k], anteil = w ? Math.min(1, (m - w.seit) / PARLAMENT.anlauf) : 1, jetzt = q.gesetze[k], rest = dankrest(p, s, k, jetzt);
      for (const g of GRUPPENLISTE) an(g, 'gesetz', `${name}: ${stufen[jetzt].name}`, (w ? lob(stufen[w.von], g, dankrest(p, s, k, w.von)) * (1 - anteil) : 0) + lob(stufen[jetzt], g, rest) * anteil, { name });
    }
    for (const { w, stand } of wuensche) alle(w.thema, w.grund, w.wert, stand.wert * stand.gilt * wartet, { name: w.name });
    alle('muede', MUEDE.grund, gleich, -muede);
    alle('unbezahlt', 'Gesetze ohne Geld', gleich, -(1 - q.bezahlt) * U.unbezahlt);
    if (p.krieg && s.nr === SPIELER) for (const x of kriegsgruende(p, b.name)) alle(x.thema, x.text, gleich, x.wert);
    for (const x of s.nachwirkung) if (giltJetzt(x, m)) for (const g of GRUPPENLISTE) an(g, x.werk ? 'werk' : 'ereignis', x.werk ? x.text : aktengrund(x.text), x.stimmung[g] ?? 0, { name: x.werk ? x.text.split(': ').at(-1)! : x.text });

    // Arbeiter: ein Dach und eine Schicht
    const ohneDach = b.suchende / (leute + b.suchende), ohneArbeit = l.kraefte ? 1 - Math.min(l.kraefte, l.stellen) / l.kraefte : 0;
    an('arbeiter', 'wohnungsnot', 'Wohnungsnot', -Math.min(U.wohnungsnotHoechstens, ohneDach * 100 * U.wohnungsnot), { n: Math.max(1, Math.floor(b.suchende)) });
    if (ohneDach < 0.02) an('arbeiter', 'enge', 'Volle Häuser', -klemme((leute / Math.max(1, l.wohnraum) - U.engAb) * 100 * U.eng, 0, U.engHoechstens));
    an('arbeiter', 'arbeitslos', ohneArbeit > U.arbeitslosAb ? 'Arbeitslosigkeit' : 'Arbeit für alle', ohneArbeit > U.arbeitslosAb ? -(ohneArbeit - U.arbeitslosAb) * 100 * U.arbeitslos : U.arbeitFuerAlle, { n: Math.max(1, l.kraefte - l.stellen) });

    // Bauern: Höfe, Käufer und kurze Wege
    const sollHoefe = bedarfHoefe(b), mehrHoefe = klemme((o.hoefe / sollHoefe - 1) * U.hoefe, -U.hoefe, U.hoefeHoechstens);
    an('bauern', 'hoefe', mehrHoefe < 0 ? 'Zu wenige Höfe' : 'Höfe für alle', mehrHoefe);
    if (o.getreidehoefe) {
      if (!muehlen && !verkauft('getreide')) an('bauern', 'getreide', 'Kein Käufer für das Getreide', U.keinKaeufer);
      else if (s.vorrat.getreide > 15 + hoefe * 8 && !verkauft('getreide')) an('bauern', 'getreide', 'Getreide bleibt liegen', U.liegtHerum);
      else an('bauern', 'getreide', 'Das Getreide wird gekauft', U.absatz);
    }
    if (o.viehhoefe) {
      if (!schlachthoefe && !verkauft('vieh')) an('bauern', 'vieh', 'Kein Käufer für das Vieh', U.keinKaeufer);
      else if (s.vorrat.vieh > 12 + stall * 8 && !verkauft('vieh')) an('bauern', 'vieh', 'Vieh bleibt im Stall', U.liegtHerum);
    }
    if (o.hoefe) an('bauern', 'hofwege', 'Weite Wege zum Lager', -klemme((o.hofwege / o.hoefe - U.hofweg) * U.jeHofweg, 0, U.hofwegHoechstens));

    // Unternehmer: laufende Werke, Leute und Wachstum
    const sollWerke = Math.max(0.6, leute * b.anteile.unternehmer / U.unternehmerJeWerk), mehrWerke = klemme(((o.werke - o.still) / sollWerke - 1) * U.werke, -U.werke, U.werkeHoechstens);
    an('unternehmer', 'werke', mehrWerke < 0 ? 'Zu wenige Werke' : 'Gut laufende Werke', mehrWerke);
    if (o.still) { const [ware] = eintraege(o.fehlt).sort((x, y) => y[1] - x[1])[0]; an('unternehmer', 'werkstoff', `Den Werken fehlt ${WAREN[ware].name}`, U.stillstand * Math.min(1, 0.3 + o.still / o.werke), { ware }); }
    if (l.besetzung < 0.95) for (const g of ['unternehmer', 'bauern'] as const) an(g, 'leute', 'Arbeiter fehlen', -Math.min(U.leuteHoechstens, (1 - l.besetzung) * U.leute) * (g === 'bauern' ? o.hoefe ? 0.6 : 0 : 1));
    if (wuchs !== null) { const wert = klemme((wuchs - U.wachstum) * U.jeWachstum, -U.wachstumHoechstens, U.wachstumHoechstens); an('unternehmer', 'wachstum', wert < 0 ? 'Die Wirtschaft tritt auf der Stelle' : 'Die Wirtschaft wächst', wert); }
    if (streikt(b, m)) an('unternehmer', 'streik', 'Streik im Bezirk', U.streik);
    return liste;
  });
}

/** Das dringendste Problem eines Bezirks als Satz, dazu was hilft und wen es am meisten trifft. null, wenn nichts drückt. */
export interface Problem { thema: Thema; text: string; hilft: string; gruppe: Gruppe }
export function dringendstes(p: Partie, s: Staat, nr: number, alle: Ursachen[]): Problem | null {
  const b = s.bezirke[nr], summe = new Map<Thema, { wert: number; u: Ursache; gruppe: Gruppe }>();
  for (const g of GRUPPENLISTE) for (const u of alle[nr][g]) {
    if (u.wert >= 0) continue;
    const wert = u.wert * b.anteile[g], bisher = summe.get(u.thema);
    summe.set(u.thema, bisher ? { wert: bisher.wert + wert, u: u.wert < bisher.u.wert ? u : bisher.u, gruppe: u.wert < bisher.u.wert ? g : bisher.gruppe } : { wert, u, gruppe: g });
  }
  const [schlimm] = [...summe.values()].sort((x, y) => x.wert - y.wert);
  if (!schlimm || schlimm.wert > -STIMMUNG.problemAb) return null;
  const { u, gruppe } = schlimm, w: Themenwerte = THEMEN[u.thema], werte = { ...bezirksworte(b.name), n: u.n, ware: u.ware && WAREN[u.ware].name, gesetz: u.name, titel: u.name };
  return { thema: u.thema, text: fuelle(u.n === 1 && w.eins ? w.eins : w.satz, werte), hilft: wasHilft(p, s, u.thema, fuelle(w.hilft, werte)), gruppe };
}

/* ---------- Zusammenfassen ---------- */

const schnitt = (anteile: Anteile, wert: Record<Gruppe, number>): number => GRUPPENLISTE.reduce((n, g) => n + anteile[g] * wert[g], 0);
/** Anteil einer Gruppe am ganzen Volk, nach Einwohnern gewichtet */
export const landesanteil = (s: Staat, g: Gruppe): number => { const alle = s.bezirke.reduce((n, b) => n + b.einwohner, 0); return alle ? s.bezirke.reduce((n, b) => n + b.einwohner * b.anteile[g], 0) / alle : s.bezirke[0].anteile[g]; };

/** Einzige Stelle, an der aus den Bezirken Landeswerte werden: gewichtet nach den Menschen, die dahinterstehen. */
export function fasseZusammen(s: Staat): void {
  const q = s.politik, leute = (b: Bezirk) => Math.max(b.einwohner, 1e-6), alle = s.bezirke.reduce((n, b) => n + leute(b), 0);
  for (const b of s.bezirke) b.zustimmung = schnitt(b.anteile, b.stimmung);
  for (const g of GRUPPENLISTE) {
    const gewicht = s.bezirke.map(b => leute(b) * b.anteile[g]), summe = gewicht.reduce((n, x) => n + x, 0) || 1, gruende = new Map<string, number>();
    q.stimmung[g] = s.bezirke.reduce((n, b, i) => n + b.stimmung[g] * gewicht[i], 0) / summe;
    s.bezirke.forEach((b, i) => { for (const [text, wert] of b.gruende[g]) gruende.set(text, (gruende.get(text) ?? 0) + wert * gewicht[i] / summe); });
    q.gruende[g] = sichtbar([...gruende]);
  }
  q.zustimmung = s.bezirke.reduce((n, b) => n + b.zustimmung * leute(b), 0) / alle;
}
/** Das Wichtigste zuerst. Kleinigkeiten zeigt das Büro nicht. */
const sichtbar = (gruende: Grund[]): Grund[] => gruende.filter(([, w]) => Math.abs(w) >= STIMMUNG.sichtbarAb).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));

/** Eine Ursache in Punkten Zustimmung des ganzen Landes, gewichtet nach Gruppen und Bezirken. `bezirk`: wo sie am meisten ausmacht */
export interface Landesgrund { text: string; zahl: number; thema: Thema; hilft: string; bezirk: number }
/**
 * Woraus die Zustimmung heute besteht: Grundvertrauen, alle Ursachen samt Nachhall und der Rest, der sich erst mit den Monaten durchspricht.
 * Alles zusammen ergibt genau die Zustimmung. Warum-Karte, Beraterin und Wahlabend lesen hier dieselben Zahlen.
 */
export function landesgruende(p: Partie, s: Staat, alle = ursachen(p, s)): { grundwert: number; gruende: Landesgrund[]; unterwegs: number } {
  const leute = Math.max(1, s.bezirke.reduce((n, b) => n + b.einwohner, 0)), summe = new Map<string, Landesgrund & { je: number[]; vorwurf: boolean }>();
  s.bezirke.forEach((b, i) => {
    const plus = (text: string, zahl: number, thema: Thema, hilft: string, vorwurf = false) => {
      let x = summe.get(text);
      if (!x) summe.set(text, x = { text, zahl: 0, thema, hilft, bezirk: i, je: s.bezirke.map(() => 0), vorwurf });
      x.zahl += zahl; x.je[i] += zahl;
    };
    for (const g of GRUPPENLISTE) {
      const teil = b.anteile[g] * b.einwohner / leute;
      for (const u of alle[i][g]) plus(u.text, u.wert * teil, u.thema, fuelle(THEMEN[u.thema].hilft, { ware: u.ware && WAREN[u.ware].name }));
      for (const x of b.nachhall) if (x.wert[g]) { const { thema = 'ereignis' } = x; plus(x.text, x.wert[g]! * teil, thema, fuelle(THEMEN[thema].hilft, { ware: 'Rohstoffe' }), x.gegner === 'vorwurf'); }
    }
  });
  const gruende = [...summe.values()].map(({ je: eigen, vorwurf, ...x }): Landesgrund => {
    // Ein Vorwurf hallt im ganzen Land nach. Zu beheben ist er dort, wo das Problem selbst am schwersten wiegt.
    const teile = vorwurf ? [...summe.values()].filter(y => !y.vorwurf && y.thema === x.thema).sort((a, b) => a.zahl - b.zahl)[0]?.je ?? eigen : eigen;
    const bezirk = teile.reduce((a, n, i) => Math.abs(n) > Math.abs(teile[a]) ? i : a, 0);
    // „Dort Betriebe bauen“ hilft nur, wenn davor steht, wo. Gibt es nur einen Bezirk, fällt das „Dort“ weg.
    const hilft = wasHilft(p, s, x.thema, !x.hilft.startsWith('Dort ') ? x.hilft : s.bezirke.length > 1 ? `Vor allem ${imBezirk(s.bezirke[bezirk].name)}. ${x.hilft}` : x.hilft['Dort '.length].toUpperCase() + x.hilft.slice('Dort '.length + 1));
    return { ...x, bezirk, hilft };
  }).sort((a, b) => Math.abs(b.zahl) - Math.abs(a.zahl));
  return { grundwert: STIMMUNG.grundwert, gruende, unterwegs: s.politik.zustimmung - STIMMUNG.grundwert - gruende.reduce((n, x) => n + x.zahl, 0) };
}

/* ---------- Einmalige Anlässe ---------- */

/** Was von einem Anlass wirklich ankommt. Unter Aufsicht des Staates spricht sich Ärger langsamer herum. */
export const kommtAn = (s: Staat, wert: number): number => wert < 0 ? wert * (1 - (gesetzwerte('presse').stufen[s.politik.gesetze.presse].daempft ?? 0)) : wert;

/**
 * Hebt oder senkt die Stimmung sofort. Die Wirkung steht als eigener Grund im Büro und verklingt von Monat zu Monat.
 * `bezirke` ohne Angabe: das ganze Land.
 */
export function stoss(s: Staat, text: string, wert: number | Partial<Record<Gruppe, number>>, bezirke: readonly number[] = s.bezirke.map((_, i) => i), antwort = false): void {
  for (const i of bezirke) {
    const b = s.bezirke[i];
    for (const g of GRUPPENLISTE) {
      const um = kommtAn(s, typeof wert === 'number' ? wert : wert[g] ?? 0);
      if (!um) continue;
      let n = b.nachhall.find(x => x.text === text);
      if (!n) b.nachhall.push(n = antwort ? { text, wert: {}, antwort } : { text, wert: {} });
      const neu = klemme(b.stimmung[g] + um, 0, 100);
      n.wert[g] = (n.wert[g] ?? 0) + neu - b.stimmung[g];
      b.stimmung[g] = neu;
      b.gruende[g] = sichtbar([...b.gruende[g].filter(([t]) => t !== text), [text, n.wert[g]!]]);
    }
  }
  fasseZusammen(s);
}

/** Setzt einen Nachhall genau auf diesen Wert. Die Stimmung bewegt sich nur um den Unterschied und nie durch ihn unter `boden`. Danach gehört ein `fasseZusammen`. */
export function setzeNachhall(s: Staat, nr: number, text: string, wert: Partial<Record<Gruppe, number>>, mehr: Pick<Nachhall, 'gegner' | 'thema'> = {}, boden = 0): void {
  const b = s.bezirke[nr];
  let n = b.nachhall.find(x => x.text === text);
  if (!n) b.nachhall.push(n = { text, wert: {}, ...mehr });
  for (const g of GRUPPENLISTE) {
    const alt = n.wert[g] ?? 0, um = (wert[g] ?? 0) - alt, vor = b.stimmung[g];
    if (!um) continue;
    const neu = um < 0 ? Math.max(Math.min(boden, vor), vor + um) : Math.min(100, vor + um), jetzt = alt + neu - vor;
    if (Math.abs(jetzt) < 1e-9) delete n.wert[g]; else n.wert[g] = jetzt;
    b.stimmung[g] = neu;
    b.gruende[g] = sichtbar([...b.gruende[g].filter(([t]) => t !== text), ...(n.wert[g] ? [[text, n.wert[g]!] as Grund] : [])]);
  }
  if (!GRUPPENLISTE.some(g => n!.wert[g])) b.nachhall = b.nachhall.filter(x => x !== n);
}

/* ---------- Monatswechsel ---------- */

/** Alle Gruppen folgen langsam ihren Ursachen, ziehen sich gegenseitig mit und spüren die Bewegung im Land. */
export function fuehle(p: Partie, s: Staat, alle = ursachen(p, s)): void {
  const q = s.politik, vorher = q.verlauf[q.verlauf.length - 1], welle = klemme((q.zustimmung - vorher) * STIMMUNG.schwung, -3, 3);
  s.bezirke.forEach((b, i) => {
    const mittel = b.vormonat = b.zustimmung;
    // Stimmung ist Grundstimmung plus Nachhall. Nur die Grundstimmung folgt den Ursachen, der Nachhall verklingt für sich.
    const halle = (g: Gruppe) => b.nachhall.reduce((n, x) => n + (x.wert[g] ?? 0), 0), alt = je(GRUPPENLISTE, halle);
    for (const x of b.nachhall) if (x.gegner !== 'vorwurf') for (const g of GRUPPENLISTE) {
      const jetzt = x.wert[g] ?? 0, w = jetzt * (jetzt > 0 ? STIMMUNG[x.antwort ? 'antwortGut' : 'nachhallGut'] : STIMMUNG[x.antwort ? 'antwortSchlecht' : 'nachhallSchlecht']);
      if (Math.abs(w) >= 0.4) x.wert[g] = w; else delete x.wert[g];
    }
    b.nachhall = b.nachhall.filter(x => GRUPPENLISTE.some(g => x.wert[g]));
    for (const g of GRUPPENLISTE) {
      const ziel = STIMMUNG.grundwert + alle[i][g].reduce((n, u) => n + u.wert, 0), grund = b.stimmung[g] - alt[g];
      b.stimmung[g] = klemme(grund + (ziel - grund) * STIMMUNG.folge + (mittel - b.stimmung[g]) * STIMMUNG.ansteckung + welle + halle(g), 0, 100);
      b.gruende[g] = sichtbar([...alle[i][g].map((u): Grund => [u.text, u.wert]), ...b.nachhall.filter(x => x.wert[g]).map((x): Grund => [x.text, x.wert[g]!])]);
    }
    b.aufbau = b.aufbau * STIMMUNG.aufbau < 0.05 ? 0 : b.aufbau * STIMMUNG.aufbau;
  });
  fasseZusammen(s);
  q.verlauf.push(q.zustimmung);
  if (q.verlauf.length > 60) q.verlauf.shift();
}

/* ---------- Streik ---------- */

export const streikt = (b: Bezirk, m: number): boolean => !!b.streik && m >= b.streik.ab && m < b.streik.bis;
/** Arbeitstempo in einem Bezirk, in dem vielleicht gestreikt wird */
export const streiktempo = (b: Bezirk, m: number, art: 'hof' | 'industrie' | 'andere'): number =>
  streikt(b, m) ? STREIK[b.streik!.gruppe === 'bauern' ? 'bauern' : 'arbeiter'][art] : 1;
