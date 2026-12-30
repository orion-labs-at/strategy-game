/**
 * Alle Stücke der Kapelle als Text: Akkorde, Melodie, Besetzung und Ablauf. Eigene Melodien, nichts nachgemacht.
 * Wer ein Stück schreibt, gibt ihm eine eigene Tonart, ein eigenes Tempo und eine eigene Besetzung. Tests messen Takte, Umfang und Akkorde nach.
 */
export type Stimme = 'klavier' | 'vibraphon' | 'gitarre' | 'bass' | 'pauke' | 'becken' | 'besen' | 'wisch' | 'fluegelhorn' | 'klarinette' | 'posaune' | 'cello' | 'geigen' | 'streicher' | 'striche';
/** Wie es dem Land geht oder was sonst gerade ist. Zu jeder Lage gibt es mehrere Stücke. */
export type Lage = 'aufbau' | 'nacht' | 'sorge' | 'krise' | 'gefecht' | 'nachdemgefecht';
/** Bausteine der Begleitung. Jeder ist eine Methode in `Schreiber`. */
export type Satz = 'lang' | 'zwei' | 'gehend' | 'griffe' | 'rollen' | 'brechung' | 'schrumm' | 'zupf' | 'flaeche' | 'tief' | 'gegen' | 'schimmer' | 'feger' | 'kreisen' | 'grollen' | 'puls' | 'wogen' | 'herz';

export interface Teil { akkorde: readonly (readonly string[])[]; melodie: readonly (readonly string[])[] }
export interface Runde {
  /** Buchstaben aus `teile`, der Reihe nach */
  teile: string;
  /** Wer führt. Bei mehreren entscheidet der Würfel, ohne Eintrag spielt nur die Begleitung. */
  fuehrt?: string;
  /** Frei über die Akkorde statt nach Noten */
  solo?: true;
  /** Begleitung aus `Satz`, Fassungen durch | getrennt */
  satz: string;
}
export interface Stueck {
  lagen: readonly Lage[];
  /** Schläge je Minute */
  tempo: number;
  /** Schläge im Takt */
  schlaege: 3 | 4;
  /** Wohin die zweite Achtel rutscht. 0.5 ist gerade, 0.66 ist Triole. */
  swing: number;
  /** Gleicht aus, dass eine große Besetzung lauter ist als ein Klavier allein */
  laut: number;
  teile: Readonly<Record<string, Teil>>;
  runden: readonly Runde[];
}

/** Takte sind mit | getrennt. Melodie: Ton:Schläge, r ist eine Pause. */
const takte = (text: string): string[][] => text.split('|').map(t => t.trim().split(/\s+/));
const teil = (akkorde: string, melodie: string): Teil => ({ akkorde: takte(akkorde), melodie: takte(melodie) });
/** Derselbe Teil mit anderem Schluss */
const endet = (t: Teil, akkorde: string, melodie: string): Teil => { const neu = teil(akkorde, melodie), n = t.akkorde.length - neu.akkorde.length; return { akkorde: [...t.akkorde.slice(0, n), ...neu.akkorde], melodie: [...t.melodie.slice(0, n), ...neu.melodie] }; };

const WALZER = teil('Ebmaj7 | Cm7 | Fm7 | Bb7 | Ebmaj7 | Gm7 | C7 | C7 | Fm7 | Abm6 | Gm7 | C7 | F7 | Bb7 | Eb6 | Eb6',
  'Bb4:2 B4:1 | C5:2 G5:1 | F5:1 Eb5:1 C5:1 | D5:3 | Eb5:2 D5:1 | F5:2 D5:1 | Bb4:1 C5:1 E5:1 | G5:3 | Ab5:2 F5:1 | Eb5:2 B4:1 | Bb4:2 D5:1 | C5:1 Bb4:1 G4:1 | A4:1 C5:1 Eb5:1 | D5:2 C5:1 | Bb4:3 | r:3');
const ALLEE = teil('Cmaj7 | Em7 | Fmaj7 | C | Am7 | Dm7 | G7 | C',
  'G4:2 E5:2 | D5:3 B4:1 | A4:2 F5:2 | E5:3 r:1 | G5:3 E5:1 | F5:2 D5:1 A4:1 | B4:2 D5:1 F5:1 | E5:3 r:1');
const KAHN = teil('Gmaj7 | Em7 | Cmaj7 | D7 | Bm7 | Em7 | Am7 | D7',
  'B4:1 D5:2 | E5:3 | E5:1 G5:2 | D5:3 | D5:1 F#5:2 | B4:2 G4:1 | A4:1 C5:1 E5:1 | D5:3');
const AKTENBERG = teil('Gm | Gm | Ebmaj7 | D7b9 | Cm6 | Gm | A7 | D7b9',
  'D5:1 Bb4:1 G4:2 | r:1 A4:1 Bb4:1 D5:1 | Bb4:1 G4:1 Eb5:2 | D5:1 C5:1 F#4:2 | Eb5:1.5 D5:.5 C5:1 A4:1 | Bb4:3 D5:1 | C#5:2 E5:1 G5:1 | F#5:1 D5:3');
const SCHWERE = teil('Cm | Cm | Ab | Ab | Fm | Fm | G7b9 | G7b9',
  'C4:3 Eb4:1 | D4:4 | Eb4:3 C4:1 | Ab3:4 | F4:3 Ab4:1 | G4:4 | F4:2 D4:2 | B3:4');

export const STUECKE = {
  /* ---------- Alltag ---------- */

  /** Klavier allein, ruhig gebrochene Akkorde */
  fensterplatz: {
    lagen: ['aufbau'], tempo: 72, schlaege: 4, swing: 0.5, laut: 1.6,
    teile: {
      A: teil('Dmaj7 | Bm7 | Gmaj7 | A7 | F#m7 | Bm7 | Em7 A7 | D6',
        'r:1 F#5:1 E5:1 D5:1 | D5:2 B4:2 | r:1 D5:1 C#5:1 B4:1 | A4:3 r:1 | r:1 C#5:1 B4:1 A4:1 | F#4:2 B4:2 | r:1 B4:1 C#5:1 E5:1 | D5:3 r:1'),
      B: teil('Gmaj7 | Gm6 | F#m7 | B7 | Em7 | E7 | A7 | A7',
        'B4:1.5 D5:.5 G5:2 | Bb4:1.5 D5:.5 G5:2 | F#5:3 E5:1 | D#5:2 B4:2 | G4:1.5 B4:.5 E5:2 | G#4:1.5 B4:.5 D5:2 | C#5:1 E5:1 G5:2 | E5:1 C#5:1 A4:2'),
    },
    runden: [{ teile: 'A', fuehrt: 'klavier', satz: 'brechung' }, { teile: 'A', fuehrt: 'klavier', satz: 'brechung | rollen' }, { teile: 'B', fuehrt: 'klavier', satz: 'rollen | brechung' }, { teile: 'A', fuehrt: 'klavier', satz: 'brechung' }],
  },
  /** Langsamer Walzer mit Klarinette und Geigen */
  tanztee: {
    lagen: ['aufbau'], tempo: 92, schlaege: 3, swing: 0.5, laut: 1.17,
    teile: {
      A: WALZER,
      E: endet(WALZER, 'F7 | Bb7 | Eb6 | Eb6', 'A4:1 C5:1 F5:1 | G5:1 F5:1 D5:1 | Eb5:3 | r:3'),
      B: teil('Abmaj7 | Abmaj7 | Bb7 | Bb7 | Gm7 | Cm7 | F7 | F7 | Abmaj7 | Abm6 | Gm7 | C7 | F7 | F7 | Fm7 | Bb7',
        'C5:1.5 Eb5:.5 G5:1 | F5:3 | D5:1.5 F5:.5 Ab5:1 | G5:3 | D5:2 G5:1 | Eb5:2 D5:1 | C5:3 | r:1 A4:1 C5:1 | Eb5:2 C5:1 | B4:2 Ab4:1 | Bb4:2 D5:1 | E5:3 | Eb5:1.5 C5:.5 A4:1 | C5:3 | Ab4:1 C5:1 F5:1 | D5:2 r:1'),
    },
    runden: [{ teile: 'A', fuehrt: 'klarinette | klavier', satz: 'zwei schrumm' }, { teile: 'B', fuehrt: 'geigen', satz: 'zwei schrumm | zwei griffe' }, { teile: 'E', fuehrt: 'klarinette | geigen', satz: 'zwei schrumm gegen' }],
  },
  /** Vibraphon-Ballade, auch für die späten Stunden */
  abendlicht: {
    lagen: ['aufbau', 'nacht'], tempo: 58, schlaege: 4, swing: 0.6, laut: 1,
    teile: {
      A: teil('Abmaj7 | Fm7 | Bbm7 | Eb7 | Cm7 | F7b9 | Bbm7 Eb7 | Ab6',
        'G5:3 Eb5:1 | C5:1 Ab4:1 Eb5:2 | Db5:3 C5:1 | Bb4:1 G4:3 | G5:3 F5:1 | Eb5:1 C5:1 A4:2 | Db5:1 F5:1 Eb5:1 G4:1 | Ab4:3 r:1'),
      B: teil('Dbmaj7 | Dbm6 | Cm7 | F7b9 | Bbm7 | Bb7 | Eb7 | Eb7',
        'F5:2 Ab5:2 | E5:2.5 Db5:.5 Bb4:1 | Eb5:3 C5:1 | A4:1 C5:1 Eb5:1 Gb5:1 | F5:2.5 Eb5:.5 Db5:1 | D5:3 C5:1 | Bb4:1.5 G4:.5 Bb4:1 Db5:1 | Eb5:3 r:1'),
    },
    runden: [{ teile: 'A', fuehrt: 'vibraphon', satz: 'lang rollen | lang zupf' }, { teile: 'B', fuehrt: 'vibraphon | gitarre', satz: 'lang flaeche' }, { teile: 'A', fuehrt: 'vibraphon', satz: 'lang rollen gegen | lang zupf gegen' }],
  },
  /** Leiser Swing im kleinen Kreis */
  feierabend: {
    lagen: ['aufbau'], tempo: 110, schlaege: 4, swing: 0.62, laut: 1.07,
    teile: {
      A: teil('G6 | E7 | Am7 | D7 | Bm7 | E7 | Am7 D7 | G6',
        'r:.5 D5:.5 B4:1 r:2 | r:.5 D5:.5 G#4:1 B4:2 | r:.5 E5:.5 C5:1 r:2 | r:.5 C5:.5 F#4:1 A4:2 | D5:1 F#5:1 r:.5 D5:.5 B4:1 | G#4:1.5 B4:.5 D5:2 | C5:1 E5:1 F#5:.5 E5:.5 C5:1 | B4:1.5 G4:.5 r:2'),
      B: teil('Cmaj7 | C#dim7 | G6 | E7b9 | Am7 | A7 | D7 | D7',
        'E5:2 G5:1 E5:1 | E5:1.5 C#5:.5 Bb4:2 | D5:2 B4:1 G4:1 | G#4:1 B4:1 D5:1 F5:1 | E5:2 C5:1 A4:1 | C#5:1.5 E5:.5 G5:2 | F#5:1.5 D5:.5 C5:2 | A4:3 r:1'),
    },
    runden: [{ teile: 'AABA', fuehrt: 'vibraphon | gitarre', satz: 'zwei griffe feger | zwei schrumm feger' }, { teile: 'AB', fuehrt: 'klavier | gitarre', solo: true, satz: 'gehend feger' }, { teile: 'A', fuehrt: 'vibraphon | klarinette', satz: 'zwei schrumm feger' }],
  },
  /** Klarinette in der tiefen Lage, Gitarre und Besen */
  spaziergang: {
    lagen: ['aufbau'], tempo: 84, schlaege: 4, swing: 0.6, laut: 1,
    teile: {
      A: teil('Bb6 | Bb6 | Eb6 | Edim7 | Bb6 G7 | C7 | F7 | Bb6',
        'Bb4:1 F4:1 G4:1.5 Bb4:.5 | D5:2 F5:2 | Eb5:1 Bb4:1 C5:1.5 Eb5:.5 | G5:2 E5:2 | F5:1.5 D5:.5 B4:1 D5:1 | E5:1.5 C5:.5 Bb4:1 G4:1 | A4:1 C5:1 Eb5:1 A4:1 | Bb4:3 r:1'),
      B: teil('Gm7 | Gm7 | D7 | D7 | Gm7 | C7 | Cm7 | F7',
        'D5:1.5 C5:.5 Bb4:2 | r:1 G4:1 Bb4:1 D5:1 | F#5:1.5 E5:.5 D5:2 | r:1 A4:1 C5:1 D5:1 | Bb4:1.5 A4:.5 G4:2 | r:1 E4:1 G4:1 Bb4:1 | Eb5:2 C5:1 G4:1 | A4:2 C5:1 r:1'),
    },
    runden: [{ teile: 'AABA', fuehrt: 'klarinette', satz: 'zwei schrumm feger' }, { teile: 'A', fuehrt: 'gitarre | klavier', solo: true, satz: 'zwei feger' }, { teile: 'A', fuehrt: 'klarinette | fluegelhorn', satz: 'zwei schrumm feger' }],
  },
  /** Streicher mit Cello, dazu nur eine gezupfte Gitarre */
  allee: {
    lagen: ['aufbau'], tempo: 60, schlaege: 4, swing: 0.5, laut: 1.37,
    teile: {
      A: ALLEE,
      E: endet(ALLEE, 'G7 | C', 'B4:2 D5:1 B4:1 | C5:3 r:1'),
      B: teil('Am7 | Em7 | Fmaj7 | C | Dm7 | Bm7b5 | E7b9 | Am7',
        'C5:1.5 B4:.5 C5:2 | G5:2 E5:2 | A4:3 C5:1 | E5:4 | F5:1.5 E5:.5 D5:2 | D5:2 F5:2 | G#4:3 B4:1 | A4:3 r:1'),
    },
    runden: [{ teile: 'A', fuehrt: 'cello', satz: 'flaeche | zupf tief' }, { teile: 'B', fuehrt: 'geigen', satz: 'tief zupf' }, { teile: 'E', fuehrt: 'cello | geigen', satz: 'flaeche tief' }],
  },
  /** Gitarre vorn, alles gerade und leicht */
  sonntag: {
    lagen: ['aufbau'], tempo: 88, schlaege: 4, swing: 0.5, laut: 0.98,
    teile: {
      A: teil('Amaj7 | A6 | Bm7 | E7 | Bm7 | E7 | Amaj7 | A6',
        'A4:1 C#5:.5 B4:.5 F#4:2 | A4:1 C#5:.5 B4:.5 E5:2 | D5:1 C#5:.5 B4:.5 F#4:2 | G#4:1 B4:.5 D5:.5 C#5:2 | r:1 F#4:1 B4:1.5 D5:.5 | E5:2 D5:1 B4:1 | C#5:1.5 B4:.5 G#4:1 B4:1 | A4:3 r:1'),
      B: teil('Dmaj7 | Dm6 | C#m7 | F#7b9 | Bm7 | B7 | E7 | E7',
        'F#5:2 D5:1 A4:1 | F5:2 D5:1 B4:1 | E5:2 C#5:1 G#4:1 | A#4:1 C#5:1 E5:2 | D5:1.5 C#5:.5 B4:2 | A4:1 B4:1 D#5:2 | D5:1.5 B4:.5 G#4:2 | E5:2 D5:1 B4:1'),
    },
    runden: [{ teile: 'A', fuehrt: 'gitarre', satz: 'zwei' }, { teile: 'A', fuehrt: 'gitarre | vibraphon', satz: 'zwei rollen' }, { teile: 'B', fuehrt: 'klavier | vibraphon', satz: 'zwei zupf' }, { teile: 'A', fuehrt: 'gitarre', satz: 'zwei rollen schimmer' }],
  },
  /** Leichter Dreiertakt wie eine Spieldose */
  karussell: {
    lagen: ['aufbau'], tempo: 124, schlaege: 3, swing: 0.5, laut: 0.87,
    teile: {
      A: teil('F6 | F6 | Gm7 | Gm7 | C7 | C7 | F6 | F6 | F7 | F7 | Bb6 | Bdim7 | F6 | C7 | F6 | F6',
        'F5:2 C5:1 | A4:1 C5:2 | D5:2 Bb4:1 | G4:1 Bb4:2 | C5:2 E5:1 | G5:1 E5:2 | D5:2 C5:1 | A4:3 | C5:2 Eb5:1 | G5:1 F5:2 | D5:2 F5:1 | Ab5:1 F5:2 | C5:1 F5:1 A5:1 | G5:2 E5:1 | F5:3 | r:3'),
      B: teil('Dm7 | Dm7 | Am7 | Am7 | Bbmaj7 | G7 | C7 | C7',
        'F5:1 E5:1 D5:1 | A4:3 | E5:1 D5:1 C5:1 | G4:3 | D5:1 E5:1 F5:1 | G5:3 | E5:1 D5:1 Bb4:1 | C5:3'),
    },
    runden: [{ teile: 'A', fuehrt: 'vibraphon', satz: 'zwei | zwei zupf' }, { teile: 'B', fuehrt: 'klavier', satz: 'zwei schrumm' }, { teile: 'A', fuehrt: 'klarinette | klavier', satz: 'zwei schrumm' }, { teile: 'B', fuehrt: 'geigen | klarinette', satz: 'zwei zupf' }, { teile: 'A', fuehrt: 'vibraphon', satz: 'zwei schrumm' }],
  },

  /* ---------- Nacht ---------- */

  /** Klavier über leisen Streichern */
  laterne: {
    lagen: ['nacht'], tempo: 54, schlaege: 4, swing: 0.5, laut: 1.42,
    teile: {
      A: teil('Dbmaj7 | Gbmaj7 | Dbmaj7 | Ab7 | Bbm7 | Gbmaj7 | Ebm7 Ab7 | Db6',
        'F5:3 Ab4:1 | Bb4:2 Db5:2 | C5:3 Ab4:1 | Gb4:1 Bb4:1 Eb5:2 | Db5:3 F5:1 | Bb4:1 Db5:1 Gb5:2 | F5:1 Eb5:1 C5:1 Gb4:1 | F4:3 r:1'),
      B: teil('Gbmaj7 | B7 | Dbmaj7 | Bb7b9 | Ebm7 | Gbm6 | Ab7 | Ab7',
        'Bb4:1 Db5:1 F5:2 | A4:1 B4:1 D#5:2 | F5:2 Ab5:2 | Ab5:2 F5:1 D5:1 | Db5:1 Bb4:1 Gb4:2 | A4:1 Db5:1 Eb5:2 | C5:2 Eb5:1 Gb5:1 | F5:3 r:1'),
    },
    runden: [{ teile: 'A', fuehrt: 'klavier', satz: 'brechung' }, { teile: 'B', fuehrt: 'klavier', satz: 'rollen flaeche' }, { teile: 'A', fuehrt: 'klavier | cello', satz: 'brechung flaeche' }],
  },
  /** Cello und gezupfte Gitarre im langsamen Dreier */
  kahnfahrt: {
    lagen: ['nacht'], tempo: 66, schlaege: 3, swing: 0.5, laut: 1.12,
    teile: {
      A: KAHN,
      E: endet(KAHN, 'Am7 | D7 | Cmaj7 | Cm6 | G6 | G6', 'C5:1 E5:2 | D5:2 A4:1 | E5:1 G5:2 | Eb5:2 C5:1 | B4:1 D5:2 | G4:3'),
      B: teil('Cmaj7 | Bm7 | Am7 | G6 | Cmaj7 | Bm7 | Am7 | D7',
        'E5:1 G5:2 | D5:1 F#5:2 | C5:1 E5:2 | B4:3 | E5:1 C5:1 G4:1 | F#4:1 B4:1 D5:1 | C5:1 A4:1 E4:1 | A4:3'),
    },
    runden: [{ teile: 'A', fuehrt: 'cello', satz: 'zupf' }, { teile: 'E', fuehrt: 'cello', satz: 'zupf tief' }, { teile: 'B', fuehrt: 'klarinette | geigen', satz: 'zupf tief' }, { teile: 'E', fuehrt: 'cello | klarinette', satz: 'zupf flaeche' }],
  },
  /** Nach der letzten Vorstellung: Vibraphon, Bass, ein Besen */
  spaetvorstellung: {
    lagen: ['nacht'], tempo: 56, schlaege: 4, swing: 0.62, laut: 1.18,
    teile: {
      A: teil('Emaj7 | Am6 | Emaj7 | Am6 | C#m7 | F#7 | Am6 | E6',
        'G#4:2 B4:1 D#5:1 | C5:3 B4:1 | G#4:1 B4:3 | r:1 E5:1 F#5:1 E5:1 | G#5:2.5 E5:.5 C#5:1 | A#4:2 C#5:2 | C5:2 A4:1 F#4:1 | G#4:3 r:1'),
      B: teil('Amaj7 | G#m7 | F#m7 | Emaj7 | Amaj7 | G#m7 | F#7 | B7',
        'C#5:1.5 E5:.5 C#5:2 | B4:1.5 D#5:.5 B4:2 | A4:1.5 C#5:.5 A4:2 | G#4:4 | E5:1.5 G#5:.5 E5:2 | D#5:1.5 F#5:.5 D#5:2 | C#5:1 A#4:1 C#5:1 E5:1 | D#5:3 r:1'),
    },
    runden: [{ teile: 'A', fuehrt: 'vibraphon', satz: 'lang kreisen' }, { teile: 'B', fuehrt: 'gitarre | klavier', satz: 'lang kreisen schimmer' }, { teile: 'A', fuehrt: 'vibraphon | fluegelhorn', satz: 'lang kreisen rollen' }],
  },

  /* ---------- Sorge ---------- */

  /** Zwielichtiger Swing in Moll */
  zwielicht: {
    lagen: ['sorge'], tempo: 72, schlaege: 4, swing: 0.6, laut: 1.04,
    teile: {
      A: teil('Dm6 | Bb7 | Em7b5 | A7b9 | Dm6 | Gm7 | Em7b5 A7b9 | Dm6',
        'r:1 D5:1 F5:1 E5:1 | D5:3 r:1 | r:1 G4:1 Bb4:1 A4:1 | C#5:3 r:1 | r:1 D5:1 F5:1 A5:1 | G5:2 F5:1 D5:1 | E5:1.5 D5:.5 C#5:1 E5:1 | D5:3 r:1'),
      B: teil('Gm6 | Gm6 | Dm6 | Dm6 | Bb7 | Bb7 | Em7b5 | A7b9',
        'D5:1.5 Bb4:.5 G4:2 | r:1 Bb4:1 D5:1 E5:1 | F5:1.5 D5:.5 A4:2 | r:1 A4:1 D5:1 F5:1 | Ab5:1.5 F5:.5 D5:2 | F5:2 D5:1 Bb4:1 | G5:1 E5:1 D5:1 Bb4:1 | C#5:3 r:1'),
    },
    runden: [{ teile: 'A', fuehrt: 'klarinette', satz: 'zwei kreisen' }, { teile: 'B', fuehrt: 'fluegelhorn | vibraphon', satz: 'zwei griffe kreisen' }, { teile: 'A', fuehrt: 'vibraphon | klavier', solo: true, satz: 'zwei feger' }, { teile: 'A', fuehrt: 'klarinette', satz: 'zwei griffe kreisen gegen' }],
  },
  /** Gezupft und nüchtern, wie spät am Schreibtisch */
  aktenberg: {
    lagen: ['sorge'], tempo: 76, schlaege: 4, swing: 0.5, laut: 1.2,
    teile: {
      A: AKTENBERG,
      E: endet(AKTENBERG, 'Cm6 | D7b9 | Gm | Gm', 'Eb5:1.5 D5:.5 C5:2 | A4:1 C5:1 F#4:2 | G4:4 | r:4'),
      B: teil('Ebmaj7 | F7 | Dm7 | Gm7 | Cm7 | Am7b5 | D7b9 | D7b9',
        'G4:2 Bb4:1 D5:1 | C5:2 A4:2 | F5:2 D5:1 A4:1 | Bb4:4 | Eb5:2 G5:2 | Eb5:1.5 C5:.5 A4:2 | F#4:1 A4:1 C5:1 Eb5:1 | D5:3 r:1'),
    },
    runden: [{ teile: 'A', fuehrt: 'klavier', satz: 'lang' }, { teile: 'E', fuehrt: 'cello | klavier', satz: 'lang zupf' }, { teile: 'B', fuehrt: 'geigen | klarinette', satz: 'tief zupf' }, { teile: 'E', fuehrt: 'cello', satz: 'lang zupf gegen' }],
  },
  /** Müder Walzer in Moll */
  wartesaal: {
    lagen: ['sorge'], tempo: 78, schlaege: 3, swing: 0.5, laut: 1.05,
    teile: {
      A: teil('Bm | Em6 | Bm | F#7b9 | Gmaj7 | Em6 | F#7b9 | Bm',
        'F#4:2 B4:1 | C#5:2 G4:1 | B4:2 D5:1 | C#5:3 | D5:2 B4:1 | G4:1 B4:1 E5:1 | D5:1 C#5:1 A#4:1 | B4:3'),
      B: teil('Gmaj7 | A7 | Dmaj7 | Gmaj7 | Em7 | C#m7b5 | F#7b9 | F#7b9',
        'D5:1 B4:1 G4:1 | A4:1 C#5:1 E5:1 | F#5:3 | D5:2 B4:1 | G5:2 E5:1 | C#5:2 E5:1 | D5:1 C#5:1 B4:1 | A#4:3'),
    },
    runden: [{ teile: 'A', fuehrt: 'klarinette | cello', satz: 'zwei schrumm' }, { teile: 'A', fuehrt: 'klarinette | cello', satz: 'zwei schrumm gegen' }, { teile: 'B', fuehrt: 'geigen | klavier', satz: 'zwei flaeche' }, { teile: 'A', fuehrt: 'klavier | klarinette', satz: 'zwei schrumm' }, { teile: 'BA', fuehrt: 'cello', satz: 'zwei zupf' }],
  },

  /* ---------- Krise ---------- */

  /** Schwer und langsam, tiefe Streicher und eine ferne Pauke */
  schwere: {
    lagen: ['krise'], tempo: 54, schlaege: 4, swing: 0.5, laut: 1.25,
    teile: {
      A: SCHWERE,
      E: endet(SCHWERE, 'G7b9 | Cm', 'F4:2 D4:1 B3:1 | C4:4'),
      B: teil('Ab | Ab | Bb7 | Bb7 | Cm | Cm | G7b9 | G7b9',
        'Eb4:3 Ab4:1 | G4:2 Eb4:2 | F4:3 Bb4:1 | Ab4:2 F4:2 | G4:3 C5:1 | Bb4:2 G4:2 | Ab4:2 F4:2 | G4:4'),
    },
    runden: [{ teile: 'A', fuehrt: 'cello | posaune', satz: 'flaeche lang grollen' }, { teile: 'B', fuehrt: 'klarinette | geigen', satz: 'flaeche tief' }, { teile: 'E', fuehrt: 'cello', satz: 'flaeche lang grollen' }],
  },
  /** Cello allein über einer Fläche */
  winterstrasse: {
    lagen: ['krise'], tempo: 50, schlaege: 4, swing: 0.5, laut: 1.3,
    teile: {
      A: teil('Fm | Db | Bbm | C7b9 | Fm | Db | Gm7b5 C7b9 | Fm',
        'C5:3 Db5:1 | F5:2 Ab4:2 | Db5:3 Bb4:1 | G4:2 E5:2 | F5:3 Eb5:1 | Db5:2 Ab4:2 | Bb4:1 Db5:1 C5:1 E4:1 | F4:3 r:1'),
      B: teil('Bbm | Eb7 | Abmaj7 | Dbmaj7 | Gm7b5 | Gm7b5 | C7b9 | C7b9',
        'F5:3 Eb5:1 | G5:3 Eb5:1 | C5:4 | F4:2 Ab4:2 | Bb4:2 G4:2 | Db5:2 F5:2 | E5:3 G4:1 | C5:3 r:1'),
    },
    runden: [{ teile: 'A', fuehrt: 'cello', satz: 'tief | flaeche' }, { teile: 'B', fuehrt: 'geigen | klarinette', satz: 'flaeche tief' }, { teile: 'A', fuehrt: 'cello', satz: 'flaeche | tief rollen' }],
  },
  /** Ein Klavier, das kaum noch spielt. Passt auch, wenn es erst noch schlimm wird. */
  stillstand: {
    lagen: ['krise', 'sorge'], tempo: 50, schlaege: 4, swing: 0.5, laut: 1.7,
    teile: {
      A: teil('Am | Am | F | F | Dm6 | Dm6 | E7b9 | Am',
        'E5:4 | r:2 C5:2 | A4:4 | r:2 C5:1 B4:1 | D5:4 | r:2 F5:1 D5:1 | G#4:2 B4:2 | A4:4'),
      B: teil('Fmaj7 | G | Em7 | Am | Dm7 | Bm7b5 | E7b9 | E7b9',
        'C5:3 A4:1 | B4:3 D5:1 | G4:4 | C5:2 E5:2 | F5:3 D5:1 | B4:2 D5:2 | F5:2 E5:1 D5:1 | G#4:3 r:1'),
    },
    runden: [{ teile: 'A', fuehrt: 'klavier', satz: 'rollen' }, { teile: 'B', fuehrt: 'klavier', satz: 'rollen tief | brechung' }, { teile: 'A', fuehrt: 'klavier', satz: 'rollen | rollen flaeche' }],
  },

  /* ---------- Gefecht: angespannt und treibend, nie ein Marsch ---------- */

  /** Streicher treiben in Dreier- und Zweiergruppen, darüber lange Töne */
  deckung: {
    lagen: ['gefecht'], tempo: 108, schlaege: 4, swing: 0.5, laut: 1.6,
    teile: {
      A: teil('Dm | Dm | Bb | Bb | Gm | Gm | A7b9 | A7b9',
        'r:2 A4:2 | D5:3 E5:1 | F5:4 | r:2 D5:2 | G5:3 F5:1 | D5:4 | E5:2 C#5:2 | A4:3 r:1'),
      B: teil('Eb | Eb | Dm | Dm | Eb | Gm6 | A7b9 | A7b9',
        'G4:4 | Bb4:3 G4:1 | A4:4 | r:4 | Bb4:4 | D5:3 E5:1 | C#5:4 | r:2 Bb4:1 A4:1'),
    },
    runden: [{ teile: 'A', satz: 'puls' }, { teile: 'A', fuehrt: 'cello | klarinette', satz: 'puls tief' }, { teile: 'B', fuehrt: 'posaune | cello', satz: 'puls flaeche herz' }, { teile: 'A', satz: 'flaeche herz' }, { teile: 'A', fuehrt: 'geigen | klarinette', satz: 'puls tief herz' }, { teile: 'BA', fuehrt: 'posaune | cello', satz: 'puls flaeche herz' }, { teile: 'B', satz: 'puls herz' }],
  },
  /** Ein rollender Dreier im Klavier, der keine Ruhe gibt */
  hinterhof: {
    lagen: ['gefecht'], tempo: 142, schlaege: 3, swing: 0.5, laut: 1.4,
    teile: {
      A: teil('Em | Em | C | C | Am6 | Am6 | B7b9 | B7b9 | Em | Em | F#m7b5 | F#m7b5 | B7b9 | B7b9 | Em | Em',
        'B4:3 | E5:2 F#5:1 | G5:3 | r:1 E5:1 C5:1 | F#5:3 | E5:2 C5:1 | D#5:3 | r:3 | B4:3 | G5:2 E5:1 | E5:3 | C5:2 A4:1 | B4:1 D#5:1 F#5:1 | F#5:2 D#5:1 | E5:3 | r:3'),
      B: teil('C | C | D | D | Em | Em | C | C | Am | Am | F | F | B7b9 | B7b9 | B7b9 | B7b9',
        'G4:3 | C5:2 B4:1 | A4:3 | D5:2 C5:1 | B4:3 | E5:3 | r:1 G4:1 C5:1 | E5:3 | C5:3 | A4:2 E5:1 | C5:3 | A4:2 F4:1 | F#4:3 | B4:3 | D#5:3 | r:3'),
    },
    runden: [{ teile: 'A', satz: 'wogen' }, { teile: 'A', fuehrt: 'cello', satz: 'wogen tief' }, { teile: 'B', fuehrt: 'klarinette | geigen', satz: 'wogen tief herz' }, { teile: 'B', satz: 'flaeche herz' }, { teile: 'A', fuehrt: 'geigen | klarinette', satz: 'wogen flaeche herz' }, { teile: 'BA', fuehrt: 'cello | posaune', satz: 'wogen flaeche' }],
  },
  /** Danach: ein Cello, ein Klavier, viel Luft */
  danach: {
    lagen: ['nachdemgefecht'], tempo: 46, schlaege: 4, swing: 0.5, laut: 1.25,
    teile: {
      A: teil('F#m | D | A | E | Bm7 | F#m | G#m7b5 C#7b9 | F#m',
        'C#5:3 B4:1 | A4:4 | E5:3 C#5:1 | B4:4 | D5:2 F#5:2 | C#5:3 A4:1 | B4:2 G#4:2 | F#4:4'),
      B: teil('Dmaj7 | E | C#m7 | F#m | Dmaj7 | A | E | E',
        'F#5:3 E5:1 | G#4:2 B4:2 | C#5:2 E5:2 | C#5:3 A4:1 | D5:3 C#5:1 | E5:4 | B4:3 G#4:1 | B4:3 r:1'),
    },
    runden: [{ teile: 'A', fuehrt: 'cello', satz: 'rollen' }, { teile: 'B', fuehrt: 'klavier | klarinette', satz: 'tief' }, { teile: 'A', fuehrt: 'cello', satz: 'flaeche | rollen tief' }],
  },
} as const satisfies Record<string, Stueck>;

export type Stueckname = keyof typeof STUECKE;
export const NAMEN = Object.keys(STUECKE) as Stueckname[];
export const stueck = (name: Stueckname): Stueck => STUECKE[name];
