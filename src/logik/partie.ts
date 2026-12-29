import { EREIGNISREGEL, WELTLAGE_REGEL } from '../werte/ereignisse';
import { GRUNDPREIS } from '../werte/handel';
import { SPIELER } from '../werte/staaten';
import { WARENLISTE } from '../werte/waren';
import { landwerte, MUSTER, OFFEN, REGIONEN, STAERKENLISTE, STAERKEREGEL, ZEICHEN, type Offen } from '../werte/welt';
import { START } from '../werte/wirtschaft';
import { baue, reisseAb, setzeGebaeude } from './bauen';
import { baustelleSchritt, betriebSchritt } from './betriebe';
import { FELDER } from './felder';
import { verteileGebiet } from './gebiet';
import { erzeugeKarte } from './karte';
import { botMonat } from './bots';
import { entscheide, ereignisMonat } from './ereignisse';
import { antworte, ausgangswert, bieteVertrag, handelsmonat, kuendige, setzeRegel, weltlageMonat, weltstaaten } from './handel';
import { neueSteuern, setzeSteuer } from './haushalt';
import { SCHRITTE_PRO_MONAT, tempoVon } from './kennzahlen';
import { kernbau, kernMonat, neuerKern } from './kern';
import { melde } from './meldungen';
import { traegerSchritt } from './traeger';
import { halteRede, neuePolitik, politikMonat, sageZu, stelleAntrag, versprich, zieheZurueck } from './politik';
import { kraftMonat, rangMonat, waehleZiel, zielMonat } from './rang';
import { hauptstadt, neueRegion, projekteMonat, regionenMonat, starteProjekt } from './regionen';
import { routen } from './routen';
import { neuerBezirk } from './stimmung';
import { heizeKraftwerke } from './strom';
import type { Aktion, Bezirk, Ergebnis, Partie, Profil, Staat, Umfang } from './typen';
import { monatswechsel, neuesBuch } from './volk';
import { besuche } from './wahl';
import { ZIELREGEL } from '../werte/ziele';

export const VERSION = 6;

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

function neuerStaat(nr: number, sitz: number, profil: Profil): Staat {
  return {
    nr, sitz, geld: START.geld, vorrat: { ...START.vorrat }, einwohner: START.einwohner, bezirke: [heimatbezirk(profil.land)], hunger: 0, kaelte: 0, gewarnt: {}, buch: neuesBuch(), vormonat: neuesBuch(), politik: neuePolitik(), steuern: neueSteuern(), steuerAb: { lohn: 0, gewinn: 0, verbrauch: 0 },
    profil, kern: sitz ? null : neuerKern(), regeln: {}, ansehen: 0, kraft: 0, verlauf: [], rang: 0, ziel: null, zielAb: ZIELREGEL.ab, zaehler: { ausfuhr: 0, gueter: 0, stufen: 0, geraeumt: 0 },
    ereignis: null, ereignisAb: EREIGNISREGEL.erstes + nr % 5, erlebt: [], sonder: [], brennstoff: 1, plan: null, taten: [], angebotAb: 12 + nr * 2,
  };
}

/**
 * Neue Partie. `europa` ist der Testlauf mit acht Staaten.
 * `land` ist vorerst leer: ein Staat, ein Bezirk, keine Regionen. Städte, echte Karte und sechs Bezirke setzt das Szenario.
 */
export function neuePartie(startwert: number, profil: Profil = profilVon('westdeutschland'), umfang: Umfang = 'europa'): Partie {
  const nullen = () => new Array<number>(FELDER).fill(0);
  const wert = startwert | 0;
  const p: Partie = {
    version: VERSION, umfang, startwert: wert, zufall: wert, takt: 0, nummer: 0, kartenstand: 0,
    gelaende: nullen(), rohstoff: nullen(), bezirk: nullen(), besitz: new Array<number>(FELDER).fill(-1), bebaut: nullen(), weg: nullen(),
    staaten: [], gebaeude: {}, traeger: {}, meldungen: [], ende: null, frei: false,
    regionen: [], markt: Object.fromEntries(WARENLISTE.map(w => [w, { preis: GRUNDPREIS[w], vorher: GRUNDPREIS[w], angebot: 0, nachfrage: 0 }])) as Partie['markt'],
    stroeme: [], beziehungen: [], vertraege: [], angebote: [], weltlage: null, weltlageAb: WELTLAGE_REGEL.erste, rekorde: {},
  };
  const feld = erzeugeKarte(p);
  const sitz = setzeGebaeude(p, SPIELER, 'sitz', feld);
  p.staaten.push(neuerStaat(SPIELER, sitz.nr, JSON.parse(JSON.stringify({ ...profil, name: profil.name.trim() }))));
  if (umfang === 'europa') belebeEuropa(p, profil.land);
  verteileGebiet(p);
  melde(p, SPIELER, `${p.staaten[SPIELER].profil.name} ist gegründet. Holz und Brot zuerst, dann der Rest.`, 'info', feld);
  return p;
}

/** Die anderen sieben Staaten, alle Regionen und ihre Beziehungen */
function belebeEuropa(p: Partie, eigenes: Offen): void {
  for (const land of OFFEN) if (land !== eigenes) p.staaten.push(neuerStaat(p.staaten.length, 0, profilVon(land)));
  const staedte = p.staaten.map(hauptstadt);
  p.regionen = REGIONEN.map((r, i) => neueRegion(p.staaten.findIndex(s => s.profil.land === r.land), staedte.includes(i)));
  p.beziehungen = new Array<number>(OFFEN.length * OFFEN.length).fill(0);
  for (let a = 0; a < OFFEN.length; a++) for (let b = 0; b < OFFEN.length; b++) if (a !== b) p.beziehungen[a * OFFEN.length + b] = ausgangswert(p, a, b);
  // Die Seewege der Welt werden einmal gerechnet. Hier stört das niemanden, mitten im Spiel würde es ruckeln.
  routen(p);
}

/** Einziger Weg, auf dem Spieler und Bots die Partie verändern. `grund` steht als Begründung auf einem Vertragsangebot. */
export function fuehreAus(p: Partie, staat: number, aktion: Aktion, grund?: string): Ergebnis {
  const s = p.staaten[staat];
  switch (aktion.art) {
    case 'bauen': return baue(p, staat, aktion.typ, aktion.feld);
    case 'abreissen': return reisseAb(p, staat, aktion.gebaeude);
    case 'antrag': return stelleAntrag(p, s, aktion.gesetz, aktion.stufe);
    case 'zurueckziehen': return zieheZurueck(p, s);
    case 'zusage': return sageZu(p, s, aktion.partei);
    case 'rede': return halteRede(p, s);
    case 'versprechen': return versprich(p, s, aktion.was);
    case 'steuer': return setzeSteuer(p, s, aktion.was, aktion.satz);
    case 'besuch': return besuche(p, s, aktion.bezirk);
    case 'kernbau': return kernbau(p, s, aktion.typ);
    case 'projekt': return starteProjekt(p, s, aktion.region, aktion.was);
    case 'handelsregel': return setzeRegel(s, aktion.ware, aktion.regel);
    case 'vertrag': return bieteVertrag(p, s, aktion, grund);
    case 'antworte': return antworte(p, s, aktion.angebot, aktion.ja);
    case 'kuendige': return kuendige(p, s, aktion.vertrag);
    case 'staatsziel': return waehleZiel(p, s, aktion.was);
    case 'entscheide': return entscheide(p, s, aktion.wahl);
  }
}

/** Rechnet die Partie um einen festen Schritt weiter. */
export function schritt(p: Partie): void {
  if (p.ende) return;
  p.takt++;
  // Nur Staaten mit Karte arbeiten Schritt für Schritt, die übrigen rechnen einmal im Monat.
  const tempo = p.staaten.map(s => s.kern ? null : tempoVon(p, s.nr));
  for (const g of Object.values(p.gebaeude)) {
    if (g.bau) baustelleSchritt(p, g); else betriebSchritt(p, g, tempo[g.staat]!(g.typ, g));
  }
  for (const t of Object.values(p.traeger)) traegerSchritt(p, t);
  const imMonat = p.takt % SCHRITTE_PRO_MONAT;
  if (imMonat === 0) monatEnde(p);
  // Die Bots denken nacheinander nach, damit kein einzelner Schritt lange dauert.
  const denker = p.staaten[imMonat / 4];
  if (denker?.kern) botMonat(p, denker, (a, grund) => fuehreAus(p, denker.nr, a, grund));
}

/** Reihenfolge aus docs/REGELN.md: Handel, Verbrauch, Steuern, Bevölkerung, Stimmung, Verträge und Gesetze, Ereignisse, Wahl */
function monatEnde(p: Partie): void {
  const welt = weltstaaten(p);
  for (const s of welt) {
    projekteMonat(p, s);
    heizeKraftwerke(p, s.nr);
    if (s.kern) kernMonat(p, s);
    regionenMonat(p, s);
  }
  weltlageMonat(p);
  handelsmonat(p);
  for (const s of p.staaten) politikMonat(p, s, monatswechsel(p, s));
  for (const s of welt) { kraftMonat(s); ereignisMonat(p, s); zielMonat(p, s); }
  rangMonat(p);
}
