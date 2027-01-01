import type { Befehlsart, Haltung, Seite } from '../../schlachtsicht';

/* Was nur die Bedienung des Gefechts sagt. Was im Gefecht geschieht, sagen die Regeln in `werte/schlachttexte.ts`. {v} ist ein Verband. */

export const WAHL = { titel: 'Wer willst du sein?', laedt: 'Der Stadtplan wird ausgebreitet …', fehler: 'Das Gefecht lässt sich auf diesem Rechner nicht öffnen. Deiner Partie ist nichts geschehen.' };
export const KOPF: Readonly<Record<'besprechung' | 'aufstellung' | 'gefecht' | 'ende', (wir: Seite) => string>> = {
  besprechung: () => 'Lagebesprechung', aufstellung: () => 'Aufstellung', gefecht: wir => wir ? 'Du verteidigst' : 'Du greifst an', ende: () => 'Das Gefecht ist vorbei',
};
export const GENERAL = { name: 'General übernimmt', hilfe: '{g} führt, du schaust zu' };
export const PAUSE = 'Pause. Befehle kommen trotzdem an.';

export const BESPRECHUNG = { akte: 'Lagebesprechung, 5 Uhr 40', plan: 'Der Plan des Generals', andere: 'Ein anderer Plan?', merke: 'Merk dir eins:', weiter: 'Aufstellung ansehen', allein: 'General übernimmt', zurueck: 'Zum Startmenü', legende: '■ Du. Die Pfeile zeigen, wohin deine Leute gehen.', halten: '■ Du. Die Quadrate zeigen, wo deine Leute halten, die Striche, wohin sie ausweichen.' };
export const AUFSTELLUNG = { plan: 'Plan des Generals', los: 'Gefecht beginnen', karte: 'Karte schieben: rechte Maustaste ziehen oder WASD.', stehen: 'Barrikade' };

/** Fett und dahinter, was als Nächstes zu tun ist. Ein Satz, höchstens zwei */
export type Zeile = readonly [string, string];
export const RAT = {
  planmaessig: ['Alles steht nach Plan.', 'Zieh Verbände, wenn du es anders willst.'], ziehe: ['Zieh {v}, wohin du willst.', 'Die Schilde zeigen Deckung.'], zieheRohre: ['Zieh {v}, wohin du willst.', 'Der Kreis zeigt, wie weit die Artillerie reicht.'],
  zieheBarrikade: ['Zieh die Barrikade auf eine markierte Straße.', 'Panzer kommen nicht vorbei, Infanterie muss sie erst räumen.'],
  sprengung: ['Die Brücke fliegt in {n} Sekunden in die Luft.', 'Weg von dort!'], gleich: ['Die Brücke fliegt jetzt in die Luft.', 'Weg von dort!'],
  zielen: ['{b}: Klick auf das Ziel.', 'Esc bricht ab.'], zielenTasten: ['{b}: Führ die Marke mit den Pfeiltasten zum Ziel.', 'Esc bricht ab.'], tasten: ['Die Eingabetaste bestätigt.', 'Esc bricht ab.'],
  general: ['{g} führt.', 'Du kannst jederzeit eingreifen.'],
  ansage: ['{g}:', '{b}'], plan: ['Der Plan:', '{b}'], waehle: ['Klick auf einen Verband.', 'Mehrere wählst du mit einem Rahmen.'], warte: ['Deine Leute stehen bereit.', 'Schau, wo der Gegner kommt, und schick dort Hilfe hin.'],
  zugTasten: ['Drück {g} für {b}.', 'Dann führst du die Marke mit den Pfeiltasten zum Ziel.'],
  zug: ['Zieh von {v} zum Ziel.', 'Oder drück Vorrücken und klick dann hin.'], zugRohre: ['Zieh von {v} auf ein Ziel.', 'Dorthin schießt dann die Artillerie.'],
} as const satisfies Readonly<Record<string, Zeile>>;
export const NIEMAND: Zeile = ['Niemand gewählt', 'Klick auf einen Verband'];
export const HINSEHEN = 'Hinsehen', NACH_PLAN = 'Nach Plan';
/** Taste P, wenn der Plan gerade nichts will */
export const KEIN_SCHRITT = 'Im Plan ist gerade nichts zu tun. Deine Leute sind unterwegs, kämpfen oder halten.';

/** Hinter dem Namen des Befehls, wenn am Ziel ein Gegner bekannt ist */
export const AUSSICHT = { gut: 'gute Aussicht', eng: 'das wird eng', schlecht: 'er ist stärker' } as const;
/** Ein Teil der Gewählten kann den Befehl nicht ausführen */
export const BLEIBT = '{v} bleibt hier. {b}';
/** Zurückziehen führt nirgendwohin */
export const SCHON_SICHER = 'schon am sichersten Platz';

export const DECKUNG = ['ohne Deckung', 'etwas Deckung', 'gute Deckung', 'beste Deckung'] as const;
/** Zweite Zeile in der Liste, wenn die Haltung mehr sagt als der Befehl */
export const HALTUNG: Readonly<Partial<Record<Haltung, string>>> = { weicht: 'Weicht zurück', flieht: 'Läuft davon', ergeben: 'Hat aufgegeben' };
export const TUT: Readonly<Record<Befehlsart, string>> = { vorruecken: 'Rückt vor', halten: 'Hält', umgehen: 'Umgeht', unterstuetzen: 'Schießt', zurueck: 'Geht zurück' };
export const LISTE = { titel: 'Deine Verbände', kaempft: 'Kämpft', bereit: 'Macht sich bereit', abgeschnitten: 'Abgeschnitten', duckt: 'Unter Feuer', weg: 'Nicht mehr dabei', duFuehrst: 'du führst', kraft: 'Infanterie', weicht: 'Unter dem Strich musst du weichen.' };
/** Wem ein Viertel gehört */
export const BESITZ = { wir: 'Deins', die: 'Gegner', offen: 'Umkämpft', ziel: 'Ziel', darum: 'Um dieses Viertel geht es.' };

export const SCHLUSS = {
  akte: 'Manöverbericht nach {m}:{s} Minuten', /** Im Feldzug */ einsatz: 'Gefechtsbericht nach {m}:{s} Minuten', warum: 'Warum es so kam', du: '■ Du', gegner: '◆ Gegner', ausgefallen: 'Ausgefallen', gefangen: 'Gefangen', gewichen: 'Verlorene Verbände', von: '{n} von {alle}', preis: 'Der Preis:',
  general: 'Geführt hat {g}.', beide: '{g} hat {m} von {alle} Minuten geführt, den Rest du.',
  nochmal: 'Noch einmal, gleiche Lage', tauschen: 'Seite tauschen', menue: 'Zum Startmenü',
};
export const MENUE = { titel: 'Gefecht angehalten', weiter: 'Weiter', vorn: 'Noch einmal von vorn', aufgeben: 'Gefecht aufgeben', sicher: { aufgeben: 'Wirklich aufgeben?', vorn: 'Wirklich von vorn?' } as Readonly<Record<string, string>>, folge: 'Das Gefecht ist dann verloren.', menue: 'Zum Startmenü' };

/** Zeilen für die Seite „Steuerung“ im Menü des Gefechts */
export const STEUERUNG: readonly (readonly [string, string])[] = [
  ['Klick, Rahmen ziehen', 'Verbände wählen, mit Umschalt dazu'],
  ['Vom Verband zum Ziel ziehen', 'Vorrücken, Artillerie schießt'],
  ['Rechtsklick auf ein Ziel', 'Dasselbe für alle Gewählten'],
  ['V, H, U, F, Z', 'Vorrücken, Halten, Umgehen, Unterstützen, Zurückziehen'],
  ['Pfeiltasten, dann Eingabe', 'Ziel oder Platz ohne Maus'],
  ['Tab, Strg und A', 'Nächster Verband, alle'],
  ['N', 'Dorthin, wo du gebraucht wirst'],
  ['G', 'General übernimmt, an und aus'],
  ['B', 'Gefecht beginnen'],
  ['P', 'Aufstellen nach Plan, im Gefecht der nächste Schritt'],
  ['Rechte Maustaste ziehen, WASD', 'Karte schieben'],
  ['Klick auf die kleine Karte', 'Dorthin springen'],
  ['Q und E', 'Karte drehen'],
  ['Mausrad, + und −', 'Zoomen'],
  ['Leertaste, 1, 2', 'Pause, Tempo'],
  ['L', 'Ton aus und an'],
  ['Esc', 'Abbrechen, dann Menü'],
];
