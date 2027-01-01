import type { Stadtplan } from './schlacht';

/*
 * Städte für Gefechte, als reine Daten. Eine andere Stadt ist ein zweiter Eintrag in dieser Form, die Regeln ändern sich nicht.
 * Zeichen: `.` Straße, `:` Hof, Park oder Wiese, `+` Gleise, `~` Wasser, `=` Brücke, `h` und `a` Mietshaus, `b` Bahnhof, `f` Fabrik und Speicher,
 * `k` Dom, Kirche oder Palast, `t` Funkturm, `r` Riesenrad. Norden ist oben, ein Feld ist rund 15 Meter breit.
 */
export const WIEN: Stadtplan = {
  name: 'Wien',
  zeilen: [
    '::::::::::..................................................',
    '::::::::::..hhhhhh....hhhhhh..hhhhhh..hhhhhh...hhhhh..hhhhh.',
    '::::::::::..h::::h....h::::h..h::::h..h::::h...h:::h..h:::h.',
    '::rrrr::::..h::::h....h::::h..h::::h..h::::h...h:::h..h:::h.',
    '::rrrr::::..hh.hhh....hhhhhh..hhhhhh..hh.hhh...hhhhh..hhhhh.',
    '::rrrr::::..................................................',
    '::::::::::..................................................',
    '::::::::::..hhhhhh....hhh.hh..hhhhhh..hhhhhh...hh.hh..hhhhh.',
    '::::::::::..h::::h....h::::h..h::::h..h::::h...h:::h..h:::h.',
    '::::::::::..h::::h....h::::h..h::::h..h::::h...h:::h..h:::h.',
    '::::::::::..hhhhhh....hhhhhh..hh.hhh..hhhhhh...hhhhh..hhhhh.',
    '............................................................',
    '............................................................',
    '......................................~~~~~~~..ffff...ffff..',
    '~~~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~~~~~~~~..ffff...ffff..',
    '~~~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~~~~~~~~..ffff...ffff..',
    '~~~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~~~~~~~~.........ffff..',
    '~~~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~~~~~~~~...............',
    '......................................~~~~~~~...............',
    '.aaaa.aaaaa.aaaaaa....aaaa.aaa.aaa............ffffff........',
    '.aaaa.aa:aa.aa::aa....aaaa.aaa.aaa.....fffff..f..fff..fffff.',
    '.aaaa.aaaaa.aaaaaa....aaaa.aaa.aaa.....fffff..ffffff..fffff.',
    '.......................................fffff..ffffff..f:::f.',
    '.aaaa.aaaaa..kkkk.....aaaa.....aaa.....fffff..........fffff.',
    '.aaaa.aaaaa..kkkk.....aaaa..t..aaa....................fffff.',
    '.aaaa.aaaaa..kkkk.....aaaa.....aaa...........ffffff.........',
    '.......................................ffff..ffffff.........',
    '.akkkkkkkka.aaaaaa....aaaa.aaa.aaa.....ffff..ffffff..fffff..',
    '.akk::::kka.aa::aa....:::a.aaa.aaa.....ffff..ffffff..fffff..',
    '.akk::::kka.aa::aa....:::a.aaa.aaa.....ffff..ffffff..fffff..',
    '.akkkkkkkka.aaaaaa....aaaa.aaa.aaa.....ffff..........fffff..',
    '.....................................................fffff..',
    '............................................................',
    '............................................................',
    '.hhhhhh................................ffffff...........hhh.',
    '.h::::h..hhh..bbbbbbbbbbbbbb..hhhhhh...ffffff...hhhhhh..hhh.',
    '.h::::h..hhh..bbbbbbbbbbbbbb..h::::h...ffffff...h::::h..hhh.',
    '.hhhhhh..hhh..bbbbbbbbbbbbbb..h::::h............h::::h..hhh.',
    '..............................hhhhhh............hhhhhh..hhh.',
    '......++++++++++++++++++++++++++++++++++++++++..............',
    '................................................::::::::::::',
    '++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++',
    '............................................................',
    ':::::::::::::...............................................',
  ],
  viertel: [
    { id: 'vorstadt', name: 'Vorstadt', wert: 1.1, offen: true, dichte: 1, flaechen: [[0, 0, 59, 13]] },
    { id: 'industrie', name: 'Industrie', wert: 1.4, dichte: 0.4, flaechen: [[36, 18, 59, 33], [44, 13, 59, 18]] },
    { id: 'altstadt', name: 'Altstadt', wert: 1.5, dichte: 1.4, flaechen: [[0, 18, 35, 32]] },
    { id: 'bahnhof', name: 'Bahnhof', wert: 1.2, dichte: 0.8, flaechen: [[0, 33, 46, 43], [47, 34, 59, 43]] },
  ],
  orte: {
    nordufer: [19, 12], brueckenkopf: [19, 20], dom: [19, 25], domost: [24, 24], burg: [9, 26], tor: [32, 24], suedtor: [19, 31],
    hafen: [52, 15], werk: [45, 24], suedwerk: [51, 31], halle: [21, 35], gueterhof: [41, 38], ring: [35, 31], funk: [28, 25],
    prater: [10, 11], anger: [36, 11], kai: [28, 12], osttor: [52, 6],
  },
  wohin: {
    nordufer: ['ans Ufer vor der Brücke', 'das Ufer'], brueckenkopf: ['über die Brücke', 'den Brückenkopf', 'zum Brückenkopf'], dom: ['zum Dom', 'den Dom'],
    hafen: ['zum Hafen', 'den Hafen'], werk: ['zum Werk', 'das Werk'], halle: ['zum Bahnhof', 'den Bahnhof'],
  },
  stellen: [
    { name: 'Brückenkopf', felder: [[19, 18], [20, 18]] },
    { name: 'Werkstraße', felder: [[44, 21], [45, 21]] },
    { name: 'Hafengasse', felder: [[52, 21], [53, 21]] },
    { name: 'Rosengasse', felder: [[33, 22]] },
    { name: 'Fleischgasse', felder: [[33, 26]] },
    { name: 'Südtor', felder: [[18, 30], [19, 30], [20, 30], [21, 30]] },
    { name: 'Kaistraße', felder: [[33, 18]] },
  ],
  ziel: 'altstadt', kern: 'dom', amKern: 'am Dom', funkturm: 'altstadt', bruecke: { ufer: 'nordufer', kopf: 'brueckenkopf' }, gleis: { viertel: 'bahnhof', ort: 'halle', truppe: 'Esche' },
  seiten: [
    { zone: ['vorstadt'], haelt: ['vorstadt'], rand: 'nord', nachschub: 'vorstadt', barrikaden: 0, geschuetz: ['anger', 'kai', 'nordufer', 'hafen'], truppen: [
      { art: 'infanterie', name: 'Lerche', x: 20, y: 9 }, { art: 'infanterie', name: 'Dachs', x: 17, y: 8 }, { art: 'infanterie', name: 'Hecht', x: 36, y: 9 }, { art: 'infanterie', name: 'Specht', x: 45, y: 9 },
      { art: 'panzer', name: 'Wisent', x: 28, y: 11 }, { art: 'artillerie', name: 'Uhu', x: 28, y: 6 }] },
    { zone: ['altstadt', 'industrie', 'bahnhof'], haelt: ['altstadt', 'industrie', 'bahnhof'], rand: 'sued', nachschub: 'bahnhof', barrikaden: 3, truppen: [
      { art: 'infanterie', name: 'Birke', x: 19, y: 20 }, { art: 'infanterie', name: 'Eiche', x: 45, y: 22 }, { art: 'infanterie', name: 'Tanne', x: 19, y: 27 }, { art: 'infanterie', name: 'Linde', x: 21, y: 35 }] },
  ],
  /** {eigene}, {gegner}, {barrikaden} und {minuten} kommen als Zahlwort. */
  besprechung: [
    { titel: 'Nimm die Altstadt', text: 'Du hast {eigene} Verbände und {minuten} Minuten. Der Gegner hält das andere Ufer mit {gegner} Verbänden und {barrikaden} Barrikaden.', merke: 'Wer allein über die Brücke stürmt, kommt selten an.', kurz: 'Ein Fluss, eine Brücke, {eigene} Verbände. Nimm die Altstadt.' },
    { titel: 'Halte die Altstadt', text: 'Du hast {eigene} Verbände, {barrikaden} Barrikaden und {minuten} Minuten. Der Gegner kommt mit {gegner} Verbänden, Panzern und Artillerie.', merke: 'Im Haus trifft es deine Leute seltener als auf der Straße.', kurz: '{eigene} Verbände, {barrikaden} Barrikaden. Halte die Altstadt {minuten} Minuten.' },
  ],
  plaene: {
    bruecke: { seite: 0, name: 'Über die Brücke', schritte: [
      ['{uhu} nimmt den Brückenkopf unter Feuer.', 'So lange, bis drüben keiner mehr den Kopf hebt.'],
      ['Dann alle hinüber, schnell.', 'Auf der Brücke gibt es keine Deckung.'],
      ['Von dort zum Dom.', 'Der Weg ist kurz. Wer {uhu} nicht lange genug schießen lässt, zahlt teuer.']],
    trupps: [{ etappen: ['nordufer', 'brueckenkopf', 'dom'], infanterie: 4, panzer: 1, bruecke: true }] },
    aussen: { seite: 0, name: 'Außen herum', vorschlag: true, schritte: [
      ['Alle über den Hafen.', 'Der lange Weg ist der sichere.'],
      ['{uhu} räumt vor.', 'Erst das Werk, dann den Bahnhof. Fällt der, kommt kein Zug mehr.'],
      ['Von hinten in die Altstadt.', 'Dort rechnet er nicht mit uns. Die Brücke lassen wir links liegen.']],
    trupps: [{ etappen: ['hafen', 'werk', 'halle', 'dom'], infanterie: 4, panzer: 1 }] },
    zange: { seite: 0, name: 'In die Zange', schritte: [
      ['Einer geht außen herum.', 'Über Hafen, Werk und Bahnhof. Er muss dort nicht siegen, er muss den Gegner teilen.'],
      ['{uhu} nimmt den Brückenkopf unter Feuer.', 'Vorher geht keiner auf die Brücke.'],
      ['Dann drei Verbände und {panzer} hinüber.', 'Weiter zum Dom. Bleibt der Gegner in der Altstadt sitzen, wird es schwer.']],
    trupps: [{ etappen: ['nordufer', 'brueckenkopf', 'dom'], infanterie: 3, panzer: 1, bruecke: true }, { etappen: ['hafen', 'werk', 'halle', 'dom'], infanterie: 1 }] },
    riegel: { seite: 1, name: 'Riegel mit Reserve', schritte: [
      ['Einer an der Brücke, einer in der Industrie.', 'Das sind die zwei Wege, die er hat.'],
      ['Einer am Bahnhof.', 'Hältst du ihn, kommt ein Zug mit Verstärkung.'],
      ['Einer wartet am Tor zur Altstadt.', 'Er geht dorthin, wo es brennt.']],
    trupps: [
      { etappen: ['brueckenkopf', 'dom'], infanterie: 1, halten: true }, { etappen: ['werk', 'suedtor', 'domost'], infanterie: 1, halten: true },
      { etappen: ['tor'], infanterie: 1, reserve: true, halten: true }, { etappen: ['halle', 'suedtor'], infanterie: 1, halten: true, wache: true }], barrikaden: [0, 1, 5] },
    kern: { seite: 1, name: 'Altstadt halten', schritte: [
      ['Drei in die Altstadt.', 'Einer an der Brücke, einer am Tor, einer am Dom. Dicke Mauern, enge Straßen.'],
      ['Einer am Bahnhof.', 'Dort kommt die Verstärkung an.'],
      ['Die Industrie geben wir auf.', 'Zwei Barrikaden kosten ihn dort Zeit, nicht uns Leute. Die dritte sperrt das Südtor.']],
    trupps: [
      { etappen: ['brueckenkopf', 'dom'], infanterie: 1, halten: true }, { etappen: ['tor', 'domost', 'dom'], infanterie: 1, halten: true },
      { etappen: ['dom'], infanterie: 1, reserve: true, halten: true }, { etappen: ['halle', 'suedtor'], infanterie: 1, halten: true }], barrikaden: [1, 2, 5] },
    vorn: { seite: 1, name: 'Vorn abfangen', schritte: [
      ['Zwei in die Industrie.', 'Wer außen herum will, läuft in sie hinein.'],
      ['Nur einer an der Brücke.', 'Ohne Barrikade. Das ist das Wagnis dabei.'],
      ['Einer wartet am Tor zur Altstadt.', 'Er geht dorthin, wo es brennt.']],
    trupps: [
      { etappen: ['werk', 'tor', 'domost'], infanterie: 2, halten: true }, { etappen: ['brueckenkopf', 'dom'], infanterie: 1, halten: true },
      { etappen: ['tor'], infanterie: 1, reserve: true, halten: true }], barrikaden: [1, 2, 3] },
  },
};
export const STAEDTE: Record<string, Stadtplan> = { wien: WIEN };
