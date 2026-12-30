/**
 * Teil der Schnittstelle: das Kabinett für den Reiter am langen Tisch, die Gesichter auf der Karte, den Lagebericht und die Sitzung.
 * Hier wird nur gelesen. Keine dieser Abfragen verändert die Partie. Jeder Knopf bringt seinen fertigen Befehl mit.
 */
import {
  aktenrat, angebote, antworttreue, aufgabentext, besetzte, besuchProblem, bewerber, datum, entlassungsfolgen, fuersprache, geschafft, istSitzung, kabinettVon, letzterBesuch, ministerVon, monat, nameVon, offeneStaedte, schaetze, stilfrageOffen, streikgefahr, vertretungen, vorratslage,
  type Aktion, type Bucheintrag, type Kabinett, type Minister, type Partie, type Schaetzung, type Staat,
} from './logik';
import { ereigniswerte } from './werte/ereignisse';
import { AUFGABE, VERSPROCHEN } from './werte/kabinetttexte';
import { BESUCH } from './werte/politik';
import { ABGABEN, aktenamt, AEMTER, AMTLISTE, AUFGABENREGEL, aufgabenwerte, BERICHT, MINISTER, ministerwerte, MITREDENLISTE, RICHTLINIEN, RICHTLINIENLISTE, STILFRAGE, TREUE, VORSCHLAG, type Abgabe, type Amt, type Aufgabe, type MinisterNr, type Mitreden, type Richtlinie } from './werte/kabinett';
import { SPIELER } from './werte/staaten';
import { fuelle, imBezirk, inMonaten, zitat } from './werte/themen';
import { entscheidungen, type Entscheidung } from './weltsicht';

export type Laune = 'gut' | 'ruhig' | 'schlecht' | 'offen';
export type Urteil = 'reicht' | 'knapp' | 'nicht';
/** Ein Angebot, das man einem Minister machen kann, mit ehrlicher Schätzung. `satz` sagt, warum es reicht oder nicht. */
export interface Angebot { was: Aufgabe; titel: string; text: string; bis: string; kosten: number; urteil: Urteil; satz: string; aktion: Aktion }
export interface Stuhlansicht {
  amt: Amt; name: string;
  person: MinisterNr | null;
  /** Wer sich um diesen Stuhl bewirbt. `aktion` ist null, solange dort jemand sitzt. */
  bewerber: { wer: MinisterNr; aktion: Aktion | null }[];
  abgabe: Abgabe;
  /** Alle drei Stufen als Knöpfe */
  stufen: { wie: Abgabe; an: boolean; aktion: Aktion }[];
  /** 0 bis 100, 0 bei leerem Stuhl. `trend`: Richtung der letzten drei Monate */
  treue: number; trend: -1 | 0 | 1; laune: Laune;
  gruende: { text: string; wert: number; monat: number }[];
  aufgabe: { was: Aufgabe; titel: string; text: string; ist: number; soll: number; einheit: string; nochMonate: number; urteil: Urteil; satz: string; /** Nimmt sie zurück. `uebel`: Das nimmt er übel. */ zurueck: Aktion; uebel: string | null } | null;
  /** Was er übernehmen könnte, auch statt der laufenden Aufgabe. Das Dringendste zuerst */
  angebote: Angebot[];
  /** Warum es gerade nichts zu vergeben gibt: Er macht Pause, die Wahl ist zu nah, oder es fehlt nichts */
  still: 'pause' | 'wahl' | 'nichts' | null;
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
export interface Blase { amt: Amt; text: string; knoepfe: { text: string; aktion: Aktion | 'tisch' | 'aufgabe' | 'gesetze' | 'weg' }[] }
/** Alle drei Monate neu, höchstens drei Zeilen, das Schwerste zuerst. `nr` zählt die Berichte, dann merkst du, welcher neu ist. */
export interface Lagebericht { nr: number; von: string; bis: string; zeilen: { amt: Amt; text: string }[] }
/** Wessen Treue sich mit einer Antwort um wie viel ändert */
export interface Treuefolge { amt: Amt; wert: number }
export interface Sitzungsansicht { /** Wer da fordert */ von: string; text: string; loesungen: { amt: Amt; satz: string; wahl: Entscheidung['wahlen'][number]; /** Wer das ebenso sieht */ auch: Amt[]; treue: Treuefolge[] }[]; /** Antworten, für die niemand spricht */ offen: { wahl: Entscheidung['wahlen'][number]; treue: Treuefolge[] }[] }
export interface Kabinettsansicht {
  mitreden: Mitreden;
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
  /** Die Grundsatzfrage Alt oder neu, sobald sie ansteht, und die Städte, die du dir vorbehalten kannst */
  staedte: { offen: boolean; stil: Kabinett['staedte']['stil']; wahlen: { stil: NonNullable<Kabinett['staedte']['stil']>; name: string; text: string; an: boolean; aktion: Aktion }[]; behalten: { stadt: string; an: boolean; aktion: Aktion }[] };
}

/** So kurz vor der Wahl liegt es an der Zeit, wenn es nichts mehr zu vergeben gibt. */
const WAHLNAH = 9;
const laune = (treue: number): Laune => treue >= 65 ? 'gut' : treue >= TREUE.widerspruch ? 'ruhig' : treue >= TREUE.interna ? 'schlecht' : 'offen';

function stuhl(p: Partie, s: Staat, amt: Amt): Stuhlansicht {
  const x = ministerVon(s, amt), k = kabinettVon(s), wer = x?.wer ?? null, frei = x ? angebote(p, s, amt) : [];
  return {
    amt, name: AEMTER[amt].name, person: wer, bewerber: bewerber(s, amt).map(b => ({ wer: b, aktion: x ? null : { art: 'ernenne', amt, wer: b } })),
    abgabe: x?.abgabe ?? 'ichSelbst', stufen: x ? ABGABEN.map(wie => ({ wie, an: x.abgabe === wie, aktion: { art: 'abgabe', amt, wie } })) : [],
    treue: Math.round(x?.treue ?? 0), trend: x ? richtung(p, x) : 0, laune: laune(x?.treue ?? 0), gruende: x?.gruende.map(({ text, wert, monat }) => ({ text, wert, monat })) ?? [],
    aufgabe: x && aufgabe(p, s, amt, x), angebote: x ? frei.map(a => ({ was: a.was, ...aufgabentext(s, a), bis: datum(a.bis), kosten: a.geld, urteil: a.urteil, satz: urteilssatz(a, x, a.was), aktion: { art: 'auftrag', amt, was: a.was, ...(a.bezirk !== undefined && { bezirk: a.bezirk }) } })) : [],
    still: !x || x.aufgabe || frei.length ? null : monat(p) < x.aufgabeAb ? 'pause' : !p.frei && s.politik.wahl - monat(p) <= WAHLNAH ? 'wahl' : 'nichts',
    richtlinien: x ? RICHTLINIENLISTE.filter(r => RICHTLINIEN[r].amt === amt).map(was => { const an = x.richtlinien.includes(was); return { was, name: RICHTLINIEN[was].name, text: RICHTLINIEN[was].text, an, aktion: { art: 'richtlinie', amt, was, an: !an } }; }) : [],
    frage: x?.frage ? { text: x.frage.text, grund: x.frage.grund, geld: x.frage.geld, ja: { art: 'ministerfrage', amt, ja: true }, nein: { art: 'ministerfrage', amt, ja: false } } : null,
    bedingung: x && bedingung(p, x), geheimnis: x?.bekannt ? geheimnis(x) : null,
    erledigt: k.buch.filter(e => e.amt === amt).map(e => ({ monat: e.monat, text: e.text, grund: e.grund ?? null, feld: e.feld })),
    beimEntlassen: x ? abschied(p, s, amt, x) : [], entlassen: x ? { art: 'entlasse', amt } : null,
  };
}
/** Ohne Schmeichelei: So lange dauert es, so viel Zeit ist, so viel kostet es. */
function urteilssatz({ urteil, monate, frist, geld, imMonat, vorhaben, zuTeuer }: Schaetzung, x: Minister, was: Aufgabe): string {
  const n = (z: number) => z === 1 ? 'einen Monat' : `${z} Monate`, kosten = imMonat > 0 ? ` Das kostet rund ${imMonat} Geld im Monat.` : geld ? ` Das kostet rund ${geld} Geld.` : was === 'kasse' ? ' So lange sparen alle Ämter.' : '';
  if (!vorhaben) return `Das kommt fast von selbst.${kosten}`;
  if (urteil === 'nicht') return monate > frist ? `Allein nicht zu schaffen: ${nameVon(x)} bräuchte etwa ${n(monate)}, Zeit sind ${frist}. Hilf mit.${kosten}` : `Allein nicht zu schaffen. Hilf mit.${kosten}`;
  if (zuTeuer) return `Zu schaffen, aber bis zur Wahl ist dann die Kasse leer.${kosten}`;
  if (aufgabenwerte(was).stichtag) return `${urteil === 'knapp' ? 'Das wird knapp' : 'Das reicht'}. Abgerechnet wird erst am letzten Tag, in ${frist === 1 ? 'einem Monat' : `${frist} Monaten`}.${kosten}`;
  return `${urteil === 'reicht' ? 'Das reicht' : monate <= frist * AUFGABENREGEL.reicht ? `Die Zeit reicht, aber ${aufgabenwerte(was).schwankt}` : 'Das wird knapp'}: etwa ${n(monate)}, Zeit sind ${frist}.${kosten}`;
}
function aufgabe(p: Partie, s: Staat, amt: Amt, x: Minister): Stuhlansicht['aufgabe'] {
  const a = x.aufgabe;
  if (!a) return null;
  const { menge, einheit } = aufgabenwerte(a.was), e = schaetze(p, s, amt, a.was, a.bezirk, a);
  return { was: a.was, ...aufgabentext(s, a), ist: Math.min(menge, Math.max(0, Math.floor(geschafft(p, s, a)))), soll: menge, einheit, nochMonate: a.bis - monat(p), urteil: e.urteil, satz: urteilssatz(e, x, a.was), zurueck: { art: 'auftrag', amt, was: null }, uebel: ministerwerte(x.wer).bedingung.art === 'fertigmachen' && !x.bedingung ? `${nameVon(x)} hatte dein Wort, dass er alles fertig machen darf.` : null };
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

/** Was seit dem vorletzten Bericht war und was gerade drückt. null, solange niemand da ist oder noch kein Vierteljahr um ist */
function lagebericht(p: Partie, s: Staat): Lagebericht | null {
  const da = besetzte(s), G = BERICHT.gewicht, bis = Math.floor(monat(p) / BERICHT.alle) * BERICHT.alle, von = bis - BERICHT.alle, zeilen: { amt: Amt; text: string; wie: number }[] = [];
  if (!da.length || !bis) return null;
  const war = kabinettVon(s).buch.filter(e => e.monat >= von && e.monat < bis), sag = (amt: Amt, wie: number, text: string) => { zeilen.push({ amt, wie, text }); };
  for (const e of war) if (ministerVon(s, e.amt)?.wer === e.wer && e.art !== 'vorhaben' && e.art !== 'person') sag(e.amt, gewicht(e), e.akte?.sechste ? `${e.text} Bei dir lagen schon genug große Fragen.` : e.art === 'aufgabe' ? e.text.replace(/^(Nicht g|G)eschafft: (.*)$/, (_, wie, titel) => `${zitat(titel)} ist ${wie === 'G' ? '' : 'nicht '}geschafft.`) : e.text);
  const not = vorratslage(p, s), wirtschaft = ministerVon(s, 'wirtschaft'), inneres = ministerVon(s, 'inneres');
  if (wirtschaft && not.zustand !== 'gut') sag('wirtschaft', not.zustand === 'schlecht' ? G.not : G.achtung, not.text);
  // Lüttjohann meldet Sturm, wenn das Dach schon fehlt.
  const spaet = !!inneres && ministerwerte(inneres.wer).geheimnis.art === 'spaetmelder';
  if (inneres) for (const b of s.bezirke) if (b.streik ? !spaet || b.streik.ab - monat(p) < 2 : !spaet && (streikgefahr(p, s, b)?.in ?? 9) < 2) sag('inneres', G.gaert, b.streik ? `${imBezirk(b.name).replace(/^i/, 'I')} ${b.streik.ab > monat(p) ? `drohen die ${GRUPPE[b.streik.gruppe]} mit Streik` : `streiken die ${GRUPPE[b.streik.gruppe]}`}.` : `${imBezirk(b.name).replace(/^i/, 'I')} gärt es. Bald drohen sie mit Streik.`);
  for (const { amt, x } of da) {
    const a = x.aufgabe, getan = war.filter(e => e.amt === amt && e.wer === x.wer && e.art === 'vorhaben'), geld = getan.reduce((n, e) => n + (e.geld ?? 0), 0);
    if (a) { const e = schaetze(p, s, amt, a.was, a.bezirk, a); if (e.urteil !== 'reicht') sag(amt, G.knapp, `${zitat(aufgabentext(s, a).titel)} ${e.urteil === 'knapp' ? 'wird knapp' : 'ist allein nicht zu schaffen'}.`); }
    if (x.treue < TREUE.widerspruch) sag(amt, G.treue, x.treue < TREUE.interna ? 'Denkt ans Aufhören.' : 'Hört nur noch halb auf dich.');
    if (!a && monat(p) - Math.max(x.seit, x.aufgabeAb) >= BERICHT.ohneAuftrag && angebote(p, s, amt).length) sag(amt, G.ohneAuftrag, 'Wartet auf eine Aufgabe von dir.');
    if (getan.length) sag(amt, G.vorhaben, getan.length === 1 ? `${getan[0].text}.` : `${getan.length} Vorhaben erledigt${geld ? `, für ${Math.round(geld)} Geld` : ''}. Zuletzt: ${getan[0].text}.`);
  }
  // Erst kommt jeder einmal zu Wort, dann das Nächstschwere.
  zeilen.sort((a, b) => b.wie - a.wie);
  const erste = zeilen.filter((z, i) => zeilen.findIndex(y => y.amt === z.amt) === i), alle = [...erste, ...zeilen.filter(z => !erste.includes(z))].slice(0, BERICHT.punkte).sort((a, b) => b.wie - a.wie);
  return { nr: bis / BERICHT.alle, von: datum(von), bis: datum(bis), zeilen: alle.map(({ amt, text }) => ({ amt, text })) };
}
const GRUPPE = { arbeiter: 'Arbeiter', bauern: 'Bauern', unternehmer: 'Unternehmer' };
function gewicht(e: Bucheintrag): number {
  const G = BERICHT.gewicht;
  if (e.akte) return e.akte.sechste ? G.sechste : aktenamt(e.akte.art)?.klasse === 'C' ? G.alltag : G.akte;
  return e.art === 'aufgabe' ? G.aufgabe : e.art === 'treue' ? e.gut === false ? G.treue : G.geheimnis : G.alltag;
}

/* ---------- Was gerade ansteht ---------- */

const SPAETER = { text: AUFGABE.spaeter, aktion: 'weg' } as const, ZUM_TISCH: Blase['knoepfe'] = [{ text: 'Zum Tisch', aktion: 'tisch' }, SPAETER], AUFGEBEN: Blase['knoepfe'] = [{ text: AUFGABE.naechste, aktion: 'aufgabe' }, SPAETER], ZU_DEN_GESETZEN: Blase['knoepfe'] = [{ text: 'Zu den Gesetzen', aktion: 'gesetze' }, SPAETER];
/** Wer einen Besuch von dir verlangt hat, erinnert zwei Monate vorher daran und nennt gleich den Bezirk, in dem es am nötigsten ist. */
const VORWARNUNG = { gesetz: 3, besuch: 2 }, NEULICH = 3;
function hinfahren(p: Partie, s: Staat): Blase['knoepfe'] {
  const [wo] = s.bezirke.map((b, bezirk) => ({ b, bezirk })).filter(x => !besuchProblem(p, s, x.bezirk)).sort((x, y) => x.b.zustimmung - y.b.zustimmung);
  return wo ? [{ text: fuelle(VERSPROCHEN.hin, { ort: wo.b.name, kosten: BESUCH.kosten }), aktion: { art: 'besuch', bezirk: wo.bezirk } }, SPAETER] : ZUM_TISCH;
}
/** Höchstens eine Sache spricht dich an, die eiligste zuerst. */
function blase(p: Partie, s: Staat): Blase | null {
  const da = besetzte(s), m = monat(p);
  for (const { amt, x } of da) if (x.frage) return { amt, text: `${x.frage.text}? ${x.frage.grund}`, knoepfe: [{ text: 'Mach das', aktion: { art: 'ministerfrage', amt, ja: true } }, { text: 'Lieber nicht', aktion: { art: 'ministerfrage', amt, ja: false } }] };
  for (const { amt, x } of da) if (x.treue < TREUE.interna) return { amt, text: `${nameVon(x)} denkt ans Aufhören. ${x.gruende.find(g => g.wert < 0)?.text ?? ''}`.trim(), knoepfe: ZUM_TISCH };
  for (const { amt, x } of da) {
    const b = bedingung(p, x)!, { art } = ministerwerte(x.wer).bedingung;
    if (b.stand === 'offen' && b.nochMonate !== null && (art === 'gesetz' || art === 'besuch') && b.nochMonate <= VORWARNUNG[art]) return { amt, text: fuelle(b.nochMonate ? VERSPROCHEN.rest : VERSPROCHEN.heute, { text: b.text, n: b.nochMonate }), knoepfe: art === 'besuch' ? hinfahren(p, s) : ZU_DEN_GESETZEN };
  }
  if (stilfrageOffen(p, s)) return { amt: 'wirtschaft', text: STILFRAGE.kurz, knoepfe: STILFRAGE.wahlen.map(w => ({ text: w.name, aktion: { art: 'stadtfrage', stil: w.stil } })) };
  // Wer etwas geschafft hat, sagt es dir selbst, sobald er wieder etwas übernehmen kann.
  for (const { amt, x } of da) if (!x.aufgabe && m >= x.aufgabeAb) {
    const e = kabinettVon(s).buch.find(y => y.amt === amt && y.wer === x.wer && y.art === 'aufgabe');
    if (e?.gut && m - e.monat <= NEULICH && angebote(p, s, amt).length) return { amt, text: fuelle(AUFGABE.geschafft, { titel: e.text.replace(/^Geschafft: /, '') }), knoepfe: AUFGEBEN };
  }
  for (const { amt, x } of da) if (!x.aufgabe && ministerwerte(x.wer).ehrgeiz >= TREUE.ehrgeizAb && m > x.erfolg && (m - x.erfolg) % TREUE.stillstand >= TREUE.stillstand - 2 && angebote(p, s, amt).length) return { amt, text: `${nameVon(x)} wartet seit ${inMonaten(m - x.erfolg).replace(/^in /, '')} auf eine Aufgabe.`, knoepfe: AUFGEBEN };
  return null;
}

function sitzung(p: Partie, s: Staat): Sitzungsansicht | null {
  if (!istSitzung(s)) return null;
  const e = entscheidungen(p).find(x => x.art === 'ereignis')!, liste = vertretungen(s), fuer = fuersprache(s), treue = (wahl: number) => antworttreue(p, s, 'ruhrlohn', fuer, wahl).filter(t => t.wert).map(({ amt, wert }) => ({ amt, wert }));
  return { von: e.absender ? `${e.absender.name}, ${e.absender.amt}` : '', text: e.text, loesungen: liste.map(v => ({ amt: v.amt, satz: v.satz, wahl: e.wahlen[v.wahl], auch: v.auch, treue: treue(v.wahl) })), offen: e.wahlen.flatMap((wahl, i) => liste.some(v => v.wahl === i) ? [] : [{ wahl, treue: treue(i) }]) };
}
/** Wem die angekündigte Akte gehört, sonst wem die offene gehören könnte */
function akte(p: Partie, s: Staat): Kabinettsansicht['akte'] {
  const { ereignis: e, naht: n } = s, art = e?.art ?? n?.art, amt = art && aktenamt(art)?.amt, da = !!amt && !!ministerVon(s, amt), zugeteilt = kabinettVon(s).akte, an = !e && zugeteilt?.art === art && zugeteilt ? zugeteilt.an : 'dir';
  return art ? { titel: ereigniswerte(art).titel, an, in: e ? 0 : Math.max(0, n!.ab - monat(p)), aktion: an !== 'dir' ? { art: 'akte', an: 'dir' } : da ? { art: 'akte', an: 'minister' } : null } : null;
}

const rat = (s: Staat): Kabinettsansicht['rat'] => { const r = aktenrat(s); return r && { ...r, name: nameVon(ministerVon(s, r.amt)!) }; };

/** null im Testlauf Europa. Ohne Kabinett sind alle Stühle leer. */
export function kabinett(p: Partie): Kabinettsansicht | null {
  if (p.umfang !== 'land') return null;
  const s = p.staaten[SPIELER], k = kabinettVon(s), da = besetzte(s);
  return {
    mitreden: k.mitreden, regler: MITREDENLISTE.map(wie => ({ wie, an: k.mitreden === wie, aktion: { art: 'mitreden', wie } })),
    stuehle: AMTLISTE.map(amt => stuhl(p, s, amt)),
    vorschlag: AMTLISTE.filter(amt => !da.some(x => x.amt === amt)).flatMap(amt => {
      const frei = bewerber(s, amt), wer = frei.includes(VORSCHLAG[amt]) ? VORSCHLAG[amt] : [...frei].sort((a, b) => MINISTER[a].ehrgeiz - MINISTER[b].ehrgeiz)[0];
      return wer ? [{ amt, wer, aktion: { art: 'ernenne' as const, amt, wer } }] : [];
    }),
    blase: blase(p, s), bericht: lagebericht(p, s), sitzung: sitzung(p, s), akte: akte(p, s), rat: rat(s),
    staedte: {
      offen: stilfrageOffen(p, s), stil: k.staedte.stil, wahlen: STILFRAGE.wahlen.map(({ stil, name, text }) => ({ stil, name, text, an: k.staedte.stil === stil, aktion: { art: 'stadtfrage', stil } })),
      behalten: [...new Set([...offeneStaedte(p).map(x => x.name), ...k.staedte.behalten])].map(stadt => { const an = k.staedte.behalten.includes(stadt); return { stadt, an, aktion: { art: 'stadtvorbehalt', stadt, an: !an } }; }),
    },
  };
}
