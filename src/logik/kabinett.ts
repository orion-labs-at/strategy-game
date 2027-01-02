import { gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { innenstadtpreis, STILLISTE, type Stadtstil } from '../werte/innenstadt';
import { ABGABEN, AEMTER, AMTLISTE, AUFGABENREGEL, HEIMAT, KRAFT, MINISTER, MINISTERBEFEHLE, MINISTERLISTE, ministerwerte, MITREDENLISTE, NEIGUNG as N, REGLER, RICHTLINIEN, RICHTLINIENREGEL, RUECKLAGE as R, RUHE, STILFRAGE, WEITBLICK, WOCHEN, type Abgabe, type Amt, type MinisterNr, type Mitreden, type Richtlinie, type Wert } from '../werte/kabinett';
import { BESUCH, gesetzwerte, type Gruppe, type Partei } from '../werte/politik';
import { LANDRAT } from '../werte/rat';
import { STEUERLISTE, STEUERREGEL, steuerwerte } from '../werte/steuern';
import { gross, imBezirk } from '../werte/themen';
import { anDerReihe, anteilBisher, BAUT, hilftAufgabe, ohneArbeit, spielraum, vorhabenkraft } from './auftraege';
import { besterPlatz } from './bauplatz';
import { bezirkVon } from './bezirke';
import { notiere } from './chronik';
import { klemme } from './felder';
import { steuerfolgen, steuerProblem } from './haushalt';
import { offeneStaedte } from './innenstadt';
import { baukosten, monat } from './kennzahlen';
import { antragsvorschlag, besterAntrag, erstEinkaufen, landrat, pruefeAntrag } from './landrat';
import { melde } from './meldungen';
import type { Vorschlag } from './rat';
import { fehltDafuer } from './regionen';
import { landesanteil, stoss } from './stimmung';
import { STAEDTE } from './szenario';
import { besetzte, entlassungsfolgen, gehtFremd, handVon, handzeichen, kabinettAnlegen, kabinettVon, merkeHand, ministerVon, ruecklage, trageEin, verlasse, wegVon } from './treue';
import type { Aktion, Auftrag, Ergebnis, Minister, Partie, Staat } from './typen';
import { vorschau } from './versorgung';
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
  trageEin(p, s, amt, { art: 'person', text: `${w.ganz} übernimmt ${AEMTER[amt].name}.` });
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
  // Sollen die Steuern bleiben, ist auch die Frage vom Tisch.
  if (x.frage && fragtNebenbei(x) && !darfNoch(s, x, x.frage.aktion)) x.frage = null;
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
  // Mehr Güter gibt es dort, wo die Kette gerade am dünnsten ist. Wo niemand Arbeit sucht, hilft kein neues Werk.
  const kette: GebaeudeTyp | null = was !== 'laeden' || ohneArbeit(p, s) < gebaeudeWerte('fabrik').arbeiter ? null : s.vorrat.stahl >= AUFGABENREGEL.kette ? 'fabrik' : s.vorrat.erz >= AUFGABENREGEL.kette ? 'stahlwerk' : 'erzmine';
  const ohne = { wert: 0, dringend: false, kosten: {}, grund: 'Das gehört zu deiner Aufgabe.' }, typ = BAUT[was] ?? kette;
  if (typ) {
    const feld = besterPlatz(p, s.nr, typ), { geld, kosten } = baukosten(p, s, typ);
    return feld < 0 ? null : erstEinkaufen({ s }, { ...ohne, vorn: true, aktion: { art: 'bauen', typ, feld }, text: `${gebaeudeWerte(typ).name} ${imBezirk(s.bezirke[bezirkVon(p, feld)].name)} bauen`, kosten, geld });
  }
  // Zuhören soll man zuerst dort, wo am wenigsten zu dir halten.
  if (was === 'besuche') {
    const [wo] = s.bezirke.map((b, bezirk) => ({ b, bezirk })).filter(x => !besuchProblem(p, { ...s, geld: Math.max(s.geld, BESUCH.kosten) }, x.bezirk)).sort((x, y) => x.b.zustimmung - y.b.zustimmung);
    return wo ? { ...ohne, aktion: { art: 'besuch', bezirk: wo.bezirk }, text: `${gross(imBezirk(wo.b.name))} auftreten`, geld: BESUCH.kosten } : null;
  }
  if (was === 'gesetz') { const x = besterAntrag(p, s, WEITBLICK.baugeld); return x && { ...antragsvorschlag(s, x), wert: 0 }; }
  if (bezirk !== undefined) return besuchProblem(p, { ...s, geld: Math.max(s.geld, BESUCH.kosten) }, bezirk) ? null : { ...ohne, aktion: { art: 'besuch', bezirk }, text: `${gross(imBezirk(s.bezirke[bezirk].name))} auftreten`, geld: BESUCH.kosten };
  if (was !== 'steuernRunter') return null;
  const kann = spielraum(p, s);
  const [best] = STEUERLISTE.map(was => ({ was, satz: s.steuern[was] - STEUERREGEL.schritt })).filter(y => !steuerProblem(p, s, y.was, y.satz)).map(y => {
    const f = steuerfolgen(p, s.nr, y.was, y.satz);
    return { ...y, kostet: f.jetzt - f.einnahme, froh: f.gruppen.reduce((n, g) => n + g.dauerhaft * landesanteil(s, g.gruppe), 0) };
  }).filter(y => y.kostet <= kann).sort((a, b) => b.froh / (b.kostet + 1) - a.froh / (a.kostet + 1));
  return best ? { ...ohne, aktion: { art: 'steuer', was: best.was, satz: best.satz }, text: `${steuerwerte(best.was).name} auf ${best.satz} % senken`, geld: 0 } : null;
}

/** Sind die Lager für Nahrung oder Kohle so gut wie leer, kommt zuerst der Brief ans Ausland. Er kostet kaum Kraft und hilft sofort, ein Hof muss erst gebaut werden und wachsen. */
const notkauf = (p: Partie, s: Staat, { aktion: a, dringend }: Vorschlag): boolean =>
  dringend && a.art === 'handelsregel' && a.regel?.art === 'kaufen' && (a.ware === 'nahrung' || a.ware === 'kohle') && (!!s.hunger || !!s.kaelte || vorschau(p, s.nr).reicht[a.ware] < KRAFT.notkaufUnter);

/** Welche Gesetze du jemandem am Tisch versprochen hast und noch nicht durch sind */
const versprocheneGesetze = (s: Staat) => besetzte(s).flatMap(({ x }) => { const { bedingung: b, kurz } = ministerwerte(x.wer); return b.art === 'gesetz' && !x.bedingung && s.politik.gesetze[b.gesetz] < b.stufe ? [{ ...b, kurz, seit: x.seit }] : []; });

/** Ab dem ersten Wahlsieg: Eine Steuer, die du selbst gesetzt hast, ändert niemand, ohne zu fragen. */
const deineSteuer = (p: Partie, s: Staat, a: Aktion): boolean => !!s.amtszeit && a.art === 'steuer' && handVon(s, handzeichen(p, a))?.wer === 'dir';

/** Mit „Mach du“ fragt er nur, weil du diese Steuer selbst gestellt hast. Das hält ihn nicht auf, und wer einen Monat schweigt, überlässt es ihm. */
export const fragtNebenbei = (x: Minister): boolean => x.abgabe === 'machDu' && x.frage?.aktion.art === 'steuer';

/** Was jemand ohne deine Antwort ändern will, darf er nur, solange du es nicht inzwischen anders bestimmt oder im Land versprochen hast. */
const darfNoch = (s: Staat, x: Minister, a: Aktion): boolean => {
  const hebt = a.art === 'steuer' && a.satz > s.steuern[a.was], wort = s.politik.versprechen?.was;
  return !(x.richtlinien.includes('steuernFest') || hebt && (wort === 'keineSteuer' || wort === 'brotpreis' && a.art === 'steuer' && a.was === 'verbrauch'));
};

export interface Vorhaben { v: Vorschlag; /** Teurer oder heikler, als die Richtlinien erlauben: Das kommt als Frage. */ frag: boolean; fuer: 'aufgabe' | 'land' | 'eigen' }
/** Was dieser Minister heute am liebsten täte, das Erste zuerst. Reine Abfrage. `alle`: der Rat der Beraterin, er kennt Not, Wahlkampf, Vorwürfe und dein Wort schon */
export function vorhaben(p: Partie, s: Staat, amt: Amt, alle: Vorschlag[], fremd = gehtFremd(ministerVon(s, amt)!)): Vorhaben[] {
  const x = ministerVon(s, amt)!, m = monat(p), a = x.aufgabe, hat = (r: Richtlinie) => !fremd && x.richtlinien.includes(r);
  const gewinn = besetzte(s).find(b => ministerwerte(b.x.wer).bedingung.art === 'gewinnsteuer' && !b.x.bedingung)?.x.satz ?? Infinity;
  const zugesagt = versprocheneGesetze(s);
  let liste = alle.filter(({ aktion: y, dringend }) => {
    if (amtVon(y) !== amt || y.art === 'antrag' && y.gesetz === 'presse') return false;
    if (x.nein.some(n => n.was === sache(p, y) && n.bis > m)) return false;
    if (y.art !== 'steuer' && y.art !== 'handelsregel') return true;
    const h = handVon(s, handzeichen(p, y));
    if (!dringend && h?.wer === 'dir' && m - h.monat < RUHE.satz) return false;
    // Nach dem ersten Wahlsieg gilt: Ist die Kasse mehr als voll, geht eine Steuer über dem Üblichen wieder zurück, auch wenn jemand sparen soll.
    const ueberVoll = !!s.amtszeit && s.geld > LANDRAT.reich && y.art === 'steuer' && y.satz >= steuerwerte(y.was).ueblich;
    // Was abgemacht ist, bricht niemand hinter deinem Rücken. Wer sparen soll, senkt keine Steuern, wer sie senken soll, hebt keine. Kommt noch ein versprochenes Gesetz, braucht das Land das Geld dafür.
    return y.art !== 'steuer' || !hat('steuernFest') && (y.satz < s.steuern[y.was] ? dringend || (a?.was !== 'kasse' || ueberVoll) && (a?.was === 'steuernRunter' || !zugesagt.length) : a?.was !== 'steuernRunter' && !(y.was === 'gewinn' && y.satz > gewinn));
  });
  // Was jemandem am Tisch versprochen ist, geht vor. Bis es so weit ist, bleibt das Parlament frei, damit du es selbst einbringen kannst.
  if (amt === 'inneres' && zugesagt.length) {
    const antraege = zugesagt.flatMap(b => { const rat = m - b.seit >= WEITBLICK.wortgesetz || a?.was === 'gesetz' ? pruefeAntrag(p, s, b.gesetz, b.stufe) : null; return rat ? [{ ...antragsvorschlag(s, rat), wort: true as const, grund: `Das ist ${b.kurz} versprochen.` }] : []; });
    liste = [...liste.filter(v => v.aktion.art !== 'antrag'), ...antraege.filter(v => !x.nein.some(n => n.was === sache(p, v.aktion) && n.bis > m)).slice(0, 1)];
  }
  const kann = (v: Vorschlag) => !fehltDafuer(s, v.kosten, v.geld), passt = (v: Vorschlag) => !!a && hilftAufgabe(s, a, v);
  // Gibt es für die eigenen Leute nichts zu tun, arbeitet auch ein Verärgerter weiter wie sonst.
  if (fremd && !liste.some(kann)) return vorhaben(p, s, amt, alle, false);
  // Gibt es sonst nichts zu tun, geht es mit der Aufgabe weiter, auch wenn sie nicht an der Reihe ist.
  const offen = a && !fremd ? anDerReihe(s, x, a) : 0, dran = !!a && !fremd && (offen > 0 || !liste.some(kann)), eigenes = dran && !liste.some(v => passt(v) && kann(v)) ? ersatz(p, s, a!) : null;
  if (eigenes) liste.push(eigenes);
  const wohnen = hat('wohnraum') && x.getan % 2 === 1;
  return liste.map(v => {
    // Was dein Wort einlöst, kommt gleich nach der Aufgabe. Liegt sie schon zurück, wartet auch Dringendes, nur Hunger und Kälte nicht.
    const dient = dran && passt(v) || v === eigenes, vor = dient ? 2 : v.wort || wohnen && v.aktion.art === 'bauen' && v.aktion.typ === 'wohnhaus' ? 1 : 0, eilt = notkauf(p, s, v) ? 3 : dient && offen > AUFGABENREGEL.rueckstand && !s.hunger && !s.kaelte ? 2 : Number(v.dringend);
    return { v, vor, eilt, wert: v.wert * neigung(v, x, fremd), frag: hat('kleinbau') && v.geld > RICHTLINIENREGEL.kleinAb || hat('keinGesetz') && v.aktion.art === 'antrag' || deineSteuer(p, s, v.aktion), fuer: fremd && neigung(v, x, true) > 1 ? 'eigen' as const : dient ? 'aufgabe' as const : 'land' as const };
  }).sort((y, z) => z.eilt - y.eilt || z.vor - y.vor || z.wert - y.wert).map(({ v, frag, fuer }) => ({ v: zuhause(p, s, x, v), frag, fuer }));
}
/** Freitags in Hannover: Jedes dritte Wohnhaus kommt in die Heimat, solange dort jemand sucht. */
function zuhause(p: Partie, s: Staat, x: Minister, v: Vorschlag): Vorschlag {
  if (ministerwerte(x.wer).geheimnis.art !== 'heimat' || v.aktion.art !== 'bauen' || v.aktion.typ !== 'wohnhaus' || x.getan % HEIMAT.jedes) return v;
  const nr = bezirkVon(p, STAEDTE.find(y => y.name === HEIMAT.stadt)!.feld), feld = s.bezirke[nr].suchende > 1 ? besterPlatz(p, s.nr, 'wohnhaus', nr) : -1;
  return feld < 0 ? v : { ...v, aktion: { ...v.aktion, feld }, text: `${gebaeudeWerte('wohnhaus').name} ${imBezirk(s.bezirke[nr].name)} bauen` };
}

/** Worum es geht. Ein Nein gilt der Sache und nicht nur diesem einen Feld. */
const sache = (p: Partie, a: Aktion): string => a.art === 'bauen' ? `bauen:${a.typ}` : a.art === 'abreissen' || a.art === 'raeumeStadt' ? 'raeumen' : handzeichen(p, a) ?? a.art;

/** Was die Beraterin dir noch vorlegt: alles, wofür kein Minister da ist, was dein Wort einlöst, und Dringendes, für das ihm Kraft oder Geld fehlt. */
export function nochDeine(s: Staat, liste: Vorschlag[]): Vorschlag[] {
  if (!s.kabinett) return liste;
  return liste.filter(v => {
    const amt = amtVon(v.aktion), x = amt && ministerVon(s, amt);
    return !x || x.abgabe === 'ichSelbst' || v.wort || v.dringend && !x.frage && (x.kraft < vorhabenkraft(s, !!x.aufgabe) - ministerwerte(x.wer).koennen || !!fehltDafuer(s, v.kosten, v.geld));
  });
}

type Tue = (a: Aktion) => Ergebnis;
/** Führt ein Vorhaben mit demselben Befehl und denselben Kosten aus, die auch du hast, und schreibt es ins Buch. */
function erledige(p: Partie, s: Staat, amt: Amt, { aktion, text, grund, geld, hilft }: Pick<Vorschlag, 'aktion' | 'text' | 'grund' | 'geld'> & { hilft?: boolean }, tue: Tue, art: 'vorhaben' | 'stadt' = 'vorhaben'): Ergebnis {
  const weg = wegVon(s, aktion), abriss = aktion.art === 'abreissen' || aktion.art === 'raeumeStadt' ? p.gebaeude[aktion.gebaeude]?.feld ?? -1 : -1, e = tue(aktion);
  if (!e.ok) return e;
  const x = ministerVon(s, amt)!, was = aktion.art === 'besuch' || aktion.art === 'abreissen' ? null : handzeichen(p, aktion);
  if (was) merkeHand(p, s, was, amt, weg);
  if (art === 'vorhaben') {
    const brief = aktion.art === 'handelsregel';
    x.kraft = Math.max(0, x.kraft - (brief ? KRAFT.brief : vorhabenkraft(s, !!x.aufgabe)));
    x.klamm = Math.min(0, x.klamm);
    if (x.aufgabe && hilft) x.aufgabe.fuer = anteilBisher(x, x.aufgabe) + 1;
    if (hilft || !brief) x.getan++;
  }
  trageEin(p, s, amt, { art, text: vollendet(text), grund, feld: aktion.art === 'bauen' ? aktion.feld : aktion.art === 'innenstadt' ? STAEDTE.find(y => y.name === aktion.stadt)!.feld : abriss, geld });
  return e;
}
const VOLLENDET: [RegExp, string][] = [[/ bauen$/, ' gebaut'], [/ räumen$/, ' geräumt'], [/ einkaufen$/, ' eingekauft'], [/ beenden$/, ' beendet'], [/ verkaufen$/, ' verkauft'], [/ senken$/, ' gesenkt'], [/ heben$/, ' gehoben'], [/ auftreten$/, ' aufgetreten'], [/^Gesetz einbringen/, 'Gesetz eingebracht'], [/ aufbauen$/, ' aufgebaut']];
/** Aus „Wohnhaus in Hessen bauen“ wird „Wohnhaus in Hessen gebaut“. */
const vollendet = (text: string): string => VOLLENDET.reduce((t, [von, zu]) => t.replace(von, zu), text);

/** Viermal im Monat: Alle sammeln Kraft, und der Minister dieser Woche tut etwas, wenn er kann. `viertel`: 0 bis 3 */
export function kabinettWoche(p: Partie, s: Staat, viertel: number, tue: Tue): void {
  const da = besetzte(s), amt = WOCHEN[viertel], x = ministerVon(s, amt), m = monat(p);
  for (const { x: y } of da) if (y.abgabe !== 'ichSelbst') y.kraft = Math.min(KRAFT.speicher, y.kraft + ministerwerte(y.wer).koennen);
  if (viertel === 1) baueStaedte(p, s, tue);
  if (!x || x.abgabe === 'ichSelbst') return;
  if (x.frage && m > x.frage.bis) {
    const f = x.frage, schweigen = fragtNebenbei(x) && darfNoch(s, x, f.aktion);
    x.frage = null;
    if (!schweigen) x.kraft = Math.max(0, x.kraft - KRAFT.frage); else if (erledige(p, s, amt, f, tue).ok) return;
  }
  x.nein = x.nein.filter(n => n.bis > m);
  // Bei Hunger und Kälte reicht die Kraft für einen Brief.
  const nurBrief = x.kraft < vorhabenkraft(s, !!x.aufgabe);
  if (x.frage && !fragtNebenbei(x) || nurBrief && (x.kraft < KRAFT.brief || !s.hunger && !s.kaelte)) return;
  let klamm = false;
  const sparsam = !da.some(y => y.x.aufgabe?.was === 'laeden');
  for (const { v, frag, fuer } of vorhaben(p, s, amt, landrat(p, { voraus: ministerwerte(x.wer).koennen * WEITBLICK.jeKoennen, baugeld: WEITBLICK.baugeld, sparsam }, amt))) {
    if (nurBrief && !notkauf(p, s, v)) continue;
    if (v.geld && s.geld - v.geld < ruecklage(s, v.dringend)) { klamm ||= s.geld - v.geld < R.sonst; continue; }
    if (fehltDafuer(s, v.kosten, v.geld)) continue;
    const hilft = !!x.aufgabe && hilftAufgabe(s, x.aufgabe, v);
    // Was nur übrig im Lager liegt, verkauft jeder, ohne zu fragen.
    if (frag || x.abgabe === 'fragMich' && !(v.aktion.art === 'handelsregel' && v.aktion.regel?.art === 'verkaufen')) {
      if (x.frage) continue;
      x.frage = { aktion: v.aktion, text: v.text, grund: v.grund, geld: v.geld, bis: m + RUHE.frageFrist, ...(hilft && { hilft }) };
      if (fragtNebenbei(x)) continue;
      return;
    }
    if (erledige(p, s, amt, { ...v, hilft, grund: fuer === 'eigen' ? 'Das war für die eigenen Leute.' : v.grund }, tue).ok) return;
  }
  if (klamm) x.klamm++;
}

/** Ohne Antwort auf die Grundsatzfrage wartet der Aufbau drei Monate, dann gilt der eigene Stil. */
const EIGENER_STIL = 3;
/** So baut, wer nach dem eigenen Geschmack gehen darf */
export const eigenerStil = (x: Minister): Stadtstil => ministerwerte(x.wer).werte.includes('fortschritt') ? 'neu' : 'alt';
/** Alt oder neu kostet keine Kraft, denn es ist höchstens eine Stadt im Monat und für immer. */
function baueStaedte(p: Partie, s: Staat, tue: Tue): void {
  const x = ministerVon(s, 'wirtschaft'), k = s.kabinett!, { staedte } = k;
  if (!staedteBeimMinister(s)) return;
  const frei = offeneStaedte(p).filter(y => !staedte.behalten.includes(y.name));
  if (!frei.length) return;
  if (staedte.stil === null && k.mitreden !== 'wenig') {
    if (monat(p) < STILFRAGE.ab) return;
    staedte.seit ??= monat(p);
    if (monat(p) < staedte.seit + EIGENER_STIL) return;
  }
  const stil: Stadtstil = staedte.stil === 'alt' || staedte.stil === 'neu' ? staedte.stil : eigenerStil(x!);
  for (const { name } of frei) {
    const { geld, stein } = innenstadtpreis(name, stil);
    if (s.geld - geld < ruecklage(s) + R.stadt || s.vorrat.stein - stein < R.stein) continue;
    if (erledige(p, s, 'wirtschaft', { aktion: { art: 'innenstadt', stadt: name, stil }, text: `${name} ${stil} aufbauen`, grund: staedte.stil === stil ? 'So hast du es bestimmt.' : 'Das ist die eigene Handschrift.', geld }, tue, 'stadt').ok) return;
  }
}
/** Kümmert sich ein Minister um die Innenstädte, oder ist jede Stadt deine Sache? */
export const staedteBeimMinister = (s: Staat): boolean => { const k = kabinettVon(s); return ministerVon(s, 'wirtschaft')?.abgabe === 'machDu' && k.staedte.stil !== 'selbst' && (k.mitreden !== 'viel' || k.staedte.stil !== null); };
/** Wartet die Grundsatzfrage auf eine Antwort? */
export const stilfrageOffen = (p: Partie, s: Staat): boolean => { const k = kabinettVon(s); return monat(p) >= STILFRAGE.ab && staedteBeimMinister(s) && k.mitreden !== 'wenig' && k.staedte.stil === null && offeneStaedte(p).length > 0; };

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
