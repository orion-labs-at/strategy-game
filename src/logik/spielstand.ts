import { AMTSTHEMEN, REDNERLISTE, WEHR, WEHRFORMEN, WERKE, WERKREGEL, werkwerte } from '../werte/amtszeit';
import { ANZEIGEN } from '../werte/anzeigen';
import { GEBAEUDE } from '../werte/gebaeude';
import { STUFEN, VERKEHR } from '../werte/regionen';
import { ZIELE } from '../werte/ziele';
import { EREIGNISSE, ereigniswerte, WELTLAGEN, type Ereignisart } from '../werte/ereignisse';
import { FIGUREN } from '../werte/figuren';
import { GEGNER, OHNE_FLUNKERN } from '../werte/gegner';
import { GEGNERFIGUREN, istDuellfrage, VORWURFTEXTE } from '../werte/gegnertexte';
import { LAENGSTE_BAUZEIT, STILLISTE } from '../werte/innenstadt';
import { ABGABEN, AMTLISTE, AUFGABEN, BERICHT, KRAFT, MINISTER, MINISTERBEFEHLE, MIT_BEZIRK, MITREDENLISTE, RICHTLINIEN, RICHTLINIENREGEL, TREUE, TREUEGRUENDE, type Amt } from '../werte/kabinett';
import { BRIEFE } from '../werte/leserbriefe';
import { SCHNAPSIDEEN, schnapswerte } from '../werte/schnapsideen';
import { OFFEN, REGIONEN } from '../werte/welt';
import { GESETZE, GESETZLISTE, gesetzwerte, GRUPPEN, GRUPPENLISTE, PARTEILISTE, STREIK, VERSPRECHEN } from '../werte/politik';
import { ANLAESSE } from '../werte/presse';
import { AUSGABENLISTE, STEUERLISTE, STEUERN, steuerwerte } from '../werte/steuern';
import { THEMEN } from '../werte/themen';
import { URTEILE, URTEILSREGEL } from '../werte/urteile';
import { VEREINE, VEREINSREGEL } from '../werte/vereine';
import { WARENLISTE } from '../werte/waren';
import { WOHNEN } from '../werte/wirtschaft';
import { belegteFelder, quadrat, werkstufe } from './amtszeit';
import { FELDER } from './felder';
import { kriegHeil } from './krieg';
import { neuePartie, profilProblem, VERSION } from './partie';
import { STAEDTE } from './szenario';
import type { Amtszeit, Auftrag, Bezirk, Buch, Gebaeude, Gegenlauf, Grosswerk, Minister, Partie, Politik, Staat, Umfang, Urteil, Wehr } from './typen';
import { buendnisVon, gegnerVon, hoehepunktVon } from './vereine';
import { monat } from './zeit';

export const alsText = (p: Partie): string => JSON.stringify(p);

export type Ladeergebnis = { ok: true; partie: Partie } | { ok: false; grund: string };

/** Liest einen Spielstand und prüft ihn, bevor das Spiel damit weiterrechnet. */
export function ausText(text: string): Ladeergebnis {
  let roh: Partie;
  try {
    roh = JSON.parse(text);
  } catch {
    return { ok: false, grund: 'Der Spielstand ist beschädigt und lässt sich nicht lesen.' };
  }
  if (!roh || typeof roh !== 'object') return { ok: false, grund: 'Das ist kein Spielstand.' };
  if (roh.version !== VERSION) return { ok: false, grund: 'Der Spielstand stammt aus einer anderen Version des Spiels.' };
  // Ein kaputter Krieg nimmt nicht die ganze Partie mit. Streit gibt es nur mit eigener Armee.
  if (roh.krieg !== undefined && !(roh.umfang === 'land' && kriegHeil(roh.krieg, monat(roh)) && (!roh.krieg.vorlauf || roh.staaten?.[0]?.wehr))) delete roh.krieg;
  return istHeil(roh) ? { ok: true, partie: roh } : { ok: false, grund: 'Der Spielstand ist unvollständig.' };
}

/** So sieht eine gesunde Partie aus. Je Umfang genügt eine, denn verglichen werden nur Felder und Arten, keine Werte. */
const vorlagen = new Map<Umfang, Partie>();
const vorlage = (p: Partie): Partie => {
  const v = vorlagen.get(p.umfang) ?? JSON.parse(alsText(neuePartie(1, p.staaten[0].profil, p.umfang))) as Partie;
  vorlagen.set(p.umfang, v);
  return v;
};
/** Listen, deren Einträge mal da sind und mal nicht. Ihr Inhalt wird unten einzeln geprüft. */
const WECHSELND = new Set(['gebaeude', 'traeger', 'profil', 'meldungen', 'chronik', 'zeitung']);

const kenntEines = (liste: readonly unknown[], x: unknown): boolean => liste.includes(x);

/** Hat `ist` alles, was `soll` hat, und in derselben Art? So fällt auch ein Feld auf, an das unten niemand gedacht hat. */
function gleicheForm(ist: unknown, soll: unknown): boolean {
  if (ist === undefined) return false;
  if (soll === null) return true;
  if (Array.isArray(soll)) return Array.isArray(ist) && (!soll.length || typeof soll[0] !== 'object' || ist.length > 0 && ist.every(x => gleicheForm(x, soll[0])));
  if (typeof soll !== 'object') return typeof ist === typeof soll;
  return !!ist && typeof ist === 'object' && !Array.isArray(ist) && Object.entries(soll as object).every(([k, x]) => WECHSELND.has(k) && typeof x === 'object' ? !!(ist as Record<string, unknown>)[k] : gleicheForm((ist as Record<string, unknown>)[k], x));
}

function istHeil(p: Partie): boolean {
  const zahl = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
  const weltlage = (nr: unknown) => zahl(nr) && Number.isInteger(nr) && nr >= 0 && nr < WELTLAGEN.length;
  const karte = (a: unknown) => Array.isArray(a) && a.length === FELDER && a.every(zahl);
  const feld = (f: unknown) => zahl(f) && Number.isInteger(f) && f >= 0 && f < FELDER;
  const politikHeil = (q: Politik) => GRUPPENLISTE.every(g => zahl(q.stimmung[g]) && Array.isArray(q.gruende[g])) && PARTEILISTE.every(x => zahl(q.sitze[x]))
    && GESETZLISTE.every(g => !!gesetzwerte(g).stufen[q.gesetze[g]]) && [q.zustimmung, q.wahl, q.bezahlt, q.glaubwuerdig, q.besuchAb, q.gefahr, q.redeAb].every(zahl) && Array.isArray(q.zeitung) && q.zeitung.every(a => Array.isArray(a.texte) && zahl(a.bezirk) && (a.anzeige === undefined || Object.hasOwn(ANZEIGEN, a.anzeige))) && Array.isArray(q.zusagen) && q.verlauf.every(zahl)
    && zahl(q.druck.naechste) && Array.isArray(q.druck.themen) && !!q.druck.zaehler && (!q.versprechen || zahl(q.versprechen.stand)) && (q.wahlwort === undefined || !!q.wahlwort && Object.hasOwn(VERSPRECHEN, q.wahlwort.was) && zahl(q.wahlwort.stand) && typeof q.wahlwort.hielt === 'boolean') && zahl(q.wahlrede) && (!q.letzteWahl || (zahl(q.letzteWahl.anteil) && q.letzteWahl.bezirke.every(zahl) && [q.letzteWahl.rechnung.grundwert, q.letzteWahl.rechnung.unterwegs, q.letzteWahl.rechnung.tag].every(zahl) && q.letzteWahl.rechnung.gruende.every(([text, n]) => typeof text === 'string' && zahl(n))));
  const bezirkHeil = (b: Bezirk) => typeof b.name === 'string' && [b.einwohner, b.suchende, b.zustimmung, b.aufbau, b.streikAb, b.besuchAb].every(zahl) && (b.zorn === undefined || !!b.zorn && typeof b.zorn === 'object' && Object.entries(b.zorn).every(([g, n]) => g in GRUPPEN && zahl(n) && n >= 0 && n <= STREIK.geduld)) && GRUPPENLISTE.every(g => zahl(b.anteile[g]) && zahl(b.stimmung[g]) && Array.isArray(b.gruende[g]))
    && b.nachhall.every(x => typeof x.text === 'string' && !!x.wert && Object.entries(x.wert).every(([g, n]) => g in GRUPPEN && zahl(n)) && (x.gegner === undefined || x.gegner === 'vorwurf' || x.gegner === 'rede') && (x.thema === undefined || Object.hasOwn(THEMEN, x.thema))) && (!b.streik || (b.streik.gruppe in GRUPPEN && zahl(b.streik.ab) && zahl(b.streik.bis)));
  const steuerHeil = (s: Staat) => STEUERLISTE.every(x => { const w = steuerwerte(x), satz = s.steuern[x]; return zahl(satz) && satz >= w.min && satz <= w.max && zahl(s.steuerAb[x]); });
  const buchHeil = (b: Buch) => WARENLISTE.every(w => [b.zu, b.ab, b.einfuhr, b.ausfuhr, b.fremd].every(x => zahl(x[w]))) && STEUERLISTE.every(x => zahl(b.steuern[x])) && AUSGABENLISTE.every(x => zahl(b.ausgaben[x])) && [b.verkauf, b.regionen, b.handel].every(zahl);
  // Schnapsideen fehlen, bis die erste erlassen ist. Nur die letzte darf noch laufen, und dann muss ihr Nachspiel irgendwo warten.
  const schnapsHeil = (s: Staat) => s.schnaps === undefined || (Array.isArray(s.schnaps) && new Set(s.schnaps.map(x => x.was)).size === s.schnaps.length && s.schnaps.every((x, i, alle) => {
    if (!(x.was in SCHNAPSIDEEN) || !zahl(x.seit)) return false;
    const w = schnapswerte(x.was), da = x.da !== undefined, meins = (y: { art: Staat['nachspiel'][number]['art'] } | null) => !!y && w.nachspiele.includes(y.art);
    if (da !== (x.nach !== undefined) || da && !(zahl(x.da) && (x.bezirk === -1 || !!s.bezirke[x.bezirk!]) && w.nachspiele.includes(x.nach!))) return false;
    if (x.ende !== undefined) return da && zahl(x.ende) && !!ereigniswerte(x.nach!).wahlen[x.wahl!];
    return i === alle.length - 1 && (da ? meins(s.ereignis) : s.nachspiel.some(meins) || meins(s.naht));
  }));
  // Vereine fehlen, bis der erste gegründet ist. Höchstens zwei sind wach, und dann sind sie Gegner. Wer seinen großen Tag hatte, weiß, wann und wo.
  const vereineHeil = (s: Staat) => {
    if (s.vereine === undefined) return true;
    if (!Array.isArray(s.vereine) || new Set(s.vereine.map(v => v.art)).size !== s.vereine.length) return false;
    const wach = s.vereine.filter(v => v.ende === undefined), datum = (x: unknown) => zahl(x) && Number.isInteger(x) && x >= 0;
    return s.vereine.every(v => Object.hasOwn(VEREINE, v.art) && datum(v.seit) && [v.stand, v.vormonat].every(zahl) && v.stand >= VEREINSREGEL.von && v.stand <= VEREINSREGEL.bis && (v.brief === undefined || datum(v.brief)) && (v.ende === undefined || v.ende === 'schlaeft' ? [v.da, v.bezirk, v.wahl].every(x => x === undefined)
      : (v.ende === 'gross' || v.ende === 'buendnis') && datum(v.da) && (v.bezirk === -1 || !!s.bezirke[v.bezirk!]) && (v.wahl === undefined || !!ereigniswerte(v.ende === 'gross' ? hoehepunktVon(v.art) : buendnisVon(v.art)).wahlen[v.wahl])))
      && (wach.length < 2 || wach.length === 2 && gegnerVon(wach[0].art) === wach[1].art);
  };
  // Im Radio wird nur gefragt, was auch auf dem Tisch liegt. Zugegeben ist ein Vorwurf nur dort, und wer dick aufgetragen hat, ist genau ab dem Monat danach geprüft.
  const duellHeil = ({ duell: d, wahl, vorwuerfe, versprechen }: Gegenlauf) => {
    const zugegeben = vorwuerfe.filter(v => v.zu !== undefined);
    if (d === undefined) return !zugegeben.length;
    if (!d || monat(p) < wahl - GEGNER.duell || ![d.fragen, d.belege, d.antworten].every(Array.isArray) || ![d.vertreten, d.geprueft].every(x => x === undefined || x === true) || d.vorher !== undefined && (!!d.vertreten || !zahl(d.vorher))) return false;
    const { fragen, belege, antworten } = d, passt = (f: unknown) => istDuellfrage(f) && (f === 'zukunft' || f === 'uebernommen' ? !!versprechen : f === 'kurios' || f === 'stolz' || f === 'ausblick' || vorwuerfe.some(v => v.art === f));
    return fragen.length === (d.vertreten ? 0 : GEGNER.studio.runden) && new Set(fragen).size === fragen.length && fragen.every(passt) && belege.length === fragen.length && belege.every(x => typeof x === 'boolean')
      && antworten.length <= fragen.length && antworten.every((a, i) => a === 0 || a === 1 || a === 2 && !OHNE_FLUNKERN.includes(fragen[i])) && !!d.geprueft === (antworten.includes(2) && monat(p) > wahl - GEGNER.duell) && zugegeben.every(v => v.zu === true && antworten[fragen.indexOf(v.art)] === 1);
  };
  // Eine Gegenkandidatur gibt es nur in `land` und nur, solange gewählt wird. `was` nennt, worum es beim Vorwurf geht, und nicht jeder braucht das.
  const gegnerHeil = ({ gegner: g, bezirke }: Staat) => {
    if (g === undefined) return true;
    if (!g || p.umfang !== 'land' || p.frei || !Object.hasOwn(GEGNERFIGUREN, g.partei) || ![g.wahl, g.seit].every(zahl) || !Array.isArray(g.vorwuerfe) || !Array.isArray(g.reise)) return false;
    const worum: Partial<Record<string, object>> = { wort: VERSPRECHEN, steuer: STEUERN, zeuge: FIGUREN, schnaps: SCHNAPSIDEEN }, einmalig = (liste: unknown[]) => new Set(liste).size === liste.length;
    return g.vorwuerfe.length <= GEGNER.vorwuerfe && einmalig(g.vorwuerfe.map(v => v.art)) && g.vorwuerfe.every(v => Object.hasOwn(VORWURFTEXTE, v.art) && (worum[v.art] ? v.was !== undefined && Object.hasOwn(worum[v.art]!, v.was) : v.was === undefined) && zahl(v.war) && zahl(v.damals) && v.damals > 0 && (v.weg === undefined || zahl(v.weg)))
      && (g.versprechen === undefined || Object.hasOwn(GESETZE, g.versprechen.gesetz) && Number.isInteger(g.versprechen.stufe) && !!gesetzwerte(g.versprechen.gesetz).stufen[g.versprechen.stufe]) && einmalig(g.reise.map(r => r.bezirk)) && g.reise.every(r => zahl(r.monat) && Number.isInteger(r.bezirk) && !!bezirke[r.bezirk]) && (g.stimmung === undefined || GRUPPENLISTE.every(x => zahl(g.stimmung![x]))) && (g.versoehnt === undefined || g.versoehnt === true) && duellHeil(g);
  };
  // Das Kabinett gibt es nur in `land`. Jeder sitzt höchstens einmal da, und zwar auf dem Stuhl seines Amts. Was jemand vorhat, muss es geben.
  const kabinettHeil = ({ kabinett: k, bezirke, naht }: Staat) => {
    if (k === undefined) return true;
    if (!k || p.umfang !== 'land' || !kenntEines(MITREDENLISTE, k.mitreden) || !k.stuehle || !k.staedte || ![k.akten, k.buch, k.fort, k.hand, k.staedte.behalten].every(Array.isArray)) return false;
    const m = monat(p), ganz = (n: unknown): n is number => Number.isInteger(n), war = (n: unknown) => ganz(n) && n >= 0 && n <= m, vielleicht = (n: unknown) => n === undefined || war(n), wo = (b: unknown) => ganz(b) && !!bezirke[b], amt = (a: unknown) => kenntEines(AMTLISTE, a);
    const texte = (...x: unknown[]) => x.every(y => typeof y === 'string'), wahlVon = (a: Ereignisart, nr: number) => Object.hasOwn(EREIGNISSE, a) && !!ereigniswerte(a).wahlen[nr];
    const auftragHeil = (a: Amt, x: Auftrag) => Object.hasOwn(AUFGABEN, x.was) && AUFGABEN[x.was].amt === a && war(x.seit) && ganz(x.bis) && x.bis >= x.seit && zahl(x.stand) && [x.getan, x.fuer].every(n => n === undefined || ganz(n) && n >= 0) && vielleicht(x.voll) && (MIT_BEZIRK.includes(x.was) ? wo(x.bezirk) : x.bezirk === undefined);
    const ministerHeil = ([a, x]: [string, Minister]) => amt(a) && !!x && Object.hasOwn(MINISTER, x.wer) && MINISTER[x.wer].amt === a && war(x.seit) && kenntEines(ABGABEN, x.abgabe) && zahl(x.treue) && x.treue >= 0 && x.treue <= 100 && zahl(x.kraft) && x.kraft >= 0 && x.kraft <= KRAFT.speicher && ganz(x.getan) && x.getan >= 0
      && x.gruende.length <= TREUE.gruende && x.gruende.every(g => war(g.monat) && Object.hasOwn(TREUEGRUENDE, g.art) && texte(g.text) && zahl(g.wert)) && x.richtlinien.length <= RICHTLINIENREGEL.hoechstens && new Set(x.richtlinien).size === x.richtlinien.length && x.richtlinien.every(r => Object.hasOwn(RICHTLINIEN, r) && RICHTLINIEN[r].amt === a)
      && (x.aufgabe === null || auftragHeil(a as Amt, x.aufgabe)) && ganz(x.aufgabeAb) && Object.entries(x.fertig).every(([w, n]) => Object.hasOwn(AUFGABEN, w) && war(n)) && (x.frage === null || !!x.frage.aktion && kenntEines(MINISTERBEFEHLE, x.frage.aktion.art) && texte(x.frage.text, x.frage.grund) && zahl(x.frage.geld) && ganz(x.frage.bis) && (x.frage.hilft === undefined || x.frage.hilft === true)) && x.nein.every(n => texte(n.was) && ganz(n.bis))
      && war(x.erfolg) && ganz(x.niederlagen) && ganz(x.klamm) && x.umgeworfen.every(war) && vielleicht(x.interna) && (x.bedingung === undefined || kenntEines(['gehalten', 'gebrochen'], x.bedingung)) && (x.satz === undefined || zahl(x.satz)) && (x.bekannt === undefined || x.bekannt === true) && (x.dose === undefined || zahl(x.dose) && x.dose >= 0);
    return Object.entries(k.stuehle).every(ministerHeil) && k.akten.every(war) && ganz(k.letzte) && k.letzte <= m && war(k.bericht) && vielleicht(k.sitzung) && k.buch.length <= BERICHT.buch
      && (k.akte === null || !!naht && naht.art === k.akte.art && (k.akte.an === 'dir' || amt(k.akte.an) && !!k.stuehle[k.akte.an])) && (k.staedte.stil === null || kenntEines([...STILLISTE, 'frei', 'selbst'], k.staedte.stil)) && vielleicht(k.staedte.seit) && k.staedte.behalten.every(n => STAEDTE.some(x => x.name === n))
      && k.buch.every(e => war(e.monat) && amt(e.amt) && Object.hasOwn(MINISTER, e.wer) && texte(e.text, e.grund ?? '') && zahl(e.feld) && (e.geld === undefined || zahl(e.geld)) && (e.akte === undefined || wahlVon(e.akte.art, e.akte.wahl))) && k.fort.every(f => Object.hasOwn(MINISTER, f.wer) && amt(f.amt) && war(f.monat)) && k.hand.every(h => texte(h.was) && (h.wer === 'dir' || amt(h.wer)) && war(h.monat) && (h.von === undefined && h.nach === undefined || zahl(h.von) && zahl(h.nach)));
  };
  // Amtszeit, Werke und Armee gibt es nur in `land`, eine Amtszeit nur, solange gewählt wird. Was war, liegt nicht in der Zukunft.
  const amtHeil = ({ nr, amtszeit, werke, wehr, sportplatz, urteile, sonder, nachwirkung }: Staat) => {
    const m = monat(p), ganz = (n: unknown): n is number => Number.isInteger(n), ab0 = (n: unknown) => ganz(n) && n >= 0, war = (n: unknown) => ab0(n) && (n as number) <= m, oder = (x: unknown, ok: (n: unknown) => boolean) => x === undefined || ok(x), an = (x: unknown) => x === undefined || x === true;
    const einmalig = (liste: unknown[]) => new Set(liste).size === liste.length, platz = (f: unknown, seite: number) => seite && f !== -1 ? feld(f) && quadrat(f as number, seite).length > 0 : f === -1;
    const zeitHeil = (a: Amtszeit) => ganz(a.nr) && a.nr >= 2 && war(a.seit) && war(a.erste) && oder(a.haeuser, ab0) && ab0(a.akten) && ab0(a.erfolge) && einmalig(a.themen.map(t => t.was)) && a.themen.every(t => kenntEines(AMTSTHEMEN, t.was) && ab0(t.ab) && oder(t.wahl, ab0) && oder(t.da, war))
      && Object.entries(a.antworten).every(([k, n]) => Object.hasOwn(EREIGNISSE, k) && !!ereigniswerte(k as Ereignisart).wahlen[n]) && GESETZLISTE.every(k => { const d = a.dank[k]; return !!d && !!gesetzwerte(k).stufen[d.stufe] && ganz(d.seit) && oder(d.vorher, zahl); })
      && (a.wort === undefined || Object.hasOwn(VERSPRECHEN, a.wort.was) && zahl(a.wort.stand) && ab0(a.wort.bis) && typeof a.wort.hielt === 'boolean') && oder(a.gehalten, x => Array.isArray(x) && einmalig(x) && x.every(w => Object.hasOwn(VERSPRECHEN, w as string))) && (a.lehre === undefined || Object.hasOwn(VORWURFTEXTE, a.lehre.art) && oder(a.lehre.was, x => typeof x === 'string')) && oder(a.vermessen, f => f !== -1 && platz(f, 2)) && a.geschlagen.every(x => Object.hasOwn(GEGNERFIGUREN, x));
    const werkHeil = (w: Grosswerk, i: number) => Object.hasOwn(WERKE, w.was) && war(w.seit) && platz(w.feld, werkwerte(w.was).seite) && (w.feld !== -1 || !werkwerte(w.was).seite) && ab0(w.stand) && w.stand <= WERKREGEL.monate && zahl(w.bezahlt) && w.bezahlt >= 0 && w.stufen.length === werkstufe(w) && w.stufen.every(war) && ab0(w.ruht) && an(w.halt)
      && oder(w.fertig, war) && (w.fertig !== undefined) === (w.stand === WERKREGEL.monate) && (w.fertig !== undefined || i === werke!.length - 1) && oder(w.redner, x => w.fertig !== undefined && kenntEines(REDNERLISTE, x));
    const wehrHeil = (w: Wehr) => war(w.ja) && zahl(w.westen) && w.westen >= 0 && w.westen <= 100 && kenntEines(WEHRFORMEN, w.form) && [w.divisionen, w.soll, w.naechster].every(ab0) && w.divisionen <= WEHR.soll && w.soll <= WEHR.soll && zahl(w.ausgaben) && platz(w.feld, 2) && an(w.halt);
    const urteilHeil = (u: Urteil) => ab0(u.nr) && war(u.von) && war(u.bis) && u.von <= u.bis && Object.hasOwn(URTEILE, u.titel) && u.gruende.every(g => typeof g.text === 'string' && war(g.monat) && kenntEines(['gut', 'schlecht'], g.ton)) && kenntEines(['sieg', 'abwahl', 'sturz'], u.ende) && (u.anteil === null ? u.ende === 'sturz' : zahl(u.anteil)) && gleicheForm(u.bestand, vorlage(p).anfang);
    const allein = p.umfang === 'land' && nr === 0;
    return (amtszeit === undefined || allein && !p.frei && !!amtszeit && zeitHeil(amtszeit)) && (werke === undefined || allein && werke.length <= WERKREGEL.hoechstens && einmalig(werke.map(w => w.was)) && werke.every(werkHeil)) && (wehr === undefined || allein && !!wehr && wehrHeil(wehr)) && (sportplatz === undefined || allein && !amtszeit && !wehr && sportplatz !== -1 && platz(sportplatz, 2))
      && (urteile === undefined || nr === 0 && urteile.length <= URTEILSREGEL.hoechstens && urteile.every(urteilHeil)) && [...sonder, ...nachwirkung].every(x => oder(x.werk, w => Object.hasOwn(WERKE, w as string)));
  };
  // Gesperrt ist genau, worauf das Land baut, und dort steht kein Haus.
  const belegtHeil = () => { const soll = belegteFelder(p); return p.belegt === undefined ? !soll.length : JSON.stringify(p.belegt) === JSON.stringify(soll) && soll.length > 0 && soll.every(f => !p.bebaut[f]); };
  const geschichteHeil = (s: Staat) => Object.entries(s.reife).every(([a, n]) => a in EREIGNISSE && zahl(n)) && s.nachspiel.every(x => Object.hasOwn(EREIGNISSE, x.art) && zahl(x.ab) && zahl(x.bezirk)) && s.nachwirkung.every(x => [x.ab, x.bis, x.geld].every(zahl) && !!x.stimmung)
    && Object.entries(s.gedaechtnis).every(([f, liste]) => f in FIGUREN && liste.every(e => !!ereigniswerte(e.art)?.wahlen[e.wahl] && (e.verpasst === undefined || e.verpasst === true) && (e.amt === undefined || kenntEines(AMTLISTE, e.amt)))) && (!s.brief || (Object.hasOwn(BRIEFE, s.brief.art) && zahl(s.brief.bezirk) && !!s.bezirke[s.brief.bezirk] && zahl(s.brief.bis))) && zahl(s.briefAb) && schnapsHeil(s) && vereineHeil(s) && gegnerHeil(s) && kabinettHeil(s) && amtHeil(s);
  const staatHeil = (s: Staat, i: number) => (i === 0 ? s.kern === null : !!s.kern && Object.keys(GEBAEUDE).every(t => zahl(s.kern!.haeuser[t as keyof typeof GEBAEUDE])) && s.kern.bau.every(b => b.typ in GEBAEUDE && zahl(b.fertig)) && zahl(s.kern.guete) && s.kern.stufe >= 1 && s.kern.stufe <= WOHNEN.stufen.length)
    && s.bezirke.length > 0 && s.bezirke.every(bezirkHeil) && steuerHeil(s) && [s.kaelte, s.schon.nahrung, s.schon.kohle].every(zahl) && !!s.gewarnt
    && [s.ansehen, s.kraft, s.zielAb, s.ereignisAb, s.brennstoff, s.angebotAb, s.zaehler.ausfuhr, s.zaehler.gueter, s.zaehler.stufen, s.zaehler.geraeumt].every(zahl) && s.verlauf.every(zahl)
    && (!s.ziel || (s.ziel.was in ZIELE && zahl(s.ziel.stand))) && (!s.ereignis || (s.ereignis.art in EREIGNISSE && zahl(s.ereignis.bis) && zahl(s.ereignis.bezirk))) && (!s.naht || (s.naht.art in EREIGNISSE && zahl(s.naht.ab) && zahl(s.naht.bezirk))) && Array.isArray(s.sonder) && Array.isArray(s.taten) && !!s.regeln && !!s.regelSeit && geschichteHeil(s);
  // Alt oder neu gibt es nur an den Rathäusern in `land`, und erst nach der Entscheidung. Preis und Wirkung hängen am Namen, also muss er zum Feld passen. Fertig ist genau, was seinen Monat erreicht hat.
  const innenstadtHeil = ({ typ, name, feld: wo, innenstadt: i }: Gebaeude) => i === undefined || p.umfang === 'land' && (typ === 'sitz' || typ === 'stadtkern') && STAEDTE.some(x => x.feld === wo && x.name === name) && STILLISTE.includes(i.stil) && [i.seit, i.bis].every(Number.isInteger) && i.seit >= 0 && i.seit <= monat(p) && i.bis > i.seit && i.bis - i.seit <= LAENGSTE_BAUZEIT && i.fertig === (monat(p) >= i.bis);
  // `land` ist ein Staat ohne Weltregionen, `europa` hat immer alle acht.
  const staaten = p.umfang === 'land' ? 1 : OFFEN.length, regionen = p.umfang === 'land' ? 0 : REGIONEN.length, beziehungen = p.umfang === 'land' ? 0 : staaten ** 2;
  const pfad = (a: unknown) => Array.isArray(a) && a.every(feld);
  try {
    // Name, Stufe und Kaufpreis hat nicht jedes Gebäude, alles andere schon.
    const { name, stufe, guete, bezahlt, ...pflicht } = Object.values(vorlage(p).gebaeude)[0];
    return ['land', 'europa'].includes(p.umfang) && !!p.staaten[0] && !profilProblem(p.staaten[0].profil) && gleicheForm(p, vorlage(p)) && [p.startwert, p.zufall, p.takt, p.nummer, p.kartenstand].every(zahl)
      && [p.gelaende, p.rohstoff, p.bezirk, p.besitz, p.bebaut, p.weg].every(karte)
      && Array.isArray(p.meldungen) && pfad(p.strasse) && p.chronik.every(x => typeof x.text === 'string' && zahl(x.monat) && zahl(x.bezirk) && (x.anlass === undefined || Object.hasOwn(ANLAESSE, x.anlass)) && (x.was === undefined || x.was === 'schwer' || x.was === 'teil' || Object.hasOwn(VERSPRECHEN, x.was)) && (x.wer === undefined || Object.hasOwn(MINISTER, x.wer))) && Array.isArray(p.anfang.wohnungen) && Array.isArray(p.anfang.ruinen) && p.anfang.ruinen.every(zahl) && [p.anfang.truemmer, p.anfang.einwohner, p.anfang.zustimmung].every(zahl)
      && p.staaten.length === staaten && new Set(p.staaten.map(s => s.profil.land)).size === staaten
      && p.staaten.every((s, i) => s.nr === i && !profilProblem(s.profil) && staatHeil(s, i))
      && p.regionen.length === regionen && p.regionen.every(r => Number.isInteger(r.staat) && r.staat < OFFEN.length && !!STUFEN[r.stufe - 1] && !!VERKEHR[r.verkehr] && Array.isArray(r.kraftwerke) && (!r.bau || zahl(r.bau.fertig)))
      && WARENLISTE.every(w => zahl(p.markt[w].preis) && p.markt[w].preis > 0 && Array.isArray(p.markt[w].verlauf) && p.markt[w].verlauf.every(zahl)) && p.beziehungen.length === beziehungen && p.beziehungen.every(zahl)
      && [...p.vertraege, ...p.angebote].every(v => !!p.staaten[v.von] && !!p.staaten[v.an] && WARENLISTE.includes(v.ware) && [v.menge, v.preis, v.bis].every(zahl)) && Array.isArray(p.stroeme) && !!p.rekorde && zahl(p.weltlageAb) && (!p.weltlage || (weltlage(p.weltlage.nr) && zahl(p.weltlage.ab) && zahl(p.weltlage.bis))) && (p.weltlagenBisher === undefined || Array.isArray(p.weltlagenBisher) && p.weltlagenBisher.every(weltlage))
      && p.staaten.every(s => zahl(s.geld) && zahl(s.einwohner) && zahl(s.hunger) && WARENLISTE.every(w => zahl(s.vorrat[w])) && (s.kern ? !s.sitz : !!p.gebaeude[s.sitz]) && buchHeil(s.buch) && buchHeil(s.vormonat) && politikHeil(s.politik))
      && Object.values(p.gebaeude).every(g => gleicheForm(g, pflicht) && g.typ in GEBAEUDE && feld(g.feld) && (!g.bezahlt || (zahl(g.bezahlt.geld) && !!g.bezahlt.kosten)) && (g.typ !== 'wohnhaus' || (!!WOHNEN.stufen[(g.stufe ?? 0) - 1] && zahl(g.guete))) && innenstadtHeil(g) && p.bezirk[g.feld] < p.staaten[g.staat].bezirke.length && p.bebaut[g.feld] === g.nr && !!p.staaten[g.staat] && pfad(g.pfad))
      && Object.values(p.traeger).every(t => t.pfad.length > 0 && pfad(t.pfad) && zahl(t.pos) && Array.isArray(t.last) && !!p.staaten[t.staat])
      && belegtHeil();
  } catch {
    return false;
  }
}
