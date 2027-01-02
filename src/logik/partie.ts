import { EREIGNISREGEL, WELTLAGE_REGEL } from '../werte/ereignisse';
import { GRUNDPREIS, NUR_WELTMARKT } from '../werte/handel';
import { BRIEFREGEL } from '../werte/leserbriefe';
import { SPIELER } from '../werte/staaten';
import { WARENLISTE } from '../werte/waren';
import { landwerte, MUSTER, OFFEN, REGIONEN, STAERKENLISTE, STAERKEREGEL, ZEICHEN, type Offen } from '../werte/welt';
import { WESTDEUTSCHLAND_1950 } from '../werte/szenarien';
import { START } from '../werte/wirtschaft';
import { baue, raeumeStadt, reisseAb, setzeGebaeude } from './bauen';
import { baustelleSchritt, betriebSchritt } from './betriebe';
import { FELDER } from './felder';
import { verteileGebiet } from './gebiet';
import { duelliere, streiche, vorDemAuszaehlen } from './gegner';
import { erzeugeKarte } from './karte';
import { botMonat } from './bots';
import { bestand, notiere } from './chronik';
import { entscheide, ereignisMonat } from './ereignisse';
import { antworte, ausgangswert, bieteVertrag, handelsmonat, kuendige, setzeRegel, weltstaaten } from './handel';
import { neueSteuern, setzeSteuer } from './haushalt';
import { amtszeitMonat, beginneWerk, halteWerkAn, weiheEin } from './amtszeit';
import { aktenMonat, fristMonat, fuersprache, verteileAkte } from './akten';
import { aufgabenMonat, gibAuftrag } from './auftraege';
import { beantworteMinister, behalteStadt, entlasse, ernenne, kabinettWoche, redeMit, regleStaedte, setzeAbgabe, setzeRichtlinie } from './kabinett';
import { merkeBefehl, wegVon } from './treue';
import { tempoVon } from './kennzahlen';
import { kernbau, kernMonat, neuerKern } from './kern';
import { baueInnenstadt, innenstadtMonat } from './innenstadt';
import { beantworte, briefMonat } from './leserbriefe';
import { melde } from './meldungen';
import { traegerSchritt } from './traeger';
import { halteRede, neuePolitik, politikMonat, sageZu, stelleAntrag, versprich, zieheZurueck } from './politik';
import { kraftMonat, rangMonat, waehleZiel, zielMonat } from './rang';
import { hauptstadt, neueRegion, projekteMonat, regionenMonat, starteProjekt } from './regionen';
import { routen } from './routen';
import { erlasse, schnapsMonat } from './schnapsideen';
import { befiehlKrieg, kriegMonat, kriegskasse, kriegstag } from './streit';
import { gruendungsMonat, vereinMonat } from './vereine';
import { neuerBezirk } from './stimmung';
import { ladeKarte, richteEin } from './szenario';
import { heizeKraftwerke } from './strom';
import type { Aktion, Bezirk, Ergebnis, Partie, Profil, Staat, Umfang } from './typen';
import { radioMonat } from './verzierung';
import { monatswechsel, neuesBuch, zehre } from './volk';
import { besuche, wahltag } from './wahl';
import { halteWehrAn, stelleArmeeAuf } from './wehr';
import { weltlageMonat } from './weltlage';
import { weltmarktMonat } from './weltmarkt';
import { monat, schritteProMonat } from './zeit';
import { ZIELREGEL } from '../werte/ziele';

export const VERSION = 10;

/** Unverändertes Profil eines Staates, wie es in der Weltliste steht */
export function profilVon(land: Offen): Profil {
  const { name, farbe, flagge, fuehrung, staerken } = landwerte(land);
  return { land, name, farbe, flagge: { ...flagge, farben: [...flagge.farben] }, fuehrung, staerken: { ...staerken! } };
}

/** Prüft ein selbst gestaltetes Profil. Grund, aus dem es nicht geht, oder null */
export function profilProblem(x: Profil): string | null {
  if (!OFFEN.includes(x.land)) return 'Diesen Staat kannst du noch nicht führen.';
  if (!x.name.trim()) return 'Dein Staat braucht einen Namen.';
  if (x.name.trim().length > 18) return 'Der Name ist zu lang. Höchstens 18 Zeichen.';
  if (OFFEN.some(l => l !== x.land && landwerte(l).name.toLowerCase() === x.name.trim().toLowerCase())) return 'So heißt schon ein anderer Staat.';
  if (!MUSTER[x.flagge.muster] || !ZEICHEN[x.flagge.zeichen] || x.flagge.farben.length !== 3 || [x.farbe, ...x.flagge.farben, ...(x.flagge.ton === undefined ? [] : [x.flagge.ton])].some(f => !/^#[0-9a-f]{6}$/i.test(f))) return 'Diese Flagge ist ungültig.';
  const stufen = STAERKENLISTE.map(k => x.staerken[k]);
  if (stufen.some(n => !Number.isInteger(n) || n < 0 || n > STAERKEREGEL.hoechstens)) return 'Diese Stärken sind ungültig.';
  const summe = stufen.reduce((a, b) => a + b, 0);
  return summe > STAERKEREGEL.punkte ? `Du hast ${summe - STAERKEREGEL.punkte} Punkte zu viel verteilt.` : null;
}

/** Bezirk mit der ersten Bevölkerung. In `europa` hat jeder Staat genau einen: die Region rund um seine Hauptstadt. */
const heimatbezirk = (land: Offen): Bezirk => neuerBezirk(REGIONEN.find(r => r.land === land)!.name, START.einwohner);

function neuerStaat(nr: number, sitz: number, profil: Profil, umfang: Umfang): Staat {
  return {
    nr, sitz, geld: START.geld, vorrat: { ...START.vorrat }, einwohner: START.einwohner, bezirke: [heimatbezirk(profil.land)], hunger: 0, kaelte: 0, schon: { nahrung: 0, kohle: 0 }, gewarnt: {}, buch: neuesBuch(), vormonat: neuesBuch(), politik: neuePolitik(), steuern: neueSteuern(), steuerAb: { lohn: 0, gewinn: 0, verbrauch: 0 },
    profil, kern: sitz ? null : neuerKern(), regeln: {}, regelSeit: {}, ansehen: 0, kraft: 0, verlauf: [], rang: 0, ziel: null, zielAb: umfang === 'land' ? ZIELREGEL.abLand : ZIELREGEL.ab, zielZuletzt: null, zaehler: { ausfuhr: 0, gueter: 0, stufen: 0, geraeumt: 0 },
    ereignis: null, naht: null, ereignisAb: EREIGNISREGEL[umfang].erstes + nr % 5, reife: {}, nachspiel: [], nachwirkung: [], gedaechtnis: {}, brief: null, briefAb: BRIEFREGEL.erster + nr, sonder: [], brennstoff: 1, plan: null, taten: [], angebotAb: 12 + nr * 2, hilfe: {},
  };
}

/** Neue Partie. `land` ist Westdeutschland 1950 auf der echten Karte, `europa` der Testlauf mit acht Staaten auf erzeugter Karte. */
export function neuePartie(startwert: number, profil: Profil = profilVon('westdeutschland'), umfang: Umfang = 'europa'): Partie {
  const nullen = () => new Array<number>(FELDER).fill(0);
  const wert = startwert | 0;
  const p: Partie = {
    version: VERSION, umfang, startwert: wert, zufall: wert, takt: 0, nummer: 0, kartenstand: 0,
    gelaende: nullen(), rohstoff: nullen(), bezirk: nullen(), besitz: new Array<number>(FELDER).fill(-1), bebaut: nullen(), weg: nullen(), strasse: [],
    staaten: [], gebaeude: {}, traeger: {}, meldungen: [], ende: null, frei: false,
    regionen: [], markt: Object.fromEntries(WARENLISTE.map(w => [w, { preis: GRUNDPREIS[w], vorher: GRUNDPREIS[w], angebot: 0, nachfrage: 0, verlauf: [GRUNDPREIS[w]] }])) as Partie['markt'],
    stroeme: [], beziehungen: [], vertraege: [], angebote: [], weltlage: null, weltlageAb: WELTLAGE_REGEL.erste, rekorde: {}, chronik: [], anfang: { monat: 0, truemmer: 0, ruinen: [], wohnungen: [], einwohner: 0, suchende: 0, nahrung: 0, kohle: 0, gueter: 0, strom: 0, zustimmung: 0 },
  };
  const land = umfang === 'land', feld = land ? ladeKarte(p) : erzeugeKarte(p);
  const sitz = setzeGebaeude(p, SPIELER, 'sitz', feld);
  p.staaten.push(neuerStaat(SPIELER, sitz.nr, JSON.parse(JSON.stringify({ ...profil, name: profil.name.trim() })), umfang));
  if (land) richteEin(p, p.staaten[SPIELER]); else belebeEuropa(p, profil.land);
  verteileGebiet(p);
  p.anfang = bestand(p, p.staaten[SPIELER]);
  notiere(p, p.staaten[SPIELER], land ? 'Dein erster Tag im Amt. Viele Städte liegen noch in Trümmern.' : `${p.staaten[SPIELER].profil.name} ist gegründet.`, 'wende');
  melde(p, SPIELER, land ? WESTDEUTSCHLAND_1950.meldung : `${p.staaten[SPIELER].profil.name} ist gegründet. Holz und Nahrung zuerst, dann der Rest.`, 'info', feld);
  return p;
}

/** Die anderen sieben Staaten, alle Regionen und ihre Beziehungen */
function belebeEuropa(p: Partie, eigenes: Offen): void {
  for (const land of OFFEN) if (land !== eigenes) p.staaten.push(neuerStaat(p.staaten.length, 0, profilVon(land), 'europa'));
  const staedte = p.staaten.map(hauptstadt);
  p.regionen = REGIONEN.map((r, i) => neueRegion(p.staaten.findIndex(s => s.profil.land === r.land), staedte.includes(i)));
  p.beziehungen = new Array<number>(OFFEN.length * OFFEN.length).fill(0);
  for (let a = 0; a < OFFEN.length; a++) for (let b = 0; b < OFFEN.length; b++) if (a !== b) p.beziehungen[a * OFFEN.length + b] = ausgangswert(p, a, b);
  // Die Seewege der Welt werden einmal gerechnet. Hier stört das niemanden, mitten im Spiel würde es ruckeln.
  routen(p);
}

/** Was andere Staaten oder Regionen braucht, geht in `land` nicht. Der Grund steht als Satz dabei. */
const NICHT_IN_LAND: Partial<Record<Aktion['art'], string>> = {
  vertrag: NUR_WELTMARKT, antworte: NUR_WELTMARKT, kuendige: NUR_WELTMARKT, projekt: 'Hier baust du selbst auf der Karte.', kernbau: 'Hier baust du selbst auf der Karte.',
};

const NACH_DEM_SIEG = 'Das gibt es nur, wenn du Westdeutschland allein regierst.';
const NUR_ALLEIN = 'Ein Kabinett gibt es nur, wenn du Westdeutschland allein regierst.';
const NICHT_IN_EUROPA: Partial<Record<Aktion['art'], string>> = { grosswerk: NACH_DEM_SIEG, werkHalt: NACH_DEM_SIEG, einweihung: NACH_DEM_SIEG, armee: NACH_DEM_SIEG, wehrHalt: NACH_DEM_SIEG, ernenne: NUR_ALLEIN, entlasse: NUR_ALLEIN, abgabe: NUR_ALLEIN, richtlinie: NUR_ALLEIN, auftrag: NUR_ALLEIN, ministerfrage: NUR_ALLEIN, akte: NUR_ALLEIN, stadtfrage: NUR_ALLEIN, stadtvorbehalt: NUR_ALLEIN, mitreden: NUR_ALLEIN, krieg: 'Diesen Krieg gibt es nur, wenn du Westdeutschland allein regierst.' };

/** Einziger Weg, auf dem Spieler und Bots die Partie verändern. `grund` steht als Begründung auf einem Vertragsangebot. */
export function fuehreAus(p: Partie, staat: number, aktion: Aktion, grund?: string): Ergebnis {
  const s = p.staaten[staat], akte = s.ereignis, antrag = s.politik.antrag?.gesetz, fuer = s.kabinett && akte ? fuersprache(s) : { tagt: false, liste: [] }, weg = s.kabinett && wegVon(s, aktion), e = befolge(p, staat, aktion, grund);
  if (e.ok) {
    if (s.kabinett) merkeBefehl(p, s, aktion, akte, fuer, antrag, weg);
    streiche(p, s);
  }
  return e;
}
/** So arbeitet ein Minister: dieselben Befehle, Kosten und Ablehnungen, nur merkt sich niemand, dass du es warst. */
const fuerMinister = (p: Partie, staat: number) => (a: Aktion): Ergebnis => { const e = befolge(p, staat, a); if (e.ok) streiche(p, p.staaten[staat]); return e; };

function befolge(p: Partie, staat: number, aktion: Aktion, grund?: string): Ergebnis {
  const s = p.staaten[staat], nein = (p.umfang === 'land' ? NICHT_IN_LAND : NICHT_IN_EUROPA)[aktion.art];
  if (nein) return { ok: false, grund: nein };
  switch (aktion.art) {
    case 'bauen': return baue(p, staat, aktion.typ, aktion.feld);
    case 'abreissen': return reisseAb(p, staat, aktion.gebaeude);
    case 'raeumeStadt': return raeumeStadt(p, staat, aktion.gebaeude);
    case 'antrag': return stelleAntrag(p, s, aktion.gesetz, aktion.stufe);
    case 'zurueckziehen': return zieheZurueck(p, s);
    case 'zusage': return sageZu(p, s, aktion.partei);
    case 'rede': return halteRede(p, s);
    case 'versprechen': return versprich(p, s, aktion.was);
    case 'steuer': return setzeSteuer(p, s, aktion.was, aktion.satz);
    case 'besuch': return besuche(p, s, aktion.bezirk);
    case 'kernbau': return kernbau(p, s, aktion.typ);
    case 'projekt': return starteProjekt(p, s, aktion.region, aktion.was);
    case 'handelsregel': return setzeRegel(p, s, aktion.ware, aktion.regel);
    case 'vertrag': return bieteVertrag(p, s, aktion, grund);
    case 'antworte': return antworte(p, s, aktion.angebot, aktion.ja);
    case 'kuendige': return kuendige(p, s, aktion.vertrag);
    case 'staatsziel': return waehleZiel(p, s, aktion.was);
    case 'entscheide': return entscheide(p, s, aktion.wahl);
    case 'leserbrief': return beantworte(s, aktion.antwort);
    case 'schnapsidee': return erlasse(p, s, aktion.was);
    case 'innenstadt': return baueInnenstadt(p, s, aktion.stadt, aktion.stil);
    case 'duell': return duelliere(p, s, aktion.runde, aktion.antwort);
    case 'ernenne': return ernenne(p, s, aktion.amt, aktion.wer);
    case 'entlasse': return entlasse(p, s, aktion.amt);
    case 'abgabe': return setzeAbgabe(s, aktion.amt, aktion.wie);
    case 'richtlinie': return setzeRichtlinie(s, aktion.amt, aktion.was, aktion.an);
    case 'auftrag': return gibAuftrag(p, s, aktion.amt, aktion.was, aktion.bezirk);
    case 'ministerfrage': return beantworteMinister(p, s, aktion.amt, aktion.ja, fuerMinister(p, staat));
    case 'akte': return verteileAkte(p, s, aktion.an);
    case 'stadtfrage': return regleStaedte(s, aktion.stil);
    case 'stadtvorbehalt': return behalteStadt(s, aktion.stadt, aktion.an);
    case 'mitreden': return redeMit(s, aktion.wie);
    case 'grosswerk': return beginneWerk(p, s, aktion.was);
    case 'werkHalt': return halteWerkAn(p, s, aktion.an);
    case 'einweihung': return weiheEin(p, s, aktion.redner);
    case 'armee': return stelleArmeeAuf(p, s, aktion.form);
    case 'wehrHalt': return halteWehrAn(s, aktion.an);
    case 'krieg': return befiehlKrieg(p, aktion.befehl);
  }
}

/** Rechnet die Partie um einen festen Schritt weiter. */
export function schritt(p: Partie): void {
  if (p.ende) return;
  if (p.umfang === 'land') zehre(p, p.staaten[SPIELER]);
  p.takt++;
  // Nur Staaten mit Karte arbeiten Schritt für Schritt, die übrigen rechnen einmal im Monat.
  const tempo = p.staaten.map(s => s.kern ? null : tempoVon(p, s.nr));
  for (const g of Object.values(p.gebaeude)) {
    if (g.bau) baustelleSchritt(p, g); else betriebSchritt(p, g, tempo[g.staat]!(g.typ, g));
  }
  for (const t of Object.values(p.traeger)) traegerSchritt(p, t);
  if (p.krieg) kriegstag(p);
  const jeMonat = schritteProMonat(p), imMonat = p.takt % jeMonat;
  if (imMonat === 0) monatEnde(p); else if (imMonat % (jeMonat / 4) === 0) streiche(p, p.staaten[SPIELER]);
  // Einen Schritt nach dem Viertel, damit das Nachdenken nie auf den Monatswechsel fällt.
  if (p.umfang === 'land' && p.staaten[SPIELER].kabinett && imMonat % (jeMonat / 4) === 1) kabinettWoche(p, p.staaten[SPIELER], Math.floor(imMonat / (jeMonat / 4)), fuerMinister(p, SPIELER));
  // Die Bots denken nacheinander nach, damit kein einzelner Schritt lange dauert.
  const denker = p.staaten[imMonat / 4];
  if (denker?.kern) botMonat(p, denker, (a, grund) => fuehreAus(p, denker.nr, a, grund));
}

/** Reihenfolge aus docs/REGELN.md, Abschnitt 2 */
function monatEnde(p: Partie): void {
  const welt = weltstaaten(p);
  for (const s of welt) {
    projekteMonat(p, s);
    heizeKraftwerke(p, s.nr);
    if (s.kern) kernMonat(p, s);
    regionenMonat(p, s);
  }
  weltlageMonat(p, welt);
  const allein = p.umfang === 'land';
  if (allein) { innenstadtMonat(p); weltmarktMonat(p); } else handelsmonat(p);
  for (const s of p.staaten) {
    if (monat(p) === s.politik.wahl) vorDemAuszaehlen(p, s);
    if (allein) kriegMonat(p, s);
    const urnen = wahltag(p, s);
    politikMonat(p, s, monatswechsel(p, s), urnen);
  }
  if (allein) kriegskasse(p, p.staaten[SPIELER]);
  for (const s of welt) { kraftMonat(s); schnapsMonat(p, s); vereinMonat(p, s); amtszeitMonat(p, s); fristMonat(p, s); ereignisMonat(p, s); aktenMonat(p, s); gruendungsMonat(p, s); briefMonat(p, s); zielMonat(p, s); aufgabenMonat(p, s); radioMonat(p, s); }
  // Allein auf der Karte gibt es niemanden zu überholen.
  if (!allein) rangMonat(p);
}
