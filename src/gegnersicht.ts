/**
 * Teil der Schnittstelle: die Gegenkandidatur vor der Wahl, für den Reiter „Wahlkampf“ und die Kundgebung auf der Karte.
 * Hier wird nur gelesen. Keine dieser Abfragen verändert die Partie. Was gilt und was es kostet, steht in `logik/gegner.ts`.
 */
import { geltende, satireplatz, umzug, VOR_DER_STADT } from './kuriosesicht';
import {
  antragProblem, besterPlatz, besuchProblem, besuchswirkung, buendle, darfScherzen, datum, ganzeProzent, gebaeudeVon, gegenlauf, gegnerkosten, haltungen, hofbezirk, istSorge, istStation, istVon, missstaende, missstand, mitbringsel, monat, noetig, ofenvorrat, redengrund, reichtText, spalte, stadtlagen, stichwort, streikbezirk,
  vorschau, vorwurfsgrund, zehntelProzent, zeile, zeugensatz, type Grund, type Partie, type Staat, type Station, type Vorwurf,
} from './logik';
import { figurwerte, type Figur } from './werte/figuren';
import { GEGNER as R } from './werte/gegner';
import { ABENDTEXTE, EIGENES_GESETZ, gegnerfigur, GEGNERRAHMEN as T, gegnerworte, NACHSPIEL, REDEN, REDEN_NUECHTERN, SPRUCH_NUECHTERN, UEBERNAHME, UEBERNOMMENTEXTE, VERSPRECHENTEXTE, VORWURFTEXTE, type Vorwurfsart } from './werte/gegnertexte';
import { GELAENDE, KARTENBREITE } from './werte/karte';
import { gesetzwerte, PARLAMENT, PARTEIEN, STIMMUNG, VERSPRECHEN, WAHL, type Gesetz, type Oppositionspartei, type Versprechen } from './werte/politik';
import { schnapswerte, type Schnapsidee } from './werte/schnapsideen';
import { SPIELER } from './werte/staaten';
import { steuerwerte, type Steuer } from './werte/steuern';
import { fuelle, imBezirk } from './werte/themen';
import { vorschlaege, zielVon, type Beraterziel } from './weltsicht';

export interface Vorwurfsansicht {
  art: Vorwurfsart;
  /** Worum es geht, in ein, zwei Worten, wie in jeder Rechnung */
  stichwort: string;
  /** Was die Figur sagt. Beim Zeugen steht in `nachsatz`, woran er sich erinnert. */
  text: string; nachsatz: string | null;
  /** Was hilft. Leer, sobald er erledigt ist */
  loesung: string;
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
export interface Gegenstation { bezirk: number; ort: string; datum: string; wie: 'voll' | 'leer' | 'beantwortet' | 'kommt'; /** Ein Besuch in diesem Monat macht die Rede wirkungslos. */ offen: boolean; /** Leer, solange nicht geredet wurde */ rede: string }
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
  /** Der Glückwunsch in ihren Worten, null nach ihrem Sieg */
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
function aufgeteilt(werte: readonly number[], summe: number): number[] {
  const teile = werte.map(n => Math.floor(Math.max(0, n) * 10 + 1e-9)), rest = (i: number): number => werte[i] * 10 - teile[i];
  let fehlt = Math.round(zehntel(summe) * 10) - teile.reduce((n, x) => n + x, 0);
  for (const i of teile.map((_, i) => i).sort((a, b) => rest(b) - rest(a))) if (fehlt-- > 0) teile[i]++;
  return teile.map(n => n / 10);
}
const schlimmster = (werte: readonly number[]): number => werte.reduce((a, n, i) => n > werte[a] ? i : a, 0);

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
    case 'schnaps': case 'kurios': return null;
    default: return bezirk(schlimmster(missstaende(p, s, art)));
  }
}

function vorwurf(p: Partie, s: Staat, v: Vorwurf, partei: Oppositionspartei, ernst: boolean, punkte: number): Vorwurfsansicht {
  const { art, was, war, damals } = v, offen = v.weg === undefined, { er } = gegnerfigur(partei), texte = VORWURFTEXTE[art], ziel = Math.floor(damals * R.geloest + 1e-9), zeuge = art === 'zeuge' ? figurwerte(was as Figur) : null;
  const werte = {
    er, ziel, monat: datum(war), frist: datum(s.politik.wahl - 1), anfang: p.anfang.truemmer, kasse: Math.floor(s.geld), zeuge: zeuge?.name, im: imBezirk(zeuge?.bezirk ?? s.bezirke[art === 'hoefe' ? schlimmster(missstaende(p, s, art)) : 0].name),
    n: art === 'steuer' && offen ? s.steuern[was as Steuer] : damals,
    // Wie lange die Nahrung reicht, steht hier im selben Satz wie an der Ampel.
    ...(art === 'hunger' && { stand: s.hunger >= 0.05 ? T.hungrig : reichtText('Die Nahrung', vorschau(p, s.nr).reicht.nahrung) }), ...(art === 'kaelte' && { soll: ofenvorrat(p, s), da: Math.floor(s.vorrat.kohle) }),
    ...(art === 'steuer' && { steuer: steuerwerte(was as Steuer).name, ueblich: steuerwerte(was as Steuer).ueblich }),
    titel: art === 'wort' ? VERSPRECHEN[was as Versprechen].titel : art === 'schnaps' ? schnapswerte(was as Schnapsidee).titel : '',
  };
  return {
    art, stichwort: stichwort(v), text: fuelle(ernst ? texte.nuechtern : texte[partei], werte), nachsatz: zeuge && !ernst ? zeugensatz(s, v) : null,
    // Eine Schnapsidee ist auch ohne dein Zutun irgendwann vergessen. Dann steht da, warum.
    loesung: offen ? fuelle(texte.loesung, werte) : art !== 'schnaps' ? '' : v.weg! - war >= R.schnapsMonate ? T.verjaehrt : T.kasseVoll,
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

/** Was als Nächstes zu tun ist: Eine Rede dieses Monats geht vor, denn im nächsten ist sie nicht mehr zu beantworten. */
function termin(p: Partie, s: Staat, reise: readonly Station[]): Redetermin | null {
  const m = monat(p), heute = besuchswirkung(s), jetzt = reise.find(r => r.monat === m && istStation(s, r.bezirk, m)), spaeter = reise.find(r => r.monat > m), r = jetzt ?? spaeter;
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
  const { partei, vorwuerfe, reise } = g, { ganz, kurz, von, er, steckbrief, antritt } = gegnerfigur(partei), still = !darfScherzen(p, s), ernst = nuechtern || still, beginn = g.wahl - R.reden[0], schonzeit = m < beginn;
  const offen = vorwuerfe.filter(v => v.weg === undefined), wirksam = offen.filter(v => v.art !== 'kurios').length, kosten = gegnerkosten(s);
  const zettel = [...offen, ...vorwuerfe.filter(v => v.weg !== undefined)], [reden, ...je] = aufgeteilt([redengrund(g), ...zettel.map(v => vorwurfsgrund(g, v))].map(x => gegnerkosten(s, x)), kosten);
  return {
    partei, ganz, kurz, von, er, farbe: PARTEIEN[partei].farbe, steckbrief: ernst ? `${steckbrief.slice(0, steckbrief.indexOf('.') + 1)}${nuechtern ? '' : ` ${fuelle(T.nuechtern, { er })}`}` : steckbrief, spruch: ernst ? SPRUCH_NUECHTERN : antritt,
    // Geknickt ist, wem du etwas weggenommen hast. In der Not lacht niemand vom Plakat.
    laune: still || offen.length * 2 <= vorwuerfe.length ? 'geknickt' : 'zuversichtlich',
    punkte: zehntel(kosten), reden, gedeckelt: kosten >= R.deckel - 1e-6, schonzeit,
    ruhe: schonzeit && wirksam ? fuelle(T.ruhe, { datum: datum(beginn), hoechstens: String(zehntel(R.staerke * R.jeMonat * R.reden[0] * wirksam)).replace('.', ',') }) : fuelle(T.deckel, { deckel: R.deckel }),
    karte: { titel: fuelle(T.ratTitel, { ganz }), text: fuelle(wirksam || vorwuerfe.length > offen.length ? T.ratText : T.ratTextLeer, { ...gegnerworte(partei), datum: datum(beginn) }) },
    vorwuerfe: zettel.map((v, i) => vorwurf(p, s, v, partei, ernst, je[i])),
    versprechen: g.versprechen ? versprechen(p, s, partei, g.versprechen, ernst) : null,
    naechste: termin(p, s, reise),
    reise: reise.map((r): Gegenstation => ({
      bezirk: r.bezirk, ort: s.bezirke[r.bezirk].name, datum: datum(r.monat), wie: r.leer ? 'leer' : r.beantwortet ? 'beantwortet' : r.monat > m ? 'kommt' : 'voll', offen: istStation(s, r.bezirk, m),
      rede: r.monat > m ? '' : ((ernst ? REDEN_NUECHTERN : REDEN[partei])[(R.reden as readonly number[]).indexOf(g.wahl - r.monat)] ?? REDEN_NUECHTERN[0]).ganz,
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
  if (gewonnen) return { ...wer, sagt: fuelle(texte.gratuliert, { p: ganzeProzent(anteil) }), saetze: [nichts, g.versoehnt ? fuelle(ABENDTEXTE.gratulation, worte) : '', texte.zusatz].filter(Boolean), weiter: null };
  const gesetz = neu ? gesetzwerte(neu.gesetz).stufen[neu.stufe].beschluss : '', eigen = neu ? `${neu.gesetz}/${neu.stufe}` : '';
  // Verglichen wird, was auf dem Schirm steht. Sonst wäre der Satz manchmal eine Ausrede.
  const luecke = zehntel(WAHL.noetig - zehntelProzent(anteil)), zahl = (n: number): string => n.toFixed(1).replace('.', ',');
  return {
    ...wer, sagt: null, weiter: neu && fuelle(ABENDTEXTE.weiter, { gesetz }),
    saetze: [fuelle(UEBERNAHME[!neu ? 'ohne' : ernst ? 'nuechtern' : eigenerSatz(eigen) ? eigen : 'sonst'], { ...worte, gesetz }), punkte >= luecke ? fuelle(ABENDTEXTE.gefehlt, { luecke: zahl(luecke), punkte: zahl(punkte), kurz: worte.kurz }) : nichts].filter(Boolean),
  };
}

/** Fasst am Wahlabend alles, was die Gegenseite gekostet hat, in einer Zeile zusammen. Die Einzelposten ergeben auch gerundet genau diese Zeile. */
export function fasseGegenseite(p: Partie, wahl: number, gruende: readonly Grund[]): { text: string; zahl: number; posten?: { text: string; zahl: number }[] }[] {
  const g = p.staaten[SPIELER].gegner;
  return buendle(g?.wahl === wahl ? g.partei : undefined, gruende.map(([text, zahl]) => ({ text, zahl }))).map(({ text, zahl, ihre }) => {
    if (!ihre) return { text, zahl };
    const teile = aufgeteilt(ihre.map(x => -x.zahl), -zahl);
    return { text, zahl, posten: ihre.map((x, i) => ({ text: x.text.slice(text.length + 2), zahl: -teile[i] })).filter(x => x.zahl) };
  });
}

/** Wo gerade ein Podest steht: diesen Monat, sonst schon für den nächsten. Sucht jedes Mal neu, also nicht in jedem Bild fragen. null, wenn niemand redet oder kein Platz ist */
export function kundgebung(p: Partie, nuechtern = false): Kundgebung | null {
  const s = p.staaten[SPIELER], g = gegenlauf(s), m = monat(p), r = g?.reise.find(x => x.monat === m) ?? g?.reise.find(x => x.monat === m + 1);
  if (!g || !r) return null;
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
