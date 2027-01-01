/**
 * Teil der Schnittstelle: das Kabinett für den Reiter am langen Tisch, die Gesichter auf der Karte, den Lagebericht und die Sitzung.
 * Hier wird nur gelesen. Keine dieser Abfragen verändert die Partie. Jeder Knopf bringt seinen fertigen Befehl mit.
 */
import {
  aktenrat, angebote, antworttreue, aufgabentext, baldZuSpaet, besetzte, besuchProblem, bewerber, bringt, darfScherzen, datum, dauersaldo, dringlich, eigenerStil, entlassungsfolgen, erstLaeden, fuersprache, fragtNebenbei, ganzeProzent, geschafft, gesetzfaktor, handVon, inNot, istErfuellt, istSitzung, istThema, kabinettVon, kasseVoll, kommtAn, kriegszeit, landesanteil,
  letzterBesuch, ministerVon, monat, nameVon, offeneStaedte, rueckstand, ruecklage, saldo, schaetze, stilfrageOffen, streikgefahr, umsturzIn, versprechenStand, vertretungen, vorratslage, werkProblem, werkrat, werkwahlProblem, wunschpreis, wunschstand,
  type Aktion, type Bucheintrag, type Kabinett, type Minister, type Partie, type Schaetzung, type Staat,
} from './logik';
import { NEUBAU, WERKREGEL, WERKTEXTE, WUNSCH, WUNSCHLISTE } from './werte/amtszeit';
import { ereigniswerte, type Ereignisart } from './werte/ereignisse';
import { AUFGABE, BEWERBER, MELDUNG, ministerworte, SITZUNG, TISCH, VERSPROCHEN } from './werte/kabinetttexte';
import { BESUCH, gesetzwerte, GRUPPEN, GRUPPENLISTE, VERSPRECHEN, WAHL, type Gesetz } from './werte/politik';
import { SORGE } from './werte/rat';
import { ABGABEN, aktenamt, AEMTER, AMTLISTE, AUFGABENREGEL, aufgabenwerte, BERICHT, MINISTER, ministerwerte, MITREDENLISTE, RICHTLINIEN, RICHTLINIENLISTE, STILFRAGE, TREUE, TREUEGRUENDE, VORSCHLAG, WORT_AMT, type Abgabe, type Amt, type Aufgabe, type MinisterNr, type Mitreden, type Richtlinie } from './werte/kabinett';
import { HEIMAT } from './werte/krieg';
import { SPIELER } from './werte/staaten';
import { STREITSTIMMEN } from './werte/streittexte';
import { fuelle, gross, imBezirk, inMonaten, punkteText, zitat } from './werte/themen';
import { ampel } from './lagesicht';
import { entscheidungen, type Entscheidung } from './weltsicht';

export type Laune = 'gut' | 'ruhig' | 'schlecht' | 'offen';
/** `knapp` meint nur die Zeit. `unsicher`: Die Zeit reicht, aber es hängt an etwas anderem. `teuer`: Danach ist die Kasse leer. */
export type Urteil = 'reicht' | 'knapp' | 'unsicher' | 'teuer' | 'nicht';
/** Ein Angebot, das man einem Minister machen kann, mit ehrlicher Schätzung. `satz` sagt, warum es reicht oder nicht. `wichtig`: Das hilft gegen das, was dich gerade am meisten kostet. */
export interface Angebot { was: Aufgabe; titel: string; text: string; bis: string; kosten: number; urteil: Urteil; satz: string; bringt: string; wichtig: boolean; aktion: Aktion }
export interface Stuhlansicht {
  amt: Amt; name: string;
  person: MinisterNr | null;
  /** Wer sich um diesen Stuhl bewirbt. `aktion` ist null, solange dort jemand sitzt. */
  bewerber: { wer: MinisterNr; aktion: Aktion | null }[];
  abgabe: Abgabe;
  /** Alle drei Stufen als Knöpfe */
  stufen: { wie: Abgabe; an: boolean; aktion: Aktion }[];
  /** 0 bis 100, 0 bei leerem Stuhl. `trend`: Richtung der letzten drei Monate */
  treue: number; trend: -1 | 0 | 1; laune: Laune; /** Wie die Laune, aber wer gerade verloren hat, macht einen Monat lang ein langes Gesicht. */ gesicht: Laune;
  gruende: { text: string; wert: number; monat: number }[];
  aufgabe: { was: Aufgabe; titel: string; text: string; ist: number; soll: number; einheit: string; nochMonate: number; urteil: Urteil; satz: string; /** Was gerade im Weg steht */ hindernis: string | null; /** Nimmt sie zurück. `uebel`: Das nimmt er übel. */ zurueck: Aktion; uebel: string | null } | null;
  /** Hier hat vor Kurzem jemand hingeworfen. Der Brief liegt noch auf dem Tisch. */
  brief: boolean;
  /** Was er übernehmen könnte, auch statt der laufenden Aufgabe. Das Dringendste zuerst */
  angebote: Angebot[];
  /** Warum es gerade nichts zu vergeben gibt: Die Wahl ist zu nah, oder es fehlt nichts */
  still: 'wahl' | 'nichts' | null;
  /** Alles, was jetzt noch geht, ist in zwei Monaten vor der Wahl nicht mehr zu schaffen. */
  letzte: boolean;
  /** Hier gab es noch nie eine Aufgabe. */
  anfang: boolean;
  /** Dein Versprechen an das Land, wenn es in dieses Amt fällt, mit dem Stand von heute */
  wort: { titel: string; stand: string; nochMonate: number; erfuellt: boolean } | null;
  richtlinien: { was: Richtlinie; name: string; text: string; an: boolean; aktion: Aktion }[];
  /** Nur bei „Frag mich“: was er vorhat */
  frage: { text: string; grund: string; geld: number; ja: Aktion; nein: Aktion } | null;
  /** null bei leerem Stuhl */
  bedingung: { text: string; stand: 'offen' | 'gehalten' | 'gebrochen'; nochMonate: number | null } | null;
  /** Kommt nach einem halben Jahr heraus */
  geheimnis: { titel: string; text: string } | null;
  erledigt: { monat: number; text: string; grund: string | null; feld: number }[];
  /** Steht vor dem Klick da */
  beimEntlassen: string[];
  entlassen: Aktion | null;
}
/** `schluessel`: Dieselbe Nachricht bleibt weg, wenn du sie weggeklickt hast, auch wenn sich darin eine Zahl ändert. `ziel`: Dieses Gesetz liegt dann schon aufgeschlagen. */
export interface Blase { amt: Amt; schluessel: string; text: string; ziel?: { gesetz: Gesetz; stufe: number }; knoepfe: { text: string; aktion: Aktion | 'tisch' | 'stuhl' | 'aufgabe' | 'gesetze' | 'haushalt' | 'buch' | 'streit' | 'weg' }[] }
/** Alle drei Monate neu, nach dem ersten Wahlsieg alle sechs, höchstens drei Zeilen, das Schwerste zuerst. `nr` zählt die Vierteljahre, dann merkst du, welcher neu ist. */
export interface Lagebericht { nr: number; von: string; bis: string; zeilen: { amt: Amt; text: string }[]; /** Alles aus dieser Zeit, je Amt das Schwerste zuerst */ alles: { amt: Amt; punkte: string[] }[] }
/** Wessen Treue sich mit einer Antwort um wie viel ändert */
export interface Treuefolge { amt: Amt; wert: number }
export interface Sitzungsansicht { /** So wirst du an den Tisch gerufen. */ ruft: string; /** Auf dem Tisch steht ein Gugelhupf. */ kuchen: boolean; /** Wer da fordert */ von: string; text: string; loesungen: { amt: Amt; satz: string; wahl: Entscheidung['wahlen'][number]; /** Wer das ebenso sieht */ auch: Amt[]; treue: Treuefolge[] }[]; /** Antworten, für die niemand spricht */ offen: { wahl: Entscheidung['wahlen'][number]; treue: Treuefolge[] }[] }
export interface Kabinettsansicht {
  mitreden: Mitreden;
  /** So viele Monate bleibt eine Nachricht weg, die du weggeklickt hast. Danach darf sie noch einmal kommen. */
  ruht: number;
  regler: { wie: Mitreden; an: boolean; aktion: Aktion }[];
  stuehle: Stuhlansicht[];
  /** Wen die Beraterin auf die leeren Stühle setzen würde, je Stuhl ein Befehl. Leer, wenn alle besetzt sind */
  vorschlag: { amt: Amt; wer: MinisterNr; aktion: Aktion }[];
  /** Höchstens eine, schon ausgewählt */
  blase: Blase | null;
  bericht: Lagebericht | null;
  sitzung: Sitzungsansicht | null;
  /** Die offene Akte (`in` 0) oder die angekündigte: wem sie gehört, und der Knopf, um sie zu nehmen oder abzugeben. `aktion` ist null, wenn sie nur du beantworten kannst. */
  akte: { titel: string; an: 'dir' | Amt; in: number; aktion: Aktion | null } | null;
  /** Was der zuständige Minister zur offenen Akte rät: Nummer der Antwort und warum */
  rat: { amt: Amt; name: string; wahl: number; weil: string } | null;
  /** Wessen Treue sich mit welcher Antwort auf die offene Akte ändert, in der Reihenfolge der Antworten */
  aktentreue: Treuefolge[][];
  /** Was am Tisch gerade am meisten drückt. null, wenn wirklich alles läuft */
  drueckt: string | null;
  /** Not herrscht, oder es ist nicht die Zeit für Witze. */
  ernst: boolean;
  /** Kuh Liesel ist Ministerin. */
  kuh: boolean;
  /** Die Grundsatzfrage Alt oder neu, sobald sie ansteht, und die Städte, die du dir vorbehalten kannst */
  staedte: { offen: boolean; stil: Kabinett['staedte']['stil']; wahlen: { stil: NonNullable<Kabinett['staedte']['stil']>; name: string; text: string; an: boolean; aktion: Aktion }[]; behalten: { stadt: string; an: boolean; aktion: Aktion }[] };
}

/** So kurz vor der Wahl liegt es an der Zeit, wenn es nichts mehr zu vergeben gibt. */
const WAHLNAH = 9;
const laune = (treue: number): Laune => treue >= 65 ? 'gut' : treue >= TREUE.widerspruch ? 'ruhig' : treue >= TREUE.interna ? 'schlecht' : 'offen';

/** Was ein offener Wunsch heute kostet, den genau diese Aufgabe erfüllt, oder warum sie gerade nicht hilft. Bei Gesetzen sucht sich der Minister selbst eins aus, deshalb steht es dort nicht. */
function wunschlohn(p: Partie, s: Staat, was: Aufgabe): string {
  const w = s.amtszeit && !p.frei && was !== 'gesetz' ? WUNSCHLISTE.find(x => WUNSCH[x].aufgabe === was) : undefined, n = w ? -wunschpreis(p, s, w) * wunschstand(p, s, w).gilt : 0;
  if (was === 'wohnungen' && !p.frei && erstLaeden(p, s)) return ` ${NEUBAU.laeden}`;
  return Math.round(n) < 1 ? '' : ` ${fuelle(AUFGABE.wunsch, { punkte: punkteText(n) })}`;
}

function stuhl(p: Partie, s: Staat, amt: Amt, drang: Aufgabe[]): Stuhlansicht {
  const x = ministerVon(s, amt), k = kabinettVon(s), m = monat(p), wer = x?.wer ?? null, wie = laune(x?.treue ?? 0), buch = k.buch.filter(e => e.amt === amt);
  // Was gerade drückt und zu schaffen ist, steht vorn. Danach gilt: das Sichere zuerst, und Häuser zuletzt, solange die Läden zu leer sind.
  const alle = x ? angebote(p, s, amt) : [], vorn = drang.find(was => alle.some(a => a.was === was && a.urteil !== 'nicht')), hinten = erstLaeden(p, s) ? 'wohnungen' : null, frei = [...alle].sort((a, b) => Number(b.was === vorn) - Number(a.was === vorn) || Number(a.was === hinten) - Number(b.was === hinten));
  const verlor = !!x && (buch.find(e => e.wer === wer && e.art === 'aufgabe' && e.monat === m)?.gut === false || k.sitzung === m && x.niederlagen > 0);
  return {
    amt, name: AEMTER[amt].name, person: wer, bewerber: bewerber(s, amt).map(b => ({ wer: b, aktion: x ? null : { art: 'ernenne', amt, wer: b } })),
    abgabe: x?.abgabe ?? 'ichSelbst', stufen: x ? ABGABEN.map(wie => ({ wie, an: x.abgabe === wie, aktion: { art: 'abgabe', amt, wie } })) : [],
    treue: Math.round(x?.treue ?? 0), trend: x ? richtung(p, x) : 0, laune: wie, gesicht: verlor && (wie === 'gut' || wie === 'ruhig') ? 'schlecht' : wie, gruende: x?.gruende.map(({ text, wert, monat }) => ({ text, wert, monat })) ?? [],
    brief: !x && !!buch[0] && buch[0].art === 'person' && buch[0].text.endsWith('wirft hin.') && m - buch[0].monat <= NEULICH, aufgabe: x && aufgabe(p, s, amt, x),
    angebote: x ? frei.map(a => ({ was: a.was, ...aufgabentext(s, a), bis: datum(a.bis), kosten: a.geld, urteil: urteil(a, a.was), satz: urteilssatz(s, a, x, a.was), bringt: fuelle(AUFGABE.bringt, { stimmung: String(bringt(a.was)).replace('.', ','), treue: TREUEGRUENDE.geschafft.wert }) + wunschlohn(p, s, a.was), wichtig: a.was === vorn, aktion: { art: 'auftrag', amt, was: a.was, ...(a.bezirk !== undefined && { bezirk: a.bezirk }) } })) : [],
    still: !x || frei.length ? null : !p.frei && s.politik.wahl - m <= WAHLNAH ? 'wahl' : 'nichts', letzte: frei.length > 0 && frei.every(a => baldZuSpaet(p, s, a.was)), anfang: !!x && !x.aufgabe && !buch.some(e => e.wer === wer && e.art === 'aufgabe'), wort: x ? wort(p, s, amt) : null,
    richtlinien: x ? RICHTLINIENLISTE.filter(r => RICHTLINIEN[r].amt === amt).map(was => { const an = x.richtlinien.includes(was); return { was, name: RICHTLINIEN[was].name, text: RICHTLINIEN[was].text, an, aktion: { art: 'richtlinie', amt, was, an: !an } }; }) : [],
    frage: x?.frage ? { text: x.frage.text, grund: `${x.frage.grund}${fragtNebenbei(x) ? ` ${AUFGABE.schweigen}` : ''}`, geld: x.frage.geld, ja: { art: 'ministerfrage', amt, ja: true }, nein: { art: 'ministerfrage', amt, ja: false } } : null,
    bedingung: x && bedingung(p, x), geheimnis: x?.bekannt ? geheimnis(x) : null,
    erledigt: buch.map(e => ({ monat: e.monat, text: e.text, grund: e.grund ? e.art === 'vorhaben' && e.monat < m ? fuelle(TISCH.damals, { grund: e.grund }) : e.grund : null, feld: e.feld })),
    beimEntlassen: x ? abschied(p, s, amt, x) : [], entlassen: x ? { art: 'entlasse', amt } : null,
  };
}
/** Dein Versprechen im Wahlkampf oder davor, bei dem, der es halten kann */
function wort(p: Partie, s: Staat, amt: Amt): Stuhlansicht['wort'] {
  const v = s.politik.versprechen;
  return v && WORT_AMT[v.was] === amt ? { titel: VERSPRECHEN[v.was].titel, stand: versprechenStand(p, s, v.was), nochMonate: Math.max(0, v.bis - monat(p)), erfuellt: istErfuellt(p, s, v.was) } : null;
}
const urteil = (e: Schaetzung, was: Aufgabe): Urteil => e.urteil !== 'knapp' ? e.urteil : e.zuTeuer ? 'teuer' : aufgabenwerte(was).schwankt && !e.teilt && e.monate <= e.frist * AUFGABENREGEL.reicht ? 'unsicher' : 'knapp';
/** Auf den Monat genau weiß es niemand. Grobe Worte versprechen nicht zu viel. */
const dauer = (n: number): string => n <= 1 ? 'einen Monat' : n === 2 ? 'zwei Monate' : n <= 4 ? 'ein Vierteljahr' : n <= 7 ? 'ein halbes Jahr' : n <= 10 ? 'ein Dreivierteljahr' : n <= 12 ? 'ein Jahr' : n <= 16 ? 'gut ein Jahr' : 'viel länger als ein Jahr';
/** Ohne Schmeichelei: So lange dauert es wohl, so viel Zeit ist, so viel kostet es. */
function urteilssatz(s: Staat, e: Schaetzung, x: Minister, was: Aufgabe): string {
  const { frist, geld, imMonat, vorhaben, monate, teilt } = e, w = aufgabenwerte(was), wie = urteil(e, was), { er } = ministerworte(x.wer), noch = frist === 1 ? 'einen Monat' : `${frist} Monate`;
  const kosten = imMonat > 0 ? ` Kostet rund ${imMonat} Geld im Monat.` : geld ? ` Kostet rund ${geld} Geld.` : was === 'kasse' ? ' So lange sparen alle Ämter.' : '', zeit = `Dauert wohl ${dauer(monate)}, Zeit hat ${er} ${noch}.`;
  if (!vorhaben) return `Das kommt fast von selbst.${kosten}`;
  if (wie === 'nicht') return `Allein nicht zu schaffen. ${x.abgabe === 'ichSelbst' ? `Lass ${ministerworte(x.wer).ihn} mitentscheiden, oder mach es selbst.` : monate > frist ? `${zeit} Hilf mit.` : 'Hilf mit.'}${kosten}`;
  if (wie === 'teuer') return `Dann reicht das Geld nicht bis zur Wahl.${kosten}`;
  if (w.stichtag) return `Abgerechnet wird erst am letzten Tag, in ${frist === 1 ? 'einem Monat' : `${frist} Monaten`}.${kosten}`;
  if (wie === 'unsicher') return `Die Zeit reicht, aber ${w.schwankt}.${kosten}`;
  return `${zeit}${kasseVoll(s) ? ` ${AUFGABE.tempo}` : ''}${teilt ? ` ${nameVon(ministerVon(s, teilt)!)} braucht dasselbe Geld.` : ''}${kosten}`;
}
/** Warum es nicht vorangeht. Wer das weiß, kann etwas dagegen tun. */
function hindernis(x: Minister, a: NonNullable<Minister['aufgabe']>): string | null {
  const H = AUFGABE.hindernis, wie = aufgabenwerte(a.was).stichtag ? null : x.abgabe === 'ichSelbst' ? H.selbst : x.frage ? H.frage : x.klamm > 0 ? H.geld : rueckstand(x, a) > AUFGABENREGEL.rueckstand ? H.dringend : null;
  return wie && fuelle(wie, ministerworte(x.wer));
}
function aufgabe(p: Partie, s: Staat, amt: Amt, x: Minister): Stuhlansicht['aufgabe'] {
  const a = x.aufgabe;
  if (!a) return null;
  const { menge, einheit } = aufgabenwerte(a.was), e = schaetze(p, s, amt, a.was, a.bezirk, a);
  return { was: a.was, ...aufgabentext(s, a), ist: Math.min(menge, Math.max(0, Math.floor(geschafft(p, s, a)))), soll: menge, einheit, nochMonate: a.bis - monat(p), urteil: urteil(e, a.was), satz: urteilssatz(s, e, x, a.was), hindernis: a.voll !== undefined ? fuelle(AUFGABE.haelt, { n: Math.max(1, a.voll + aufgabenwerte(a.was).haelt! - monat(p)) }) : hindernis(x, a), zurueck: { art: 'auftrag', amt, was: null }, uebel: ministerwerte(x.wer).bedingung.art === 'fertigmachen' && !x.bedingung ? `${nameVon(x)} hatte dein Wort, dass er alles fertig machen darf.` : null };
}
const richtung = (p: Partie, x: Minister): -1 | 0 | 1 => Math.sign(x.gruende.reduce((n, g) => n + (monat(p) - g.monat <= 3 ? g.wert : 0), 0)) as -1 | 0 | 1;
function geheimnis(x: Minister): Stuhlansicht['geheimnis'] { const { titel, text } = ministerwerte(x.wer).geheimnis; return { titel, text: fuelle(text, { n: Math.round(x.dose ?? 0) }) }; }
function bedingung(p: Partie, x: Minister): Stuhlansicht['bedingung'] {
  const { bedingung: b, bedingungText: text } = ministerwerte(x.wer), bis = 'monate' in b ? x.seit + b.monate : b.art === 'besuch' ? letzterBesuch(p.staaten[SPIELER], x) + b.alle : null, frist = bis === null ? null : Math.max(0, bis - monat(p));
  return { text, stand: x.bedingung ?? 'offen', nochMonate: x.bedingung ? null : frist };
}
function abschied(p: Partie, s: Staat, amt: Amt, x: Minister): string[] {
  const f = entlassungsfolgen(p, s, amt)!, { frau } = ministerwerte(x.wer), Er = frau ? 'Sie' : 'Er', punkte = (n: number) => `${-n} ${n === -1 ? 'Punkt' : 'Punkte'}`;
  return [
    `Stimmung im ganzen Land: −${punkte(f.stimmung)}.${f.stimmung < -1 ? ` ${Er} ist erst seit ${datum(x.seit)} da.` : ''}`, 'Der Stuhl ist leer. Bis jemand kommt, machst du es selbst.',
    ...(f.aufgabe ? ['Die laufende Aufgabe bleibt liegen.'] : []), ...(f.gegenseite ? [`${Er} ist ehrgeizig und redet dann bei der Gegenseite über dich: noch einmal −${punkte(f.gegenseite)}.`] : []), `${Er} kommt vor der nächsten Wahl nicht wieder.`,
  ];
}

/* ---------- Lagebericht ---------- */

/** Nach dem ersten Wahlsieg melden sich alle seltener, außer bei „Viel“. */
const ruhig = (s: Staat): boolean => !!s.amtszeit && kabinettVon(s).mitreden !== 'viel', bericht = (s: Staat) => ruhig(s) ? BERICHT.spaeter : BERICHT;
/** Was seit dem vorletzten Bericht war und was gerade drückt. null, solange niemand da ist oder noch kein Vierteljahr um ist */
function lagebericht(p: Partie, s: Staat): Lagebericht | null {
  const da = besetzte(s), G = BERICHT.gewicht, { alle } = bericht(s), bis = Math.floor(monat(p) / alle) * alle, von = bis - alle, zeilen: { amt: Amt; text: string; wie: number }[] = [];
  if (!da.length || !bis) return null;
  const war = kabinettVon(s).buch.filter(e => e.monat >= von && e.monat < bis), // Der Name steht schon davor.
    sag = (amt: Amt, wie: number, text: string) => { const { wer } = ministerVon(s, amt)!, { kurz } = MINISTER[wer]; zeilen.push({ amt, wie, text: text.startsWith(`${kurz} `) ? gross(ministerworte(wer).er) + text.slice(kurz.length) : text }); };
  for (const e of war) if (ministerVon(s, e.amt)?.wer === e.wer && e.art !== 'vorhaben' && e.art !== 'person') sag(e.amt, gewicht(e), e.akte ? `${e.text}${aktenfolgen(s, e.akte).text && ` Folgen: ${aktenfolgen(s, e.akte).text}.`}${e.akte.sechste ? ` ${kabinettVon(s).mitreden === 'wenig' ? MELDUNG.wenig : MELDUNG.genug}` : ''}` : e.art === 'aufgabe' ? e.text.replace(/^(Nicht g|G)eschafft: (.*)$/, (_, wie, titel) => `${zitat(titel)} ist ${wie === 'G' ? '' : 'nicht '}geschafft.`) : e.text);
  const not = vorratslage(p, s), wirtschaft = ministerVon(s, 'wirtschaft'), inneres = ministerVon(s, 'inneres');
  if (wirtschaft && not.zustand !== 'gut') sag('wirtschaft', not.zustand === 'schlecht' ? G.not : G.achtung, not.text);
  // Lüttjohann meldet Sturm, wenn das Dach schon fehlt.
  const spaet = !!inneres && ministerwerte(inneres.wer).geheimnis.art === 'spaetmelder';
  if (inneres) for (const b of s.bezirke) if (b.streik ? !spaet || b.streik.ab - monat(p) < 2 : !spaet && (streikgefahr(p, s, b)?.in ?? 9) < 2) sag('inneres', G.gaert, b.streik ? `${imBezirk(b.name).replace(/^i/, 'I')} ${b.streik.ab > monat(p) ? `drohen die ${GRUPPE[b.streik.gruppe]} mit Streik` : `streiken die ${GRUPPE[b.streik.gruppe]}`}.` : `${imBezirk(b.name).replace(/^i/, 'I')} gärt es. Bald drohen sie mit Streik.`);
  if (ministerVon(s, 'finanzen') && s.geld >= AUFGABENREGEL.voll) sag('finanzen', G.voll, fuelle(MELDUNG.voll, { n: Math.round(s.geld) }));
  for (const { amt, x } of da) {
    const a = x.aufgabe, getan = war.filter(e => e.amt === amt && e.wer === x.wer && e.art === 'vorhaben'), geld = getan.reduce((n, e) => n + (e.geld ?? 0), 0);
    if (a) { const e = schaetze(p, s, amt, a.was, a.bezirk, a); if (e.urteil !== 'reicht') sag(amt, G.knapp, `${zitat(aufgabentext(s, a).titel)} ${e.urteil === 'knapp' ? 'wird knapp' : 'ist allein nicht zu schaffen'}.`); }
    if (x.treue < TREUE.widerspruch) sag(amt, G.treue, x.treue < TREUE.interna ? 'Denkt ans Aufhören.' : 'Hört nur noch halb auf dich.');
    if (!a && monat(p) - Math.max(x.seit, x.aufgabeAb) >= BERICHT.ohneAuftrag && angebote(p, s, amt).length) sag(amt, G.ohneAuftrag, 'Wartet auf eine Aufgabe von dir.');
    if (getan.length) sag(amt, G.vorhaben, getan.length === 1 ? `${getan[0].text}.` : `${getan.length} Vorhaben erledigt${geld ? `, für ${Math.round(geld)} Geld` : ''}. Zuletzt: ${getan[0].text}.`);
  }
  // Jeder sagt einen Satz, den schwersten. Der Rest steht beim Nachlesen.
  zeilen.sort((a, b) => b.wie - a.wie);
  const wer = [...new Set(zeilen.map(z => z.amt))];
  return { nr: bis / BERICHT.alle, von: datum(von), bis: datum(bis), zeilen: wer.map(amt => ({ amt, text: zeilen.find(z => z.amt === amt)!.text })), alles: wer.map(amt => ({ amt, punkte: zeilen.filter(z => z.amt === amt).map(z => z.text) })) };
}
const GRUPPE = { arbeiter: 'Arbeiter', bauern: 'Bauern', unternehmer: 'Unternehmer' };
function gewicht(e: Bucheintrag): number {
  const G = BERICHT.gewicht;
  if (e.akte) return e.akte.sechste ? G.sechste : aktenamt(e.akte.art)?.klasse === 'C' ? G.alltag : G.akte;
  return e.art === 'aufgabe' ? G.aufgabe : e.art === 'treue' ? e.gut === false ? G.treue : G.geheimnis : G.alltag;
}

/* ---------- Was gerade ansteht ---------- */

type Knoepfe = Blase['knoepfe'];
const SPAETER = { text: AUFGABE.spaeter, aktion: 'weg' } as const, ZUM_TISCH: Knoepfe = [{ text: 'Zum Tisch', aktion: 'tisch' }, SPAETER], AUFGEBEN: Knoepfe = [{ text: AUFGABE.naechste, aktion: 'aufgabe' }, SPAETER], ZU_DEN_GESETZEN: Knoepfe = [{ text: 'Zu den Gesetzen', aktion: 'gesetze' }, SPAETER];
/** Ein Gesetz braucht drei Monate, und es läuft immer nur eines. Deshalb erinnert daran nach knapp einem halben Jahr, wer es verlangt hat. An einen Besuch zwei Monate vorher, und zwar gleich mit dem Bezirk, in dem es am nötigsten ist. */
const VORWARNUNG = { gesetz: 7, besuch: 2 }, NEULICH = 3;
/** Ab so vielen Monaten vor dem Ende erinnert jemand an dein Wort. So früh vor dem leeren Boden meldet sich, wer die Kasse hat. Und ab so viel Geld sagt er, dass etwas zu tun wäre. */
const HALBZEIT = 5, KLAMM = 3, /** Reicht sie länger als so viele Monate, ist das keine Warnung wert, genau wie bei der Ampel. */ LANGE = 6;
/** Ab wann jemand sofort sagt, was er für dich geantwortet hat: wenn es eine Gruppe `hart` Punkte kostet, oder `eine` und dabei das ganze Land `land` */
const TEUER = { hart: 11, eine: 4, land: 1 };
/** So viele Monate reicht die Kasse noch, wenn sie bald unter die Rücklage fällt. null, solange genug da ist */
function kasse(p: Partie, s: Staat): number | null {
  // Fehlt schon jetzt Geld, nennt er dieselbe Zahl wie die Ampel. Sonst rechnet er mit dem, was die neuen Gesetze bald kosten.
  const d = dauersaldo({ p, s }), heute = saldo(s.vormonat), n = d >= 0 ? Infinity : Math.max(1, heute < 0 ? Math.round(s.geld / -heute) : Math.floor(s.geld / -d));
  return monat(p) < KLAMM || n > LANGE || s.geld + KLAMM * d >= ruecklage(s) ? null : n;
}
/** Kommt im Monat noch mehr herein, als hinausgeht, liegt es an dem, was schon beschlossen ist. */
const kassensatz = (s: Staat): string => saldo(s.vormonat) >= 0 ? MELDUNG.bald : MELDUNG.kasse;
function hinfahren(p: Partie, s: Staat): Blase['knoepfe'] {
  const [wo] = s.bezirke.map((b, bezirk) => ({ b, bezirk })).filter(x => !besuchProblem(p, s, x.bezirk)).sort((x, y) => x.b.zustimmung - y.b.zustimmung);
  return wo ? [{ text: fuelle(VERSPROCHEN.hin, { ort: wo.b.name, kosten: BESUCH.kosten }), aktion: { art: 'besuch', bezirk: wo.bezirk } }, SPAETER] : ZUM_TISCH;
}
/** Was eine Antwort, die jemand für dich gegeben hat, im ganzen Land bringt und kostet: „Arbeiter +6, Unternehmer −12, −80 Geld“. `teuer`: Unterm Strich kostet sie Zustimmung, oder sie trifft eine Gruppe hart. */
function aktenfolgen(s: Staat, { art, wahl }: NonNullable<Bucheintrag['akte']>): { text: string; teuer: boolean } {
  const { geld = 0, stimmung = {} } = ereigniswerte(art).wahlen[wahl].folgen as { geld?: number; stimmung?: Partial<Record<(typeof GRUPPENLISTE)[number], number>> }, mit = (n: number): string => n > 0 ? `+${n}` : `−${-n}`;
  const alle = GRUPPENLISTE.map(g => ({ g, n: Math.round(kommtAn(s, stimmung[g] ?? 0)) })).filter(x => x.n), hart = Math.min(0, ...alle.map(x => x.n)), summe = alle.reduce((n, x) => n + x.n * landesanteil(s, x.g), 0);
  return { text: [...alle.map(x => `${GRUPPEN[x.g].name} ${mit(x.n)}`), ...geld ? [`${mit(geld)} Geld`] : []].join(', '), teuer: hart <= -TEUER.hart || hart <= -TEUER.eine && summe <= -TEUER.land };
}
const STIMMEN: Partial<Record<MinisterNr, { spannung?: string; heim?: string }>> = STREITSTIMMEN;
/** Wird es an der Schranke ernst, während du forderst, sagt es Inneres. Kommen die Verwundeten heim, sagt es Wirtschaft. Je zwei Monate lang */
function streitstimme(p: Partie, s: Staat): Blase | null {
  const v = p.krieg?.vorlauf, heim = p.krieg?.ende?.heimkehrer[0], m = monat(p), neu = (ab: number): boolean => m === ab || m === ab + 1;
  const inneres = ministerVon(s, 'inneres'), wirtschaft = ministerVon(s, 'wirtschaft'), ernst = v?.stufe === 'spannung' && v.kurs === 'fordern' && neu(v.seit) && inneres && STIMMEN[inneres.wer]?.spannung, dach = heim && neu(heim.monat) && wirtschaft && STIMMEN[wirtschaft.wer]?.heim;
  if (ernst) return { amt: 'inneres', schluessel: 'streit', text: ernst, knoepfe: [{ text: STREITSTIMMEN.knopf, aktion: 'streit' }, SPAETER] };
  return dach ? { amt: 'wirtschaft', schluessel: 'heimkehr', text: fuelle(dach, { n: HEIMAT.suchende }), knoepfe: [{ text: STREITSTIMMEN.weg, aktion: 'weg' }] } : null;
}
/** Höchstens eine Sache spricht dich an, die eiligste zuerst. Es redet immer der Minister selbst. */
function blase(p: Partie, s: Staat, stuehle: Stuhlansicht[]): Blase | null {
  const da = besetzte(s), m = monat(p), { buch } = kabinettVon(s), kannMehr = (amt: Amt): boolean => !!stuehle.find(x => x.amt === amt)?.angebote.length;
  for (const { amt, x } of da) if (x.frage) return { amt, schluessel: x.frage.text, text: `${x.frage.text}? ${x.frage.grund}${fragtNebenbei(x) ? ` ${AUFGABE.schweigen}` : ''}`, knoepfe: [{ text: x.frage.geld > 0 ? fuelle(AUFGABE.kostet, { text: AUFGABE.mach, kosten: x.frage.geld }) : AUFGABE.mach, aktion: { art: 'ministerfrage', amt, ja: true } }, { text: AUFGABE.lieber, aktion: { art: 'ministerfrage', amt, ja: false } }] };
  for (const amt of AMTLISTE) {
    const e = buch.find(y => y.amt === amt);
    if (e && stuehle.find(x => x.amt === amt)!.brief && bewerber(s, amt).length) return { amt, schluessel: `geht:${amt}:${e.monat}`, text: `${zitat(BEWERBER[e.wer].ruecktritt)} ${fuelle(MELDUNG.geht, { name: MINISTER[e.wer].kurz })}`, knoepfe: [{ text: MELDUNG.bewerber, aktion: 'stuhl' }, SPAETER] };
  }
  for (const { amt, x } of da) if (x.treue < TREUE.interna) { const g = x.gruende.find(y => y.wert < 0)?.text; return { amt, schluessel: `sprung:${amt}`, text: `${MELDUNG.sprung}${g ? ` ${g}.` : ''}`, knoepfe: ZUM_TISCH }; }
  for (const { amt, x } of da) {
    const b = bedingung(p, x)!, { bedingung: w } = ministerwerte(x.wer), inneres = ministerVon(s, 'inneres');
    if (b.stand !== 'offen' || b.nochMonate === null || w.art !== 'gesetz' && w.art !== 'besuch' || b.nochMonate > VORWARNUNG[w.art]) continue;
    // Liegt es schon im Parlament, ist nichts mehr zu tun. Wer Inneres hat, bringt es bald selbst ein.
    if (w.art === 'gesetz' && (s.politik.antrag?.gesetz === w.gesetz || inneres?.abgabe === 'machDu' && b.nochMonate > HALBZEIT)) continue;
    return { amt, schluessel: `abgemacht:${amt}`, text: fuelle(b.nochMonate ? VERSPROCHEN.rest : VERSPROCHEN.heute, { text: b.text, n: b.nochMonate }), ...(w.art === 'gesetz' && { ziel: { gesetz: w.gesetz, stufe: w.stufe } }), knoepfe: w.art === 'besuch' ? hinfahren(p, s) : ZU_DEN_GESETZEN };
  }
  const n = kasse(p, s), { antrag } = s.politik, wer = antrag && handVon(s, `gesetz:${antrag.gesetz}`)?.wer;
  if (n !== null && ministerVon(s, 'finanzen')) return { amt: 'finanzen', schluessel: 'kasse', text: fuelle(kassensatz(s), { n }), knoepfe: [{ text: MELDUNG.steuern, aktion: 'haushalt' }, SPAETER] };
  const vomWald = streitstimme(p, s); if (vomWald) return vomWald;
  if (antrag && wer && wer !== 'dir') {
    const { beschluss, kosten } = gesetzwerte(antrag.gesetz).stufen[antrag.stufe], im = Math.round((kosten ?? 0) * s.einwohner * gesetzfaktor(p));
    return { amt: 'inneres', schluessel: `gesetz:${antrag.gesetz}:${antrag.am}`, text: `${fuelle(MELDUNG.gesetz, { gesetz: beschluss })}${im > 0 ? fuelle(MELDUNG.kostet, { n: im }) : ''}`, knoepfe: [{ text: MELDUNG.gut, aktion: 'weg' }, { text: MELDUNG.zieh, aktion: { art: 'zurueckziehen' } }] };
  }
  // Entscheidet jemand für dich und es kostet viel, sagt er es gleich. Alles andere steht im Lagebericht.
  for (const { amt, x } of da) {
    const e = buch.find(y => y.amt === amt && y.wer === x.wer && y.akte), f = e && m - e.monat <= 1 ? aktenfolgen(s, e.akte!) : null;
    if (f?.teuer) { const w = ereigniswerte(e!.akte!.art); return { amt, schluessel: `akte:${e!.akte!.art}:${e!.monat}`, text: fuelle(MELDUNG.akte, { titel: w.titel, antwort: w.wahlen[e!.akte!.wahl].name, folgen: f.text }), knoepfe: [{ text: MELDUNG.gut, aktion: 'weg' }, { text: MELDUNG.selbst, aktion: 'tisch' }] }; }
  }
  // Höhere Steuern merkt jeder. Das soll niemand erst in der Umfrage entdecken.
  const steuer = buch.find(e => e.amt === 'finanzen' && e.art === 'vorhaben' && m - e.monat <= 1 && e.text.endsWith(' gehoben'));
  if (steuer && ministerVon(s, 'finanzen')?.wer === steuer.wer) return { amt: 'finanzen', schluessel: `steuer:${steuer.monat}`, text: `${steuer.text}. ${steuer.grund ?? ''}`, knoepfe: [{ text: MELDUNG.gut, aktion: 'weg' }, { text: MELDUNG.steuern, aktion: 'haushalt' }] };
  const schluss = s.amtszeit && buch.find(e => e.amt === 'wirtschaft' && e.art === 'vorhaben' && m - e.monat <= 1 && /^Einkauf von .* beendet$/.test(e.text));
  if (schluss && ministerVon(s, 'wirtschaft')?.wer === schluss.wer) return { amt: 'wirtschaft', schluessel: `einkauf:${schluss.monat}`, text: `${schluss.text}. ${schluss.grund ?? ''}`, knoepfe: [{ text: MELDUNG.gut, aktion: 'weg' }] };
  // Die leere Seite im Geschichtsbuch meldet sich einmal, sobald das Geld reicht. Bei „Wenig“ fängt der Minister selbst an.
  const a = s.amtszeit, rat = a && kabinettVon(s).mitreden !== 'wenig' && m >= a.seit + WERKREGEL.erinnert && !werkwahlProblem(p, s) ? werkrat(p, s) : null;
  if (rat && !werkProblem(p, s, rat) && ministerVon(s, 'wirtschaft')) return { amt: 'wirtschaft', schluessel: `werk:${a!.nr}`, text: m + WERKREGEL.monate < s.politik.wahl ? MELDUNG.werk : MELDUNG.werkSpaet, knoepfe: [{ text: WERKTEXTE.aufschlagen, aktion: 'buch' }, SPAETER] };
  if (stilfrageOffen(p, s)) return { amt: 'wirtschaft', schluessel: 'stadt', text: STILFRAGE.kurz, knoepfe: STILFRAGE.wahlen.map(w => ({ text: w.name, aktion: { art: 'stadtfrage', stil: w.stil } })) };
  for (const { amt, wort: w } of stuehle) if (w && !w.erfuellt && w.nochMonate <= HALBZEIT && w.nochMonate > 0) return { amt, schluessel: `wort:${w.titel}`, text: fuelle(MELDUNG.wort, { titel: w.titel, stand: w.stand, n: w.nochMonate }), knoepfe: ZUM_TISCH };
  // Was gelungen ist und was nicht, sagt jeder im selben Monat, in seinen eigenen Worten. Später steht es nur noch im Lagebericht.
  if (!ruhig(s)) for (const { amt, x } of da) {
    const e = !x.aufgabe && buch.find(y => y.amt === amt && y.wer === x.wer && y.art === 'aufgabe');
    if (e && m - e.monat <= NEULICH) return { amt, schluessel: `fertig:${amt}:${e.monat}`, text: `${BEWERBER[x.wer][e.gut ? 'geschafft' : 'verfehlt']} ${e.text}.${e.grund ? ` ${e.grund}` : ''}`, knoepfe: kannMehr(amt) ? AUFGEBEN : [] };
  }
  for (const { amt, x } of da) if (!x.aufgabe && ministerwerte(x.wer).ehrgeiz >= TREUE.ehrgeizAb && m > x.erfolg && (m - x.erfolg) % TREUE.stillstand >= TREUE.stillstand - 2 && kannMehr(amt)) return { amt, schluessel: `wartet:${amt}`, text: fuelle(BEWERBER[x.wer].wartet, { n: m - x.erfolg }), knoepfe: AUFGEBEN };
  return null;
}
/** Was gerade nicht läuft. Der Umsturz geht vor, dann Not, dann kommt, wer gehen will, zuletzt jede rote Ampel. */
function drueckt(p: Partie, s: Staat): string | null {
  const sturz = umsturzIn(p, s);
  if (sturz !== null) return `${fuelle(SORGE.umsturz, { wann: inMonaten(sturz) })}. ${fuelle(SORGE.umsturzText, { n: ganzeProzent(s.politik.zustimmung), ab: WAHL.umsturzUnter })}`;
  const da = besetzte(s), not = vorratslage(p, s), name = (unter: number): string | undefined => { const x = da.find(y => y.x.treue < unter); return x && nameVon(x.x); }, geht = name(TREUE.interna), aerger = name(TREUE.widerspruch), n = kasse(p, s);
  return inNot(s) || not.zustand === 'schlecht' ? not.text : geht ? fuelle(TISCH.sprung, { name: geht }) : n !== null ? fuelle(kassensatz(s), { n }) : aerger ? fuelle(TISCH.aerger, { name: aerger }) : not.zustand === 'achtung' ? not.text : ampel(p).find(a => a.zustand === 'schlecht')?.text ?? null;
}

const treuefolge = (p: Partie, s: Staat, art: Ereignisart, fuer: ReturnType<typeof fuersprache>, wahl: number): Treuefolge[] => antworttreue(p, s, art, fuer, wahl).filter(t => t.wert).map(({ amt, wert }) => ({ amt, wert }));
function sitzung(p: Partie, s: Staat): Sitzungsansicht | null {
  if (!istSitzung(s)) return null;
  const e = entscheidungen(p).find(x => x.art === 'ereignis')!, liste = vertretungen(s), fuer = fuersprache(s), treue = (wahl: number) => treuefolge(p, s, s.ereignis!.art, fuer, wahl);
  const kuchen = s.ereignis!.art === 'aufschwung';
  return { kuchen, ruft: !kuchen ? SITZUNG.einladung : kriegszeit(p) ? SITZUNG.ernst : SITZUNG.kuchen, von: e.absender ? `${e.absender.name}, ${e.absender.amt}` : '', text: e.text, loesungen: liste.map(v => ({ amt: v.amt, satz: v.satz, wahl: e.wahlen[v.wahl], auch: v.auch, treue: treue(v.wahl) })), offen: e.wahlen.flatMap((wahl, i) => liste.some(v => v.wahl === i) ? [] : [{ wahl, treue: treue(i) }]) };
}
/** Wem die angekündigte Akte gehört, sonst wem die offene gehören könnte */
function akte(p: Partie, s: Staat): Kabinettsansicht['akte'] {
  const { ereignis: e, naht: n } = s, art = e?.art ?? n?.art, amt = art && aktenamt(art)?.amt, da = !!amt && !!ministerVon(s, amt), zugeteilt = kabinettVon(s).akte, an = !e && zugeteilt?.art === art && zugeteilt ? zugeteilt.an : 'dir';
  return art ? { titel: ereigniswerte(art).titel, an, in: e ? 0 : Math.max(0, n!.ab - monat(p)), aktion: an !== 'dir' ? { art: 'akte', an: 'dir' } : da && !istThema(art) ? { art: 'akte', an: 'minister' } : null } : null;
}

const rat = (s: Staat): Kabinettsansicht['rat'] => { const r = aktenrat(s); return r && { ...r, name: nameVon(ministerVon(s, r.amt)!) }; };

/** null im Testlauf Europa. Ohne Kabinett sind alle Stühle leer. */
export function kabinett(p: Partie): Kabinettsansicht | null {
  if (p.umfang !== 'land') return null;
  const s = p.staaten[SPIELER], k = kabinettVon(s), da = besetzte(s), drang = da.length ? dringlich(p, s) : [], stuehle = AMTLISTE.map(amt => stuhl(p, s, amt, drang)), x = ministerVon(s, 'wirtschaft'), fuer = fuersprache(s), { ereignis } = s;
  return {
    mitreden: k.mitreden, ruht: bericht(s).warnung, regler: MITREDENLISTE.map(wie => ({ wie, an: k.mitreden === wie, aktion: { art: 'mitreden', wie } })),
    stuehle,
    vorschlag: AMTLISTE.filter(amt => !da.some(x => x.amt === amt)).flatMap(amt => {
      const frei = bewerber(s, amt), wer = frei.includes(VORSCHLAG[amt]) ? VORSCHLAG[amt] : [...frei].sort((a, b) => MINISTER[a].ehrgeiz - MINISTER[b].ehrgeiz)[0];
      return wer ? [{ amt, wer, aktion: { art: 'ernenne' as const, amt, wer } }] : [];
    }),
    blase: blase(p, s, stuehle), bericht: lagebericht(p, s), sitzung: sitzung(p, s), akte: akte(p, s), rat: rat(s), drueckt: drueckt(p, s), ernst: !darfScherzen(p, s), kuh: s.schnaps?.at(-1)?.was === 'kuh' && s.schnaps.at(-1)!.ende === undefined,
    aktentreue: ereignis && da.length && !istSitzung(s) ? ereigniswerte(ereignis.art).wahlen.map((_, i) => treuefolge(p, s, ereignis.art, fuer, i)) : [],
    staedte: {
      offen: stilfrageOffen(p, s), stil: k.staedte.stil, wahlen: STILFRAGE.wahlen.map(({ stil, name, text }) => ({ stil, name, text: fuelle(text, { stil: x ? eigenerStil(x) : 'alt' }), an: k.staedte.stil === stil, aktion: { art: 'stadtfrage', stil } })),
      behalten: [...new Set([...offeneStaedte(p).map(x => x.name), ...k.staedte.behalten])].map(stadt => { const an = k.staedte.behalten.includes(stadt); return { stadt, an, aktion: { art: 'stadtvorbehalt', stadt, an: !an } }; }),
    },
  };
}
