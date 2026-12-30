import { gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { innenstadtpreis, STILLISTE, type Stadtstil } from '../werte/innenstadt';
import { ABGABEN, AEMTER, AMTLISTE, AUFGABEN, HEIMAT, KRAFT, MINISTER, MINISTERBEFEHLE, MINISTERLISTE, ministerwerte, MITREDENLISTE, NEIGUNG as N, REGLER, RICHTLINIEN, RICHTLINIENREGEL, RUECKLAGE as R, RUHE, WEITBLICK, WOCHEN, type Abgabe, type Amt, type MinisterNr, type Mitreden, type Richtlinie, type Wert } from '../werte/kabinett';
import { BESUCH, gesetzwerte, type Gruppe, type Partei } from '../werte/politik';
import { STEUERLISTE, STEUERREGEL, steuerwerte } from '../werte/steuern';
import { gross, imBezirk } from '../werte/themen';
import { hilftAufgabe, istDran, spielraum } from './auftraege';
import { besterPlatz } from './bauplatz';
import { bezirkVon } from './bezirke';
import { notiere } from './chronik';
import { klemme } from './felder';
import { steuerfolgen, steuerProblem } from './haushalt';
import { offeneStaedte } from './innenstadt';
import { baukosten, monat } from './kennzahlen';
import { erstEinkaufen, landrat } from './landrat';
import { melde } from './meldungen';
import type { Vorschlag } from './rat';
import { fehltDafuer } from './regionen';
import { landesanteil, stoss } from './stimmung';
import { STAEDTE } from './szenario';
import { besetzte, entlassungsfolgen, gehtFremd, handVon, handzeichen, kabinettAnlegen, kabinettVon, merkeHand, ministerVon, trageEin, verlasse } from './treue';
import type { Aktion, Auftrag, Ergebnis, Minister, Partie, Staat } from './typen';
import { besuchProblem } from './wahl';

const nein = (grund: string): Ergebnis => ({ ok: false, grund });
const OK: Ergebnis = { ok: true };
const LEER = 'Der Stuhl ist schon leer.';

/* ---------- Einstellen und entlassen ---------- */

/** Wer schon hier saß, kommt erst nach der nächsten Wahl wieder. */
const istFort = (s: Staat, wer: MinisterNr): boolean => kabinettVon(s).fort.some(f => f.wer === wer && f.monat >= (s.politik.letzteWahl?.monat ?? 0));
/** Wer sich um diesen Stuhl bewirbt. Reine Abfrage */
export const bewerber = (s: Staat, amt: Amt): MinisterNr[] => MINISTERLISTE.filter(wer => MINISTER[wer].amt === amt && ministerVon(s, amt)?.wer !== wer && !istFort(s, wer));

export function ernennungsProblem(s: Staat, amt: Amt, wer: MinisterNr): string | null {
  if (!AMTLISTE.includes(amt) || !Object.hasOwn(MINISTER, wer)) return 'Diese Person gibt es nicht.';
  if (ministerVon(s, amt)) return 'Auf diesem Stuhl sitzt schon jemand.';
  if (MINISTER[wer].amt !== amt) return `${MINISTER[wer].kurz} bewirbt sich um ein anderes Amt.`;
  return istFort(s, wer) ? `${MINISTER[wer].kurz} kommt nicht zurück.` : null;
}

export function ernenne(p: Partie, s: Staat, amt: Amt, wer: MinisterNr): Ergebnis {
  const grund = ernennungsProblem(s, amt, wer), m = monat(p), erster = !s.kabinett;
  if (grund) return nein(grund);
  const k = kabinettAnlegen(s), w = ministerwerte(wer);
  k.stuehle[amt] = {
    wer, seit: m, abgabe: REGLER[k.mitreden].neu, treue: w.treue, gruende: [], kraft: p.takt ? 0 : KRAFT.ersterTag, getan: 0, richtlinien: [], aufgabe: null, aufgabeAb: m, fertig: {}, frage: null, nein: [], erfolg: m, niederlagen: 0, klamm: 0, umgeworfen: [],
    ...(w.bedingung.art === 'gewinnsteuer' && { satz: s.steuern.gewinn }), ...(w.geheimnis.art === 'notgroschen' && { dose: 0 }),
  };
  // Was schon angekündigt ist, bleibt deine Sache.
  if (s.naht && !k.akte) k.akte = { art: s.naht.art, an: 'dir', selbst: true };
  trageEin(p, s, amt, { art: 'person', text: `${w.ganz} übernimmt: ${AEMTER[amt].name}.` });
  notiere(p, s, `${w.ganz} übernimmt im Kabinett ${AEMTER[amt].name}.`, 'wende');
  // Ein alter Stand lief bis hierher ohne Regler. Ab jetzt gilt „Normal“, und das soll niemanden überraschen.
  if (erster && p.takt) melde(p, s.nr, 'Ab jetzt landen nur noch die großen Fragen bei dir. Wie viele es sind, stellst du in den Einstellungen ein.', 'info');
  return OK;
}

export function entlasse(p: Partie, s: Staat, amt: Amt): Ergebnis {
  const f = entlassungsfolgen(p, s, amt);
  if (!f) return nein(LEER);
  stoss(s, 'Entlassung im Kabinett', f.stimmung + f.gegenseite);
  verlasse(p, s, amt, 'entlassen');
  return OK;
}

/* ---------- Regeln für die Zusammenarbeit ---------- */

export function setzeAbgabe(s: Staat, amt: Amt, wie: Abgabe): Ergebnis {
  const x = ministerVon(s, amt);
  if (!x) return nein(LEER);
  if (!ABGABEN.includes(wie)) return nein('Diese Stufe gibt es nicht.');
  x.abgabe = wie;
  if (wie !== 'fragMich') x.frage = null;
  return OK;
}

export function setzeRichtlinie(s: Staat, amt: Amt, was: Richtlinie, an: boolean): Ergebnis {
  const x = ministerVon(s, amt);
  if (!x) return nein(LEER);
  if (!Object.hasOwn(RICHTLINIEN, was) || RICHTLINIEN[was].amt !== amt) return nein('Diese Richtlinie gibt es hier nicht.');
  const rest = x.richtlinien.filter(r => r !== was);
  if (an && rest.length >= RICHTLINIENREGEL.hoechstens) return nein('Drei Richtlinien sind genug.');
  x.richtlinien = an ? [...rest, was] : rest;
  return OK;
}

export function redeMit(s: Staat, wie: Mitreden): Ergebnis {
  if (!MITREDENLISTE.includes(wie)) return nein('Diese Stufe gibt es nicht.');
  kabinettAnlegen(s).mitreden = wie;
  return OK;
}

export function regleStaedte(s: Staat, stil: Stadtstil | 'frei' | 'selbst'): Ergebnis {
  if (stil !== 'frei' && stil !== 'selbst' && !STILLISTE.includes(stil)) return nein('Diese Möglichkeit gibt es nicht.');
  kabinettAnlegen(s).staedte.stil = stil;
  return OK;
}
export function behalteStadt(s: Staat, stadt: string, an: boolean): Ergebnis {
  if (!STAEDTE.some(x => x.name === stadt)) return nein('Diese Stadt gibt es nicht.');
  const { staedte } = kabinettAnlegen(s), rest = staedte.behalten.filter(x => x !== stadt);
  staedte.behalten = an ? [...rest, stadt] : rest;
  return OK;
}

/* ---------- Arbeit ---------- */

const HOEFE: readonly GebaeudeTyp[] = ['bauernhof', 'viehhof', 'muehle', 'baeckerei', 'schlachthof'], WERKE: readonly GebaeudeTyp[] = ['fabrik', 'stahlwerk', 'kraftwerk', 'oelfoerderung', 'zeche', 'erzmine'];
const PARTEI: Record<Gruppe, Partei> = { arbeiter: 'arbeiterpartei', bauern: 'hofbund', unternehmer: 'wirtschaft' };

/** Wer für einen Befehl zuständig ist. null: Das macht nur der Spieler. */
export const amtVon = (a: Aktion): Amt | null => a.art === 'steuer' || a.art === 'handelsregel' && a.regel?.art === 'verkaufen' ? 'finanzen' : a.art === 'antrag' || a.art === 'besuch' ? 'inneres' : (MINISTERBEFEHLE as readonly string[]).includes(a.art) ? 'wirtschaft' : null;

/** So viel Geld muss danach noch in der Kasse liegen. Für Dringendes zählt nur, was mit Oelkers abgemacht ist. */
export function ruecklage(s: Staat, dringend = false): number {
  const da = besetzte(s), f = ministerVon(s, 'finanzen'), w = f && ministerwerte(f.wer);
  const wort = w?.bedingung.art === 'kasse' && !f!.bedingung && !s.hunger && !s.kaelte ? w.bedingung.mindestens : 0;
  if (dringend) return wort;
  const eigen = !w ? R.sonst : w.werte.includes('sparsamkeit') ? R.sparsamkeit : w.werte.includes('gleichheit') ? R.gleichheit : R.sonst;
  return Math.max(eigen, wort, da.some(b => b.x.richtlinien.includes('ruecklage')) ? R.richtlinie : 0, f?.aufgabe?.was === 'kasse' ? f.aufgabe.stand + AUFGABEN.kasse.menge : 0);
}

/** Wie gern jemand etwas tut. Werte und Lager geben zwischen zwei ähnlich guten Dingen den Ausschlag, mehr nicht. `fremd`: Er hört nicht mehr auf dich. */
function neigung({ aktion: a, geld }: Vorschlag, x: Minister, fremd: boolean): number {
  const { werte, lager, bedingung: b, geheimnis } = ministerwerte(x.wer), hat = (w: Wert) => werte.includes(w);
  if (a.art === 'antrag') {
    const { programm } = gesetzwerte(a.gesetz).stufen[a.stufe], n = lager ? programm[PARTEI[lager]] ?? 0 : 0;
    return (n > 0 ? N.programm : n < 0 ? N.gegenProgramm : 1) * (b.art === 'gesetz' && b.gesetz === a.gesetz && a.stufe >= b.stufe ? N.bedingung : 1) * (hat('freiheit') && (a.gesetz === 'auflagen' || a.gesetz === 'arbeitszeit') ? N.verbietet : 1);
  }
  let n = 1;
  if (a.art === 'bauen') {
    const haus = a.typ === 'wohnhaus', hof = HOEFE.includes(a.typ), werk = WERKE.includes(a.typ);
    if (haus && hat('gleichheit') || werk && hat('fortschritt') || hof && hat('tradition')) n *= N.werte;
    if (hat('sparsamkeit')) n *= geld > N.teuerAb ? N.teuer : N.billig;
    if (lager === 'bauern' && hof || lager === 'arbeiter' && haus || lager === 'unternehmer' && werk) n *= N.lager;
  } else if (hat('ordnung') && (a.art === 'raeumeStadt' || a.art === 'abreissen')) n *= N.werte;
  n = klemme(n, N.unten, N.oben) * (geheimnis.art === 'schwager' && a.art === 'bauen' && a.typ === 'fabrik' ? N.schwager : 1);
  return fremd ? n ** 3 : n;
}

/** Fehlt im Rat, was die Aufgabe braucht, sucht sich jemand die Arbeit selbst: ein Wohnhaus, ein Kraftwerk, einen Besuch oder eine Steuer, die das Land entbehren kann. */
function ersatz(p: Partie, s: Staat, { was, bezirk }: Auftrag): Vorschlag | null {
  const ohne = { wert: 0, dringend: false, kosten: {}, grund: 'Das gehört zu deiner Aufgabe.' }, typ = was === 'wohnungen' ? 'wohnhaus' : was === 'strom' ? 'kraftwerk' : null;
  if (typ) {
    const feld = besterPlatz(p, s.nr, typ), { geld, kosten } = baukosten(p, s, typ);
    return feld < 0 ? null : erstEinkaufen({ s }, { ...ohne, vorn: true, aktion: { art: 'bauen', typ, feld }, text: `${gebaeudeWerte(typ).name} ${imBezirk(s.bezirke[bezirkVon(p, feld)].name)} bauen`, kosten, geld });
  }
  if (bezirk !== undefined) return besuchProblem(p, { ...s, geld: Math.max(s.geld, BESUCH.kosten) }, bezirk) ? null : { ...ohne, aktion: { art: 'besuch', bezirk }, text: `${gross(imBezirk(s.bezirke[bezirk].name))} auftreten`, geld: BESUCH.kosten };
  if (was !== 'steuernRunter') return null;
  const kann = spielraum(p, s);
  const [best] = STEUERLISTE.map(was => ({ was, satz: s.steuern[was] - STEUERREGEL.schritt })).filter(y => !steuerProblem(p, s, y.was, y.satz)).map(y => {
    const f = steuerfolgen(p, s.nr, y.was, y.satz);
    return { ...y, kostet: f.jetzt - f.einnahme, froh: f.gruppen.reduce((n, g) => n + g.dauerhaft * landesanteil(s, g.gruppe), 0) };
  }).filter(y => y.kostet <= kann).sort((a, b) => b.froh / (b.kostet + 1) - a.froh / (a.kostet + 1));
  return best ? { ...ohne, aktion: { art: 'steuer', was: best.was, satz: best.satz }, text: `${steuerwerte(best.was).name} auf ${best.satz} % senken`, geld: 0 } : null;
}

export interface Vorhaben { v: Vorschlag; /** Teurer oder heikler, als die Richtlinien erlauben: Das kommt als Frage. */ frag: boolean; fuer: 'aufgabe' | 'land' | 'eigen' }
/** Was dieser Minister heute am liebsten täte, das Erste zuerst. Reine Abfrage. `alle`: der Rat der Beraterin, er kennt Not, Wahlkampf, Vorwürfe und dein Wort schon */
export function vorhaben(p: Partie, s: Staat, amt: Amt, alle: Vorschlag[]): Vorhaben[] {
  const x = ministerVon(s, amt)!, m = monat(p), a = x.aufgabe, fremd = gehtFremd(x), hat = (r: Richtlinie) => !fremd && x.richtlinien.includes(r);
  const gewinn = besetzte(s).find(b => ministerwerte(b.x.wer).bedingung.art === 'gewinnsteuer' && !b.x.bedingung)?.x.satz ?? Infinity;
  const liste = alle.filter(({ aktion: y, dringend }) => {
    if (amtVon(y) !== amt || y.art === 'antrag' && y.gesetz === 'presse') return false;
    if (x.nein.some(n => n.was === sache(p, y) && n.bis > m)) return false;
    if (y.art !== 'steuer' && y.art !== 'handelsregel') return true;
    const h = handVon(s, handzeichen(p, y));
    if (!dringend && h?.wer === 'dir' && m - h.monat < RUHE.satz) return false;
    // Was abgemacht ist, bricht niemand hinter deinem Rücken. Wer sparen soll, senkt keine Steuern, wer sie senken soll, hebt keine.
    return y.art !== 'steuer' || !hat('steuernFest') && (y.satz < s.steuern[y.was] ? dringend || a?.was !== 'kasse' : a?.was !== 'steuernRunter' && !(y.was === 'gewinn' && y.satz > gewinn));
  });
  const kann = (v: Vorschlag) => !fehltDafuer(s, v.kosten, v.geld), passt = (v: Vorschlag) => !!a && hilftAufgabe(a, v);
  // Gibt es sonst nichts zu tun, geht es mit der Aufgabe weiter, auch wenn sie nicht an der Reihe ist.
  const dran = !!a && !fremd && (istDran(x, a.getan) || !liste.some(kann)), eigenes = dran && !liste.some(v => passt(v) && kann(v)) ? ersatz(p, s, a!) : null;
  if (eigenes) liste.push(eigenes);
  const wohnen = hat('wohnraum') && x.getan % 2 === 1;
  return liste.map(v => {
    const dient = dran && passt(v) || v === eigenes, vor = dient || wohnen && v.aktion.art === 'bauen' && v.aktion.typ === 'wohnhaus';
    return { v, vor, wert: v.wert * neigung(v, x, fremd), frag: hat('kleinbau') && v.geld > RICHTLINIENREGEL.kleinAb || hat('keinGesetz') && v.aktion.art === 'antrag', fuer: fremd && neigung(v, x, true) > 1 ? 'eigen' as const : dient ? 'aufgabe' as const : 'land' as const };
  }).sort((y, z) => Number(z.v.dringend) - Number(y.v.dringend) || Number(z.vor) - Number(y.vor) || z.wert - y.wert).map(({ v, frag, fuer }) => ({ v: zuhause(p, s, x, v), frag, fuer }));
}
/** Freitags in Hannover: Jedes dritte Wohnhaus kommt in die Heimat, solange dort jemand sucht. */
function zuhause(p: Partie, s: Staat, x: Minister, v: Vorschlag): Vorschlag {
  if (ministerwerte(x.wer).geheimnis.art !== 'heimat' || v.aktion.art !== 'bauen' || v.aktion.typ !== 'wohnhaus' || x.getan % HEIMAT.jedes) return v;
  const nr = bezirkVon(p, STAEDTE.find(y => y.name === HEIMAT.stadt)!.feld), feld = s.bezirke[nr].suchende > 1 ? besterPlatz(p, s.nr, 'wohnhaus', nr) : -1;
  return feld < 0 ? v : { ...v, aktion: { ...v.aktion, feld }, text: `${gebaeudeWerte('wohnhaus').name} ${imBezirk(s.bezirke[nr].name)} bauen` };
}

/** Worum es geht. Ein Nein gilt der Sache und nicht nur diesem einen Feld. */
const sache = (p: Partie, a: Aktion): string => a.art === 'bauen' ? `bauen:${a.typ}` : a.art === 'abreissen' || a.art === 'raeumeStadt' ? 'raeumen' : handzeichen(p, a) ?? a.art;

/** Was die Beraterin dir noch vorlegt: alles, wofür kein Minister da ist, und Dringendes, für das ihm Kraft oder Geld fehlt. */
export function nochDeine(s: Staat, liste: Vorschlag[]): Vorschlag[] {
  if (!s.kabinett) return liste;
  return liste.filter(v => {
    const amt = amtVon(v.aktion), x = amt && ministerVon(s, amt);
    return !x || x.abgabe === 'ichSelbst' || v.dringend && !x.frage && (x.kraft < KRAFT.vorhaben - ministerwerte(x.wer).koennen || !!fehltDafuer(s, v.kosten, v.geld));
  });
}

type Tue = (a: Aktion) => Ergebnis;
/** Führt ein Vorhaben mit demselben Befehl und denselben Kosten aus, die auch du hast, und schreibt es ins Buch. */
function erledige(p: Partie, s: Staat, amt: Amt, { aktion, text, grund, geld }: Pick<Vorschlag, 'aktion' | 'text' | 'grund' | 'geld'>, tue: Tue, art: 'vorhaben' | 'stadt' = 'vorhaben'): Ergebnis {
  const abriss = aktion.art === 'abreissen' || aktion.art === 'raeumeStadt' ? p.gebaeude[aktion.gebaeude]?.feld ?? -1 : -1, e = tue(aktion);
  if (!e.ok) return e;
  const x = ministerVon(s, amt)!, was = aktion.art === 'besuch' || aktion.art === 'abreissen' ? null : handzeichen(p, aktion);
  if (was) merkeHand(p, s, was, amt);
  if (art === 'vorhaben') { x.kraft -= KRAFT.vorhaben; x.getan++; x.klamm = Math.min(0, x.klamm); }
  trageEin(p, s, amt, { art, text: vollendet(text), grund, feld: aktion.art === 'bauen' ? aktion.feld : aktion.art === 'innenstadt' ? STAEDTE.find(y => y.name === aktion.stadt)!.feld : abriss, geld });
  return e;
}
const VOLLENDET: [RegExp, string][] = [[/ bauen$/, ' gebaut'], [/ räumen$/, ' geräumt'], [/ einkaufen$/, ' eingekauft'], [/ verkaufen$/, ' verkauft'], [/ senken$/, ' gesenkt'], [/ heben$/, ' gehoben'], [/ auftreten$/, ' aufgetreten'], [/^Gesetz einbringen/, 'Gesetz eingebracht'], [/ aufbauen$/, ' aufgebaut']];
/** Aus „Wohnhaus in Hessen bauen“ wird „Wohnhaus in Hessen gebaut“. */
const vollendet = (text: string): string => VOLLENDET.reduce((t, [von, zu]) => t.replace(von, zu), text);

/** Viermal im Monat: Alle sammeln Kraft, und der Minister dieser Woche tut etwas, wenn er kann. `viertel`: 0 bis 3 */
export function kabinettWoche(p: Partie, s: Staat, viertel: number, tue: Tue): void {
  const da = besetzte(s), amt = WOCHEN[viertel], x = ministerVon(s, amt), m = monat(p);
  for (const { x: y } of da) if (y.abgabe !== 'ichSelbst') y.kraft = Math.min(KRAFT.speicher, y.kraft + ministerwerte(y.wer).koennen);
  if (viertel === 1) baueStaedte(p, s, tue);
  if (!x || x.abgabe === 'ichSelbst') return;
  if (x.frage && m > x.frage.bis) { x.frage = null; x.kraft = Math.max(0, x.kraft - KRAFT.frage); }
  x.nein = x.nein.filter(n => n.bis > m);
  if (x.frage || x.kraft < KRAFT.vorhaben) return;
  let klamm = false;
  for (const { v, frag, fuer } of vorhaben(p, s, amt, landrat(p, { voraus: ministerwerte(x.wer).koennen * WEITBLICK.jeKoennen, baugeld: WEITBLICK.baugeld }, amt))) {
    if (v.geld && s.geld - v.geld < ruecklage(s, v.dringend)) { klamm ||= s.geld - v.geld < R.sonst; continue; }
    if (fehltDafuer(s, v.kosten, v.geld)) continue;
    if (frag || x.abgabe === 'fragMich') { x.frage = { aktion: v.aktion, text: v.text, grund: v.grund, geld: v.geld, bis: m + RUHE.frageFrist }; return; }
    if (erledige(p, s, amt, { ...v, grund: fuer === 'eigen' ? 'Das war für die eigenen Leute.' : v.grund }, tue).ok) return;
  }
  if (klamm) x.klamm++;
}

/** Ohne Antwort auf die Grundsatzfrage wartet der Aufbau drei Monate, dann gilt der eigene Stil. */
const EIGENER_STIL = 3;
/** Alt oder neu kostet keine Kraft, denn es ist höchstens eine Stadt im Monat und für immer. */
function baueStaedte(p: Partie, s: Staat, tue: Tue): void {
  const x = ministerVon(s, 'wirtschaft'), k = s.kabinett!, { staedte } = k;
  if (!staedteBeimMinister(s)) return;
  const frei = offeneStaedte(p).filter(y => !staedte.behalten.includes(y.name));
  if (!frei.length) return;
  staedte.seit ??= monat(p);
  if (staedte.stil === null && k.mitreden !== 'wenig' && monat(p) < staedte.seit + EIGENER_STIL) return;
  const stil: Stadtstil = staedte.stil === 'alt' || staedte.stil === 'neu' ? staedte.stil : ministerwerte(x!.wer).werte.includes('fortschritt') ? 'neu' : 'alt';
  for (const { name } of frei) {
    const { geld, stein } = innenstadtpreis(name, stil);
    if (s.geld - geld < ruecklage(s) + R.stadt || s.vorrat.stein - stein < R.stein) continue;
    if (erledige(p, s, 'wirtschaft', { aktion: { art: 'innenstadt', stadt: name, stil }, text: `${name} ${stil} aufbauen`, grund: staedte.stil === stil ? 'So hast du es bestimmt.' : 'Das ist die eigene Handschrift.', geld }, tue, 'stadt').ok) return;
  }
}
/** Kümmert sich ein Minister um die Innenstädte, oder ist jede Stadt deine Sache? */
export const staedteBeimMinister = (s: Staat): boolean => { const k = kabinettVon(s); return ministerVon(s, 'wirtschaft')?.abgabe === 'machDu' && k.staedte.stil !== 'selbst' && (k.mitreden !== 'viel' || k.staedte.stil !== null); };
/** Wartet die Grundsatzfrage auf eine Antwort? */
export const stilfrageOffen = (p: Partie, s: Staat): boolean => { const k = kabinettVon(s); return staedteBeimMinister(s) && k.mitreden !== 'wenig' && k.staedte.stil === null && offeneStaedte(p).length > 0; };

export function beantworteMinister(p: Partie, s: Staat, amt: Amt, ja: boolean, tue: Tue): Ergebnis {
  const x = ministerVon(s, amt), f = x?.frage;
  if (!x) return nein(LEER);
  if (!f) return nein('Darüber ist schon entschieden.');
  if (ja) {
    const e = erledige(p, s, amt, f, tue);
    if (e.ok) x.frage = null;
    return e;
  }
  x.nein.push({ was: sache(p, f.aktion), bis: monat(p) + RUHE.frage });
  x.frage = null;
  x.kraft = Math.max(0, x.kraft - KRAFT.frage);
  return OK;
}
