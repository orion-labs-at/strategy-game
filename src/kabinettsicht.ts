/**
 * Teil der Schnittstelle: das Kabinett für den Reiter am langen Tisch, die Gesichter auf der Karte, den Lagebericht und die Sitzung.
 * Hier wird nur gelesen. Keine dieser Abfragen verändert die Partie. Jeder Knopf bringt seinen fertigen Befehl mit.
 */
import { besetzte, bewerber, datum, entlassungsfolgen, kabinettVon, ministerVon, monat, type Aktion, type Kabinett, type Minister, type Partie, type Staat } from './logik';
import { ABGABEN, AEMTER, AMTLISTE, MINISTER, ministerwerte, MITREDENLISTE, RICHTLINIEN, RICHTLINIENLISTE, TREUE, VORSCHLAG, type Abgabe, type Amt, type Aufgabe, type MinisterNr, type Mitreden, type Richtlinie } from './werte/kabinett';
import { SPIELER } from './werte/staaten';
import { fuelle } from './werte/themen';
import type { Entscheidung } from './weltsicht';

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
  /** Leer, solange eine Aufgabe läuft. Das Dringendste zuerst */
  angebote: Angebot[];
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
export interface Blase { amt: Amt; text: string; knoepfe: { text: string; aktion: Aktion | 'tisch' | 'weg' }[] }
export interface Lagebericht { von: string; bis: string; zeilen: { amt: Amt; text: string }[] }
export interface Sitzungsansicht { text: string; loesungen: { amt: Amt; satz: string; wahl: Entscheidung['wahlen'][number]; /** Wer das ebenso sieht */ auch: Amt[] }[]; /** Antworten, für die niemand spricht */ offen: Entscheidung['wahlen'] }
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
  /** Wem die angekündigte Akte gehört, und der Knopf, um sie zu nehmen oder abzugeben */
  akte: { titel: string; an: 'dir' | Amt; in: number; aktion: Aktion | null } | null;
  /** Die Grundsatzfrage Alt oder neu, sobald sie ansteht, und die Städte, die du dir vorbehalten kannst */
  staedte: { offen: boolean; stil: Kabinett['staedte']['stil']; wahlen: { stil: NonNullable<Kabinett['staedte']['stil']>; aktion: Aktion }[]; behalten: { stadt: string; an: boolean; aktion: Aktion }[] };
}

const laune = (treue: number): Laune => treue >= 65 ? 'gut' : treue >= TREUE.widerspruch ? 'ruhig' : treue >= TREUE.interna ? 'schlecht' : 'offen';

function stuhl(p: Partie, s: Staat, amt: Amt): Stuhlansicht {
  const x = ministerVon(s, amt), k = kabinettVon(s), wer = x?.wer ?? null;
  return {
    amt, name: AEMTER[amt].name, person: wer, bewerber: bewerber(s, amt).map(b => ({ wer: b, aktion: x ? null : { art: 'ernenne', amt, wer: b } })),
    abgabe: x?.abgabe ?? 'ichSelbst', stufen: x ? ABGABEN.map(wie => ({ wie, an: x.abgabe === wie, aktion: { art: 'abgabe', amt, wie } })) : [],
    treue: Math.round(x?.treue ?? 0), trend: x ? richtung(p, x) : 0, laune: laune(x?.treue ?? 0), gruende: x?.gruende.map(({ text, wert, monat }) => ({ text, wert, monat })) ?? [],
    aufgabe: null, angebote: [],
    richtlinien: x ? RICHTLINIENLISTE.filter(r => RICHTLINIEN[r].amt === amt).map(was => { const an = x.richtlinien.includes(was); return { was, name: RICHTLINIEN[was].name, text: RICHTLINIEN[was].text, an, aktion: { art: 'richtlinie', amt, was, an: !an } }; }) : [],
    frage: x?.frage ? { text: x.frage.text, grund: x.frage.grund, geld: x.frage.geld, ja: { art: 'ministerfrage', amt, ja: true }, nein: { art: 'ministerfrage', amt, ja: false } } : null,
    bedingung: x && bedingung(p, x), geheimnis: x?.bekannt ? geheimnis(x) : null,
    erledigt: k.buch.filter(e => e.amt === amt).map(e => ({ monat: e.monat, text: e.text, grund: e.grund ?? null, feld: e.feld })),
    beimEntlassen: x ? abschied(p, s, amt, x) : [], entlassen: x ? { art: 'entlasse', amt } : null,
  };
}
const richtung = (p: Partie, x: Minister): -1 | 0 | 1 => Math.sign(x.gruende.reduce((n, g) => n + (monat(p) - g.monat <= 3 ? g.wert : 0), 0)) as -1 | 0 | 1;
function geheimnis(x: Minister): Stuhlansicht['geheimnis'] { const { titel, text } = ministerwerte(x.wer).geheimnis; return { titel, text: fuelle(text, { n: Math.round(x.dose ?? 0) }) }; }
function bedingung(p: Partie, x: Minister): Stuhlansicht['bedingung'] {
  const { bedingung: b, bedingungText: text } = ministerwerte(x.wer), frist = 'monate' in b ? Math.max(0, x.seit + b.monate - monat(p)) : null;
  return { text, stand: x.bedingung ?? 'offen', nochMonate: x.bedingung ? null : frist };
}
function abschied(p: Partie, s: Staat, amt: Amt, x: Minister): string[] {
  const f = entlassungsfolgen(p, s, amt)!, { frau } = ministerwerte(x.wer), Er = frau ? 'Sie' : 'Er', punkte = (n: number) => `${-n} ${n === -1 ? 'Punkt' : 'Punkte'}`;
  return [
    `Stimmung im ganzen Land: −${punkte(f.stimmung)}.${f.stimmung < -1 ? ` ${Er} ist erst seit ${datum(x.seit)} da.` : ''}`, 'Der Stuhl ist leer. Bis jemand kommt, machst du es selbst.',
    ...(f.aufgabe ? ['Die laufende Aufgabe bleibt liegen.'] : []), ...(f.gegenseite ? [`${Er} ist ehrgeizig und redet dann bei der Gegenseite über dich: noch einmal −${punkte(f.gegenseite)}.`] : []), `${Er} kommt vor der nächsten Wahl nicht wieder.`,
  ];
}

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
    blase: null, bericht: null, sitzung: null, akte: null, staedte: { offen: false, stil: k.staedte.stil, wahlen: [], behalten: [] },
  };
}
