/**
 * Teil der Schnittstelle: die Gegenkandidatur vor der Wahl, für den Reiter „Wahlkampf“ und die Kundgebung auf der Karte.
 * Hier wird nur gelesen. Keine dieser Abfragen verändert die Partie. Was gilt und was es kostet, steht in `logik/gegner.ts`.
 */
import { geltende, satireplatz, umzug, VOR_DER_STADT } from './kuriosesicht';
import {
  amWahltag, antragProblem, bestand, besterPlatz, besuchProblem, besuchswirkung, buendle, darfScherzen, datum, duellrunde, duellstand, duellSteht, duelltexte, duellwirkung, faelltAus, ganzeProzent, gebaeudeVon, geflunkert, gegenlauf, gegnerkosten, gesetzfaktor, haltungen, hofbezirk, istBelegt, istErledigt, istSorge, istStation, istVomTisch, istVon, kommtAn, landesecho, laufendesWerk,
  missstaende, missstand, mitbringsel, monat, noetig, ofenvorrat, redengrund, reichtText, schonWieder, spalte, stadtlagen, stichwort, streikbezirk, vorschau, vorwurfsgrund, werkrate, zehntelProzent, zeile, zeugensatz, zuHalbieren,
  type Aktion, type Duell, type Duellausgang, type Gegenlauf, type Grund, type Partie, type Staat, type Station, type Vorwurf,
} from './logik';
import { WERKREGEL, WORT } from './werte/amtszeit';
import { figurwerte, type Figur } from './werte/figuren';
import { GEGNER as R, OHNE_FLUNKERN } from './werte/gegner';
import { ABENDTEXTE, DUELLRAHMEN as D, EIGENES_GESETZ, ERINNERUNG, gegnerfigur, GEGNERRAHMEN as T, gegnerworte, NACHSPIEL, REDEN, REDEN_NUECHTERN, SPRUCH_NUECHTERN, UEBERNAHME, UEBERNOMMENTEXTE, VERSPRECHENTEXTE, VORWURFTEXTE, type Duellfrage, type Vorwurfsart } from './werte/gegnertexte';
import { GELAENDE, KARTENBREITE } from './werte/karte';
import { gesetzwerte, GRUPPEN, GRUPPENLISTE, PARLAMENT, PARTEIEN, STIMMUNG, VERSPRECHEN, WAHL, type Gesetz, type Oppositionspartei, type Versprechen } from './werte/politik';
import { schnapswerte, type Schnapsidee } from './werte/schnapsideen';
import { SPIELER } from './werte/staaten';
import { steuerwerte, type Steuer } from './werte/steuern';
import { fuelle, imBezirk, tausender } from './werte/themen';
import { duelleinsatz, vorschlaege, zielVon, type Beraterziel, type Folge } from './weltsicht';

export interface Vorwurfsansicht {
  art: Vorwurfsart;
  /** Worum es geht, in ein, zwei Worten, wie in jeder Rechnung */
  stichwort: string;
  /** Was die Figur sagt. Beim Zeugen steht in `nachsatz`, woran er sich erinnert. */
  text: string; nachsatz: string | null;
  /** Was hilft. Leer, sobald er erledigt ist */
  loesung: string;
  /** Du hast ihn im Radio zugegeben, und er ist noch offen. Dann steht hier, dass er nur noch halb wirkt. */
  zugegeben: string | null;
  /** Ob du im Radio etwas dagegen vorzuweisen hast. Nur von der Ankündigung an, bis du im Studio sitzt */
  radio: string | null;
  /** Nur bei offenen Vorwürfen, die man zählen kann. Bei `ziel` ist er erledigt. */
  balken: { jetzt: number; damals: number; ziel: number } | null;
  /** Was er heute im ganzen Land kostet, auf Zehntel und nie negativ */
  punkte: number;
  stempel: string | null;
  /** Wohin „Zeigen, wo“ führt */
  ziel: Beraterziel | null;
}
export interface Gegenversprechen { /** Was die Figur dazu sagt */ text: string; /** Das Gesetz als Beschluss */ name: string; gesetz: Gesetz; stufe: number; /** Stimmen heute und nötige */ ja: number; noetig: number; /** Warum du es gerade nicht selbst beantragen kannst */ problem: string | null; uebernommen: boolean; /** Was es bringt, wenn du es selbst beschließt oder beschlossen hast */ folge: string }
export interface Redetermin {
  bezirk: number; ort: string; datum: string;
  /** Monate bis dahin. 0 heißt: Diesen Monat wurde geredet, und du kannst noch hinterher. */
  in: number;
  /** Die Rede danach, wenn diese noch zu beantworten ist und die nächste schon feststeht */
  danach: string | null;
  /** Was ein Besuch dort heute bringt und was davon am Wahltag noch übrig ist */
  heute: number; spaeter: number;
  /** Warum sich die Fahrt gerade nicht lohnt oder nicht geht */
  problem: string | null;
}
export interface Gegenstation { bezirk: number; ort: string; datum: string; wie: 'voll' | 'leer' | 'beantwortet' | 'kommt' | 'abgesagt'; /** Ein Besuch in diesem Monat macht die Rede wirkungslos. */ offen: boolean; /** Leer, solange nicht geredet wurde */ rede: string }
/** Eine Karte im Studio. Was sie bringt, was sie kostet und was später kommt, steht vor dem Klick darauf. */
export interface Duellantwort {
  art: 'beleg' | 'ausweichen' | 'zu' | 'dick';
  /** Zeichen und Wort, etwa „✓ Mit Beleg“ */
  rolle: string;
  /** Was du sagst */
  satz: string;
  runde: { wer: 'du' | 'sie' | 'offen'; text: string };
  /** Was sofort geschieht: welche Gruppe sie gewinnt und welche sie kostet. Nie leer */
  folgen: Folge[];
  /** Was später geschieht, mit Monat. Leer, wenn nichts nachkommt */
  spaeter: Folge[];
  aktion: Aktion;
}
/** Das Studio, solange gefragt wird und danach als Ergebnis */
export interface Duellansicht {
  /** Es wird noch gefragt. Dann gibt es `frage` und `antworten`, sonst `ausgang` und `schluss`. */
  laeuft: boolean;
  /** In der Not und bei Fragen nach Hunger und Kälte lacht im Studio niemand. */
  still: boolean;
  /** Laufende Runde ab 1, danach die letzte */
  runde: number; runden: number;
  /** „Runde 2 von 3“ und „1 zu 0“, immer du zuerst */
  rundenzahl: string; stand: string;
  /** Wie jede Runde ausging, in der Reihenfolge der Fragen. null: noch nicht beantwortet */
  verlauf: ('du' | 'sie' | 'offen' | null)[];
  /** Beifall für dich nach der letzten Antwort, 0 bis 100 */
  beifall: number;
  /** Damit beginnt die Sendung. */
  begruessung: string;
  /** `danach` sagt die Moderation, wenn die Figur ihr Versprechen vorgetragen hat. `nachsatz` ist, woran sich ein Zeuge erinnert. */
  frage: { art: Duellfrage; wer: 'gegner' | 'moderation'; text: string; nachsatz: string | null; danach: string | null } | null;
  /** Zwei oder drei. Die Stelle in der Liste ist die Nummer der Antwort. */
  antworten: Duellantwort[];
  /** Was auf deine letzte Antwort geschah */
  letzte: { runde: number; art: Duellantwort['art']; rolle: string; wer: 'du' | 'sie' | 'offen'; saal: string } | null;
  /** Was aus der letzten Rede wird, und woher die Zahlen kommen */
  regel: string; quelle: string;
  ausgang: Duellausgang | null; schluss: string | null;
  /** Was sich bis jetzt bewegt hat und was noch kommt, über alle Antworten */
  bilanz: Folge[];
  /** Zustimmung, als du hineingingst und gleich danach. null, solange gefragt wird und sobald der Monat um ist */
  land: { vorher: string; jetzt: string; /** null: gleich geblieben */ gut: boolean | null } | null;
}
export interface Gegenkandidat {
  partei: Oppositionspartei; ganz: string; kurz: string; von: string; /** „er“ oder „sie“ */ er: string; steckbrief: string; spruch: string; farbe: string;
  laune: 'zuversichtlich' | 'geknickt';
  /** Was Vorwürfe und Reden heute im ganzen Land kosten, auf Zehntel und nie negativ. `reden` ist der Teil der Reden. */
  punkte: number; reden: number;
  /** Karte der Beraterin beim Antritt */
  karte: { titel: string; text: string };
  /** Greift der Höchstwert? */
  gedeckelt: boolean;
  /** Noch kostet dich nichts davon einen Punkt. */
  schonzeit: boolean;
  /** Satz über die Schonzeit oder den Höchstwert */
  ruhe: string;
  /** Offene zuerst, dann die erledigten */
  vorwuerfe: Vorwurfsansicht[];
  versprechen: Gegenversprechen | null;
  naechste: Redetermin | null;
  /** Alle Stationen, die schon feststehen, in der Reihenfolge der Reden */
  reise: Gegenstation[];
  /** null, solange du nicht im Studio warst, auch wenn du die Staatssekretärin geschickt hast. Die Einladung selbst ist eine Entscheidung. */
  duell: Duellansicht | null;
  /** Der Monat des Radioduells für den Kalender, von der Ankündigung an, bis der letzte Satz gesagt ist. Sonst null */
  radio: string | null;
  /** Was zu sagen bleibt, wenn du vor der Wahl gestürzt wurdest. Nur wenn gescherzt werden darf */
  nachSturz: string | null;
}
/** Die Gegenseite am Wahlabend */
export interface Nachspiel {
  partei: Oppositionspartei; ganz: string;
  /** Solange noch ausgezählt wird. Verrät nichts. */
  wartet: string;
  /** In der Not lacht niemand von einem Bild. */
  ruhig: boolean;
  /** Was sie zu deinem Sieg sagt: ein Glückwunsch, oder keiner, wenn du im Radio geflunkert hast. null nach ihrem Sieg */
  sagt: string | null;
  /** Was danach geschieht */
  saetze: string[];
  /** Was schon gilt, wenn du nach der Abwahl weiterspielst, sonst null */
  weiter: string | null;
}
/** Podest auf der Karte. `schild`: Die Rede kommt erst nächsten Monat. `leer`: Du warst da, es hört kaum jemand zu. */
export interface Kundgebung {
  partei: Oppositionspartei; feld: number; bezirk: number; leer: boolean;
  /** Noch ist niemand da, nächsten Monat geht es los. Dann trägt das Podest ein Schild mit dieser Aufschrift. */
  schild: boolean; aufschrift: string;
  /** Satz am Mauszeiger */
  blase: string;
  /** In der Not und während eines Streiks hängen keine Fahnen. Der Hund ist ein Scherz und kommt nur, wenn gescherzt werden darf. */
  fahnen: boolean; hund: boolean;
}

const zehntel = (n: number): number => Math.max(0, Math.round(n * 10) / 10);
/** Rundet die Teile so auf Zehntel, dass sie zusammen genau die gerundete Summe ergeben. Sonst stünde da: 0,2 und 0,2 macht 0,3. */
function aufgeteilt(werte: readonly number[], summe = werte.reduce((n, x) => n + x, 0)): number[] {
  const teile = werte.map(n => Math.floor(n * 10 + 1e-9)), rest = (i: number): number => werte[i] * 10 - teile[i];
  let fehlt = Math.round(summe * 10) - teile.reduce((n, x) => n + x, 0);
  for (const i of teile.map((_, i) => i).sort((a, b) => rest(b) - rest(a))) if (fehlt-- > 0) teile[i]++;
  return teile.map(n => n / 10);
}
const schlimmster = (werte: readonly number[]): number => werte.reduce((a, n, i) => n > werte[a] ? i : a, 0);

const komma = (n: number): string => (Math.round(Math.abs(n) * 10) / 10).toString().replace('.', ',');
const mitZeichen = (n: number): string => `${n < 0 ? '−' : '+'}${komma(n)}`;

/** Wohin „Zeigen, wo“ führt: an den Ort, an dem es am schlimmsten ist */
function zielFuer(p: Partie, s: Staat, { art, was }: Vorwurf): Beraterziel | null {
  const bezirk = (nr: number): Beraterziel => ({ art: 'staat', reiter: 'bezirke', bezirk: nr });
  switch (art) {
    case 'wort': return { art: 'staat', reiter: 'volk' };
    case 'hunger': case 'kaelte': { const ware = art === 'hunger' ? 'nahrung' : 'kohle', rat = vorschlaege(p).find(v => v.problem === ware); return rat && zielVon(p, rat.aktion) || { art: 'handel', ware }; }
    case 'streik': return bezirk(Math.max(0, s.bezirke.findIndex(b => b.streik)));
    case 'steuer': return { art: 'staat', reiter: 'steuern', steuer: was as Steuer };
    case 'zensur': return { art: 'staat', reiter: 'parlament', gesetz: 'presse' };
    case 'zeuge': return bezirk(s.bezirke.findIndex(b => b.name === figurwerte(was as Figur).bezirk));
    case 'truemmer': { const nr = schlimmster(missstaende(p, s, art)), g = gebaeudeVon(p, s.nr).find(x => x.typ === 'ruine' && !x.bau && p.bezirk[x.feld] === nr); return g ? { art: 'raeumen', gebaeude: g.nr, feld: g.feld } : null; }
    case 'hoefe': { const nr = hofbezirk(p, s), feld = nr < 0 ? -1 : besterPlatz(p, s.nr, 'bauernhof', nr); return feld < 0 ? bezirk(schlimmster(missstaende(p, s, art))) : { art: 'bauen', typ: 'bauernhof', feld }; }
    // Das große Werk zeigt die Karte selbst.
    case 'schnaps': case 'kurios': case 'baustelle': case 'krieg': case 'zoll': return null;
    default: return bezirk(schlimmster(missstaende(p, s, art)));
  }
}

/** Wie die Prüfung deines Worts ein Jahr nach der letzten Wahl ausging. null, wenn es keins gab oder du es nur nicht nachgeholt hast */
function wortVonDamals(p: Partie, { amtszeit: a }: Staat): { titel: string; wie: 'gehalten' | 'gebrochen'; monat: number; jahr: string } | null {
  const c = a && p.chronik.find(x => (x.anlass === 'gehalten' || x.anlass === 'gebrochen') && x.monat === a.seit + WORT.nach && x.was !== undefined);
  return c ? { titel: VERSPRECHEN[c.was as Versprechen].titel, wie: c.anlass as 'gehalten' | 'gebrochen', monat: c.monat, jahr: datum(a.seit).split(' ').at(-1)! } : null;
}
/** Womit die Figur antritt. Beim zweiten Mal und nach einem gehaltenen Wort weiß sie das noch. */
function antrittssatz(p: Partie, s: Staat, partei: Oppositionspartei, ernst: boolean): string {
  const E = ERINNERUNG, wort = wortVonDamals(p, s), wieder = s.amtszeit?.geschlagen.includes(partei), satz = wieder ? ernst ? E.zurueck : `${E.zurueck} ${E.zurueckWitz}` : ernst ? SPRUCH_NUECHTERN : gegnerfigur(partei).antritt;
  return wort?.wie === 'gehalten' ? `${satz} ${fuelle(E.gehalten, wort)}` : satz;
}
/** Was der leeren Baustelle fehlt: Geld oder nur ein Wort von dir */
function baustellenmangel(p: Partie, s: Staat): string {
  const w = laufendesWerk(s);
  return !w || w.halt ? ERINNERUNG.ja : fuelle(ERINNERUNG.geld, { n: Math.ceil(werkrate(p, s, w).preis + WERKREGEL.reserve) });
}

/** `zahl` steht im Satz der Figur. Im Büro ist es die vom Antritt, der Stand von heute steht darunter. */
function vorwurf(p: Partie, s: Staat, v: Vorwurf, partei: Oppositionspartei, ernst: boolean, punkte: number, radio: string | null = null, zahl = v.damals): Vorwurfsansicht {
  const { art, was, war, damals } = v, offen = v.weg === undefined, { er } = gegnerfigur(partei), texte = VORWURFTEXTE[art], ziel = Math.floor(damals * R.geloest + 1e-9), zeuge = art === 'zeuge' ? figurwerte(was as Figur) : null;
  const werte = {
    er, ziel, monat: datum(war), frist: datum(s.politik.wahl - 1), anfang: p.anfang.truemmer, kasse: Math.floor(s.geld), zeuge: zeuge?.name, im: imBezirk(zeuge?.bezirk ?? s.bezirke[art === 'hoefe' ? schlimmster(missstaende(p, s, art)) : 0].name),
    n: art === 'steuer' && offen ? s.steuern[was as Steuer] : art === 'krieg' ? tausender(zahl) : zahl,
    // Wie lange die Nahrung reicht, steht hier im selben Satz wie an der Ampel.
    ...(art === 'hunger' && { stand: s.hunger >= 0.05 ? T.hungrig : reichtText('Die Nahrung', vorschau(p, s.nr).reicht.nahrung) }), ...(art === 'kaelte' && { soll: ofenvorrat(p, s), da: Math.floor(s.vorrat.kohle) }),
    ...(art === 'steuer' && { steuer: steuerwerte(was as Steuer).name, ueblich: steuerwerte(was as Steuer).ueblich }), ...(art === 'baustelle' && { n: (v.weg ?? monat(p)) - war, ware: baustellenmangel(p, s) }),
    titel: art === 'wort' ? VERSPRECHEN[was as Versprechen].titel : art === 'schnaps' ? schnapswerte(was as Schnapsidee).titel : '',
  };
  // Hielt dein Wort nur bis zum Jahr danach, hat die Figur den Zettel noch.
  const damalsWort = art === 'wort' ? wortVonDamals(p, s) : null, satz = damalsWort?.monat === war ? fuelle(`${ERINNERUNG.gebrochen}${ernst ? '' : ` ${ERINNERUNG.gebrochenWitz}`}`, damalsWort) : fuelle(ernst ? texte.nuechtern : texte[partei], werte);
  return {
    art, stichwort: stichwort(v), text: schonWieder(s, v) ? fuelle(ERINNERUNG.wieder, { text: satz }) : satz, nachsatz: zeuge && !ernst ? zeugensatz(s, v) : null,
    // Eine Schnapsidee ist auch ohne dein Zutun irgendwann vergessen. Dann steht da, warum.
    zugegeben: offen && v.zu ? T.halb : null, radio, loesung: offen ? fuelle(texte.loesung, werte) : art !== 'schnaps' ? '' : v.weg! - war >= R.schnapsMonate ? T.verjaehrt : T.kasseVoll,
    balken: offen && istSorge(art) ? { jetzt: missstand(p, s, art), damals, ziel } : null, punkte, stempel: offen ? null : T.stempel, ziel: offen ? zielFuer(p, s, v) : null,
  };
}

function versprechen(p: Partie, s: Staat, partei: Oppositionspartei, { gesetz, stufe }: { gesetz: Gesetz; stufe: number }, ernst: boolean): Gegenversprechen {
  const q = s.politik, name = gesetzwerte(gesetz).stufen[stufe].beschluss, uebernommen = q.gesetze[gesetz] === stufe, eigen = EIGENES_GESETZ[partei];
  const laeuft = q.antrag?.gesetz === gesetz && q.antrag.stufe === stufe, am = laeuft ? q.antrag!.am : monat(p) + PARLAMENT.beratung;
  const text = uebernommen ? UEBERNOMMENTEXTE[ernst ? 'nuechtern' : partei] : VERSPRECHENTEXTE[!ernst && eigen.gesetz === gesetz && eigen.stufe === stufe ? partei : 'sonst'];
  return {
    text: fuelle(text, { gesetz: name }), name, gesetz, stufe, uebernommen, folge: fuelle(uebernommen ? T.uebernommen : laeuft ? T.uebernehmenLaeuft : T.uebernehmenFolge, { ...gegnerworte(partei), datum: datum(am) }), ja: haltungen(p, s, gesetz, stufe).reduce((n, x) => n + x.ja, 0), noetig: noetig(gesetz),
    // Eine Abstimmung am Wahltag kommt zu spät.
    problem: uebernommen ? null : am >= q.wahl ? T.uebernehmenZuSpaet : laeuft ? null : antragProblem(p, s, gesetz, stufe),
  };
}

/* ---------- Radioduell ---------- */

/** Zahlen und Namen für die Sätze im Studio, Stand heute */
function studioworte(p: Partie, s: Staat, g: Gegenlauf, frage: Duellfrage): Partial<Record<string, string | number>> {
  const { kurz } = gegnerfigur(g.partei), v = g.vorwuerfe.find(x => x.art === frage), haeuser = (liste: readonly number[]) => liste.reduce((a, b) => a + b, 0);
  if (frage === 'stolz') return { anfang: haeuser(p.anfang.wohnungen), n: haeuser(bestand(p, s).wohnungen) };
  if (g.versprechen && (frage === 'zukunft' || frage === 'uebernommen')) {
    const { gesetz, stufe } = g.versprechen;
    return { kurz, kosten: Math.round(s.einwohner * (gesetzwerte(gesetz).stufen[stufe].kosten ?? 0) * gesetzfaktor(p)), monat: datum(s.politik.wechsel[gesetz]?.seit ?? monat(p)), ja: haltungen(p, s, gesetz, stufe).reduce((n, x) => n + x.ja, 0), noetig: noetig(gesetz) };
  }
  if (!v) return { kurz };
  const { art, was, war, damals } = v, n = istSorge(art) ? missstand(p, s, art) : art === 'steuer' ? s.steuern[was as Steuer] : art === 'baustelle' ? s.werke?.at(-1)?.stand ?? 0 : 0;
  return {
    kurz, damals, n, monat: datum(war), heute: n > 1 ? `noch ${n}` : n ? 'nur noch einer' : 'keiner mehr', kasse: Math.floor(s.geld), anfang: p.anfang.truemmer, weg: (art === 'truemmer' ? p.anfang.truemmer : damals) - n,
    ...(art === 'steuer' && { steuer: steuerwerte(was as Steuer).name }), ...(art === 'zeuge' && { zeuge: figurwerte(was as Figur).name }), ...(art === 'schnaps' && { titel: schnapswerte(was as Schnapsidee).titel }),
  };
}

/** Was dir für einen Beleg noch fehlt. Nach Erledigtem fragt im Radio niemand, solange noch etwas offen ist. */
function fuersRadio(p: Partie, s: Staat, g: Gegenlauf, v: Vorwurf): string | null {
  return v.art === 'kurios' || istVomTisch(p, s, v) ? null : istBelegt(p, s, g, v.art) ? T.radioBeleg : istSorge(v.art) ? fuelle(T.radioHalb, { n: Math.floor(v.damals * R.beleg) }) : T.radioOhne;
}

/** Dein Satz zu einem Beleg. War etwas erledigt und ist es heute nicht mehr, nennt er keine Zahl, die dagegen spricht. */
function belegsatz(p: Partie, s: Staat, g: Gegenlauf, frage: Duellfrage, ernst: boolean): string {
  const v = g.vorwuerfe.find(x => x.art === frage), worte = studioworte(p, s, g, frage);
  if (v?.weg !== undefined && v.art !== 'zeuge' && !(istSorge(v.art) ? missstand(p, s, v.art) <= v.damals * R.beleg : istErledigt(p, s, v) && (v.art !== 'baustelle' || !!laufendesWerk(s)))) return fuelle(D.belegFrueher, { ...worte, monat: datum(v.weg) });
  return v?.art === 'schnaps' && s.geld < R.schnapsKasse ? D.belegVerjaehrt : fuelle(duelltexte(g, frage, ernst).beleg, worte);
}

/** Was eine Antwort bewegt, so wie es ankommt, und was einen Monat später dazukommt */
function duellfolgen(s: Staat, g: Gegenlauf, nr: number, antwort: number): Pick<Duellantwort, 'folgen' | 'spaeter'> {
  const d = g.duell!, { fragen, belege } = d, { gruppe } = gegnerfigur(g.partei), wirkt = duellwirkung(g, belege[nr], antwort), v = antwort === 1 ? zuHalbieren(g, fragen[nr]) : undefined, halb = v && zehntel(gegnerkosten(s, vorwurfsgrund(g, v)) * (1 - R.zugegeben)), land = landesecho({ ...d, antworten: [...d.antworten, antwort] }) - landesecho(d);
  const folgen = GRUPPENLISTE.filter(x => wirkt[x]).map((x): Folge => ({ text: fuelle(x === gruppe ? '{gruppe} {zahl}' : D.folge[wirkt[x]! > 0 ? 'freude' : 'aerger'], { gruppe: GRUPPEN[x].name, zahl: mitZeichen(kommtAn(s, wirkt[x]!)) }), gut: wirkt[x]! > 0 })).sort((a, b) => Number(b.gut) - Number(a.gut));
  if (land) folgen.push({ text: fuelle(D.folge[land > 0 ? 'gewonnen' : 'verloren'], { zahl: mitZeichen(kommtAn(s, land)) }), gut: land > 0 });
  if (v) folgen.push({ text: fuelle(halb ? D.folge.halbPunkte : D.folge.halb, { ...gegnerworte(g.partei), punkte: komma(halb!) }), gut: true });
  return {
    folgen, spaeter: antwort === 2 ? [
      { text: fuelle(D.folge.spaeter, { monat: datum(g.wahl - R.duell + 1).split(' ')[0], gruppe: GRUPPEN[gruppe].name, zahl: mitZeichen(R.staerke * R.studio.geprueft) }), gut: false },
      { text: fuelle(D.folge.wahltag, { gruppe: GRUPPEN[gruppe].name, zahl: mitZeichen(amWahltag(1, wirkt[gruppe]!, land)) }), gut: false },
      { text: fuelle(D.folge.groll, { wer: PARTEIEN[g.partei].wer, monate: R.groll }), gut: false },
    ] : [],
  };
}

const ROLLEN = ['beleg', 'zu', 'dick'] as const;
const rolleVon = ({ belege }: Duell, nr: number, antwort: number): Duellantwort['art'] => antwort || belege[nr] ? ROLLEN[antwort] : 'ausweichen';

/** Über Hunger und Kälte scherzt auch im Studio niemand. */
function duellansicht(p: Partie, s: Staat, g: Gegenlauf, ernst: boolean, not: boolean): Duellansicht | null {
  const d = g.duell, m = monat(p), worte = gegnerworte(g.partei);
  if (!d || d.vertreten) return null;
  const { fragen, belege, antworten } = d, nr = antworten.length, ohneWitz = (i: number) => OHNE_FLUNKERN.includes(fragen[i]), laeuft = m === g.wahl - R.duell && nr < fragen.length, frage = fragen[nr], { du, sie, ausgang } = duellstand(d), stand = fuelle(D.stand, { du, sie });
  const karte = (antwort: number): Duellantwort => {
    const art = rolleVon(d, nr, antwort), wer = duellrunde({ ...d, antworten: [...antworten, antwort] }, nr);
    return {
      art, rolle: D.rolle[art], runde: { wer, text: fuelle(D.runde[wer], worte) }, ...duellfolgen(s, g, nr, antwort), aktion: { art: 'duell', runde: nr + 1, antwort },
      satz: art === 'beleg' ? belegsatz(p, s, g, frage, ernst) : art === 'ausweichen' ? D[ernst || ohneWitz(nr) ? 'ausweichenNuechtern' : 'ausweichen'][nr] : fuelle(duelltexte(g, frage, ernst)[art] ?? '', studioworte(p, s, g, frage)),
    };
  };
  const stelle = (): NonNullable<Duellansicht['frage']> => {
    const v = g.vorwuerfe.find(x => x.art === frage) ?? (frage === 'kurios' ? { art: frage, war: g.seit, damals: 1 } : null), eigene = { art: frage, wer: 'gegner' as const, nachsatz: null, danach: null };
    if (v) {
      // Es gilt die Zahl von heute. Nur was längst vom Tisch ist, liest die Figur noch vom alten Zettel ab, und dabei fällt es ihr auf.
      const alt = v.art !== 'kurios' && istVomTisch(p, s, v), { text, nachsatz } = vorwurf(p, s, alt ? { ...v, weg: v.weg ?? m } : v, g.partei, ernst, 0, null, istSorge(v.art) && !alt ? missstand(p, s, v.art) : v.damals);
      return alt ? { ...eigene, text: `${text} ${fuelle(D.erledigt[ernst || ohneWitz(nr) ? 'nuechtern' : g.partei], { monat: datum(g.seit) })}` } : { ...eigene, text, nachsatz };
    }
    const genug = belege[nr] ? '' : `${D.genugZahlen} `;
    if (g.versprechen && (frage === 'zukunft' || frage === 'uebernommen')) return { ...eigene, text: versprechen(p, s, g.partei, g.versprechen, ernst).text, danach: genug + D.zukunftsfrage };
    return { ...eigene, wer: 'moderation', text: frage === 'ausblick' ? genug + D.ausblickfrage : D[ernst ? 'stolzfrageNuechtern' : 'stolzfrage'] };
  };
  const letzte = (i: number): NonNullable<Duellansicht['letzte']> => { const art = rolleVon(d, i, antworten[i]); return { runde: i + 1, art, rolle: D.rolle[art], wer: duellrunde(d, i), saal: fuelle((ernst || ohneWitz(i) ? D.saalNuechtern : D.saal)[art][i], worte) }; };
  // Gewonnen ist gewonnen, auch wenn du danach gehst.
  const ende = ausgang === 'gut' ? geflunkert(g) ? 'dick' : 'gut' : nr < fragen.length ? 'weg' : ausgang, { worte: zahlen, einsatz } = duelleinsatz(s, g), reicht = (n: number) => n + fragen.length - nr >= R.studio.sieg;
  const vorher = zehntelProzent(d.vorher ?? 0), jetzt = zehntelProzent(s.politik.zustimmung), prozent = (n: number): string => `${n.toFixed(1).replace('.', ',')} %`, regel = ausgang !== 'offen' ? D.regel[ausgang] : reicht(du) ? einsatz : reicht(sie) ? D.regel.knapp : D.regel.niemand;
  return {
    laeuft, still: not || laeuft && ohneWitz(nr), runde: Math.min(nr + 1, fragen.length), runden: fragen.length, rundenzahl: fuelle(D.rundenzahl, { n: Math.min(nr + 1, fragen.length), von: fragen.length }), stand, verlauf: fragen.map((_, i) => i < nr ? duellrunde(d, i) : null),
    beifall: nr ? R.studio.beifall[rolleVon(d, nr - 1, antworten[nr - 1])] : R.studio.beifall.anfang, begruessung: fuelle(ernst ? D.begruessungNuechtern : D.begruessung, worte),
    frage: laeuft ? stelle() : null, antworten: laeuft ? [0, 1, ...(OHNE_FLUNKERN.includes(frage) ? [] : [2])].map(karte) : [], letzte: nr ? letzte(nr - 1) : null,
    regel: fuelle(regel, zahlen), quelle: fuelle(D.quelle, { datum: datum(m) }),
    ausgang: laeuft ? null : ausgang, schluss: laeuft ? null : fuelle((ernst ? D.schlussNuechtern : D.schluss)[ende], { ...worte, stand }), bilanz: duellbilanz(s, g, belege),
    land: laeuft || d.vorher === undefined || m > g.wahl - R.duell ? null : { vorher: prozent(vorher), jetzt: prozent(jetzt), gut: jetzt === vorher ? null : jetzt > vorher },
  };
}

/** Alles zusammen, was deine Antworten bewegt haben. Was noch kommt, steht mit Monat da. */
function duellbilanz(s: Staat, g: Gegenlauf, belege: readonly boolean[]): Folge[] {
  const d = g.duell!, summe = new Map<string, number>(), { gruppe } = gegnerfigur(g.partei), juni = datum(g.wahl - 1).split(' ')[0], liste: Folge[] = [], n = geflunkert(g), land = kommtAn(s, landesecho(d));
  d.antworten.forEach((a, i) => { for (const [x, um] of Object.entries(duellwirkung(g, belege[i], a))) summe.set(x, (summe.get(x) ?? 0) + kommtAn(s, um)); });
  for (const x of GRUPPENLISTE) if (summe.get(x)) liste.push({ text: `${GRUPPEN[x].name} ${mitZeichen(summe.get(x)!)}`, gut: summe.get(x)! > 0 });
  if (land) liste.push({ text: fuelle(D.folge.zugehoert, { zahl: mitZeichen(land) }), gut: land > 0 });
  for (const v of g.vorwuerfe) if (v.zu) liste.push({ text: fuelle(D.folge.zugegeben, { stichwort: stichwort(v) }), gut: true });
  if (faelltAus(g, g.wahl - 1)) liste.push({ text: fuelle(D.folge.rede, { monat: juni }), gut: true });
  const bleibt = amWahltag(n, summe.get(gruppe) ?? 0, land);
  if (n) liste.push({ text: fuelle(D.folge.spaeter, { monat: juni, gruppe: GRUPPEN[gruppe].name, zahl: mitZeichen(n * R.staerke * R.studio.geprueft) }), gut: false }, { text: fuelle(D.folge.wahltag, { gruppe: GRUPPEN[gruppe].name, zahl: mitZeichen(bleibt) }), gut: bleibt > 0 }, { text: fuelle(D.folge.groll, { wer: PARTEIEN[g.partei].wer, monate: R.groll }), gut: false });
  return liste;
}

/** Was als Nächstes zu tun ist: Eine Rede dieses Monats geht vor, denn im nächsten ist sie nicht mehr zu beantworten. */
function termin(p: Partie, s: Staat, alle: readonly Station[], g: Gegenlauf): Redetermin | null {
  const reise = alle.filter(r => !faelltAus(g, r.monat)), m = monat(p), heute = besuchswirkung(s), jetzt = reise.find(r => r.monat === m && istStation(s, r.bezirk, m)), spaeter = reise.find(r => r.monat > m), r = jetzt ?? spaeter;
  return r ? {
    bezirk: r.bezirk, ort: s.bezirke[r.bezirk].name, datum: datum(r.monat), in: r.monat - m, heute, spaeter: Math.round(heute * STIMMUNG.nachhallGut ** (s.politik.wahl - m - 1)),
    danach: jetzt && spaeter ? fuelle(T.danach, { ort: s.bezirke[spaeter.bezirk].name, datum: datum(spaeter.monat) }) : null,
    problem: r.leer ? T.schonDa : r.monat > m + 1 ? fuelle(T.zuFrueh, { datum: datum(r.monat - 1) }) : besuchProblem(p, s, r.bezirk),
  } : null;
}

/** Wer gegen dich antritt und womit. null, solange niemand antritt, nach der Wahl, im Spiel ohne Wahlen und im Testlauf Europa. `nuechtern` heißt: Der Schalter „Satire“ ist aus. */
export function gegner(p: Partie, nuechtern: boolean): Gegenkandidat | null {
  const s = p.staaten[SPIELER], g = gegenlauf(s), m = monat(p);
  if (!g) return null;
  const { partei, vorwuerfe, reise } = g, { ganz, kurz, von, er, steckbrief } = gegnerfigur(partei), still = !darfScherzen(p, s), ernst = nuechtern || still, beginn = g.wahl - R.reden[0], schonzeit = m < beginn;
  const offen = vorwuerfe.filter(v => v.weg === undefined), wirksam = offen.filter(v => v.art !== 'kurios').length, kosten = gegnerkosten(s);
  const zettel = [...offen, ...vorwuerfe.filter(v => v.weg !== undefined)], [reden, ...je] = aufgeteilt([redengrund(g), ...zettel.map(v => vorwurfsgrund(g, v))].map(x => Math.max(0, gegnerkosten(s, x))), zehntel(kosten));
  return {
    partei, ganz, kurz, von, er, farbe: PARTEIEN[partei].farbe, steckbrief: ernst ? `${steckbrief.slice(0, steckbrief.indexOf('.') + 1)}${nuechtern ? '' : ` ${fuelle(T.nuechtern, { er })}`}` : steckbrief, spruch: antrittssatz(p, s, partei, ernst),
    // Geknickt ist, wem du etwas weggenommen hast oder wer im Radio verlor. In der Not lacht niemand vom Plakat.
    laune: still || g.duell && duellstand(g.duell).ausgang === 'gut' || offen.length * 2 <= vorwuerfe.length ? 'geknickt' : 'zuversichtlich',
    punkte: zehntel(kosten), reden, gedeckelt: kosten >= R.deckel - 1e-6, schonzeit,
    ruhe: schonzeit && wirksam ? fuelle(T.ruhe, { datum: datum(beginn), hoechstens: String(zehntel(R.staerke * R.jeMonat * R.reden[0] * wirksam)).replace('.', ',') }) : fuelle(T.deckel, { deckel: R.deckel }),
    karte: { titel: fuelle(T.ratTitel, { ganz }), text: fuelle(wirksam || vorwuerfe.length > offen.length ? schonzeit ? T.ratText : T.ratTextSpaet : T.ratTextLeer, { ...gegnerworte(partei), datum: datum(beginn) }) },
    vorwuerfe: zettel.map((v, i) => vorwurf(p, s, v, partei, ernst, je[i], g.duell || !duellSteht(g, m) ? null : fuersRadio(p, s, g, v))),
    versprechen: g.versprechen ? versprechen(p, s, partei, g.versprechen, ernst) : null,
    naechste: termin(p, s, reise, g), duell: duellansicht(p, s, g, ernst, still), radio: duellSteht(g, m) ? datum(g.wahl - R.duell).split(' ')[0] : null,
    reise: reise.map((r): Gegenstation => ({
      bezirk: r.bezirk, ort: s.bezirke[r.bezirk].name, datum: datum(r.monat), wie: faelltAus(g, r.monat) ? 'abgesagt' : r.leer ? 'leer' : r.beantwortet ? 'beantwortet' : r.monat > m ? 'kommt' : 'voll', offen: istStation(s, r.bezirk, m),
      rede: r.monat > m || faelltAus(g, r.monat) ? '' : ((ernst ? REDEN_NUECHTERN : REDEN[partei])[(R.reden as readonly number[]).indexOf(g.wahl - r.monat)] ?? REDEN_NUECHTERN[0]).ganz,
    })),
    nachSturz: p.ende?.art === 'gestuerzt' && !ernst ? fuelle(ABENDTEXTE.sturz, { ganz }) : null,
  };
}

/* ---------- Wahlabend ---------- */

/** Zu welchem Gesetz es nach der Abwahl einen eigenen Satz gibt */
const eigenerSatz = (k: string): k is keyof typeof UEBERNAHME => Object.hasOwn(UEBERNAHME, k);

/** Wie der Wahlabend für die Gegenseite ausging. null, wenn bei dieser Wahl niemand gegen dich antrat */
export function nachspiel(p: Partie, { monat: wann, anteil, gewonnen, rechnung }: NonNullable<Staat['politik']['letzteWahl']>, nuechtern: boolean): Nachspiel | null {
  const s = p.staaten[SPIELER], g = s.gegner;
  if (g?.wahl !== wann) return null;
  const { partei } = g, worte = gegnerworte(partei), ruhig = !darfScherzen(p, s), ernst = nuechtern || ruhig, texte = NACHSPIEL[ernst ? 'nuechtern' : partei], neu = mitbringsel(s, wann), wer = { partei, ganz: worte.ganz, wartet: fuelle(texte.wartet, worte), ruhig };
  const punkte = zehntel(-rechnung.gruende.reduce((n, [text, zahl]) => n + (istVon(partei, text) ? zahl : 0), 0)), nichts = punkte ? '' : fuelle(ABENDTEXTE.nichts, worte);
  const luegt = geflunkert(g) > 0, d = g.duell && duellstand(g.duell), radio = !d ? '' : g.duell!.vertreten ? ABENDTEXTE.duellVertreten : fuelle(ABENDTEXTE.duell[d.ausgang], { ...worte, stand: fuelle(D.stand, d) });
  if (gewonnen) return { ...wer, sagt: luegt ? texte.grollt : fuelle(texte.gratuliert, { p: ganzeProzent(anteil) }), saetze: [nichts, radio, luegt ? fuelle(ABENDTEXTE.groll, { wer: PARTEIEN[partei].wer }) : g.versoehnt ? fuelle(ABENDTEXTE.gratulation, worte) : '', texte.zusatz].filter(Boolean), weiter: null };
  const gesetz = neu ? gesetzwerte(neu.gesetz).stufen[neu.stufe].beschluss : '', eigen = neu ? `${neu.gesetz}/${neu.stufe}` : '';
  // Verglichen wird, was auf dem Schirm steht. Sonst wäre der Satz manchmal eine Ausrede.
  const luecke = zehntel(WAHL.noetig - zehntelProzent(anteil)), zahl = (n: number): string => n.toFixed(1).replace('.', ',');
  return {
    ...wer, sagt: null, weiter: neu && fuelle(ABENDTEXTE.weiter, { gesetz }),
    saetze: [fuelle(UEBERNAHME[!neu ? 'ohne' : ernst ? 'nuechtern' : eigenerSatz(eigen) ? eigen : 'sonst'], { ...worte, gesetz }), punkte >= luecke ? fuelle(ABENDTEXTE.gefehlt, { luecke: zahl(luecke), punkte: zahl(punkte), kurz: worte.kurz }) : nichts, radio].filter(Boolean),
  };
}

/**
 * Fasst am Wahlabend alles, was die Gegenseite gekostet hat, in einer Zeile zusammen, und alles aus dem Radioduell in einer zweiten. Die Einzelposten ergeben auch gerundet genau ihre Zeile.
 * Warst du im Studio, steht die zweite immer da, auch wenn davon kaum etwas übrig ist.
 */
export function fasseGegenseite(p: Partie, wahl: number, gruende: readonly Grund[]): { text: string; zahl: number; immer?: boolean; posten?: { text: string; zahl: number }[] }[] {
  const g = p.staaten[SPIELER].gegner, da = g?.wahl === wahl ? g : undefined, d = da?.duell?.vertreten ? undefined : da?.duell, zeilen = buendle(da?.partei, gruende.map(([text, zahl]) => ({ text, zahl })));
  if (d && !zeilen.some(x => x.text === T.duell)) zeilen.push({ text: T.duell, zahl: 0, ihre: [] });
  return zeilen.map(({ text, zahl, ihre }) => {
    if (!ihre) return { text, zahl };
    const vz = zahl < 0 ? -1 : 1, teile = aufgeteilt(ihre.map(x => vz * x.zahl)), funk = text === T.duell, posten = ihre.map((x, i) => ({ text: !funk ? x.text.slice(text.length + 2) : x.text === text ? ABENDTEXTE.duellAntworten : x.text, zahl: vz * teile[i] })).filter(x => x.zahl);
    // Ein einziger Posten aus dem Radio wäre dieselbe Zeile noch einmal.
    return funk ? { text: d ? fuelle(ABENDTEXTE.duellZeile, { stand: fuelle(D.stand, duellstand(d)) }) : text, zahl, immer: !!d, posten: posten.length > 1 ? posten : [] } : { text, zahl, posten };
  });
}

/** Wo gerade ein Podest steht: diesen Monat, sonst schon für den nächsten. Sucht jedes Mal neu, also nicht in jedem Bild fragen. null, wenn niemand redet oder kein Platz ist */
export function kundgebung(p: Partie, nuechtern = false): Kundgebung | null {
  const s = p.staaten[SPIELER], g = gegenlauf(s), m = monat(p), r = g?.reise.find(x => x.monat === m) ?? g?.reise.find(x => x.monat === m + 1);
  if (!g || !r || faelltAus(g, r.monat)) return null;
  const { kurz, ihn } = gegnerfigur(g.partei), im = imBezirk(s.bezirke[r.bezirk].name), fahnen = darfScherzen(p, s) && streikbezirk(p, s) < 0, lustig = fahnen && !nuechtern, leer = !!(r.leer || r.beantwortet), schild = r.monat > m;
  const blase = schild ? leer ? T.schonDa : `${fuelle(T.terminRede, { kurz, im })}. ${T.terminRedeText}` : fuelle(!lustig ? T.blaseNuechtern : leer ? T.blaseLeer : T.blase, { kurz, im, ihn });
  const belegt = new Set([...geltende(p).filter(k => k.feld >= 0).map(k => k.feld), ...umzug(p)?.felder ?? []]);
  const amBerg = (f: number): boolean => [-1, 0, 1].some(b => [-1, 0, 1].some(a => p.gelaende[f + b * KARTENBREITE + a] === GELAENDE.gebirge));
  // Vor der größten Stadt des Bezirks, und wenn dort alles voll ist, vor der nächsten. Am Hang stünden die Bänke schief, also dort nur zur Not.
  for (const { feld: stadt } of stadtlagen(p, SPIELER).filter(x => x.bezirk === r.bezirk).sort((a, b) => b.haeuser - a.haeuser)) {
    const suche = (hang: boolean): number => satireplatz(p, [spalte(stadt), zeile(stadt)], GELAENDE.gras, VOR_DER_STADT, belegt, f => p.bezirk[f] === r.bezirk && (hang || !amBerg(f))), eben = suche(false), feld = eben >= 0 ? eben : suche(true);
    if (feld >= 0) return { partei: g.partei, feld, bezirk: r.bezirk, leer, schild, aufschrift: fuelle(T.schild, { kurz }), blase, fahnen, hund: leer && lustig };
  }
  return null;
}
