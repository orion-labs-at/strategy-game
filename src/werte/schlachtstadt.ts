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
  ziel: 'altstadt', kern: 'dom', amKern: 'am Dom', funkturm: 'altstadt', bruecke: { ufer: 'nordufer', kopf: 'brueckenkopf', sonst: 'außen herum' }, gleis: { viertel: 'bahnhof', ort: 'halle', truppe: 'Esche' },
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
/**
 * Dreiwasser, erfunden: eine Kleinstadt, in der ein Bach aus dem Weiher in den Fluss läuft. In der Spitze dazwischen liegt das Ziel.
 * Anders als in Wien steht kein Wasser im Weg. Der kurze Weg führt durch enge Gassen, der lange über den Bahnhof und dann von der Seite über die Brücke.
 * Über dieselbe Brücke hängt der Verteidiger an seinem Bahnhof. Sprengt er sie, schneidet er sich selbst ab.
 */
export const DREIWASSER: Stadtplan = {
  name: 'Dreiwasser',
  zeilen: [
    '::::::..:::::::::::..:::::::::::::::::..::::::::::..::::::::',
    ':hhhh:..:hhhhh:hhh:..:hhhhh:::hhhhhh::..:hhhhhh:::..:hhhhh::',
    ':h::h:..:h:::h:hhh:..:h:::h:::h::::h::..:h::::h:::..:h:::h::',
    ':hhhh:..:hh.hh:hhh:..:hh.hh:::hhh.hh::..:hhh.hh:::..:hhhhh::',
    '............................................................',
    '::::::..:::::::::::..:::::::::::::::::..::::::::::..::::::::',
    '::::::..:hh.hh:hhh:..:hhhh::::::::hhh:..:hh.hhh:::..:hh.hh::',
    '::::::..:h:::h:hhh:..:h::h::::::::hhh:..:h::::h:::..:h:::h::',
    '::::::..:hhhhh:hhh:..:hhhh::::::::hhh:..:hhhhhh:::..:hhhhh::',
    '::::::..:::::::::::..:::::::~~~~~:::::..::::::::::..::::::::',
    '...........................~~~~~~...........................',
    '...........................~~~~~~...........................',
    '.hhhh....hhhhh.hhh....hhhh..~~~~~.fff....fff.fff.....fff.ff.',
    '.h::h....h:::h.hhh....h::h..~~~~..fff....fff.fff.....fff.ff.',
    '.h::h....h:::h.hhh.....::h..~~~~..fff....fff.fff.....fff.ff.',
    '.hhhh....hh.hh.hhh....hhhh..~~~~............................',
    '............................~~~~..fff....fff.ffff....fff.ff.',
    '.hhhh....hhhhh.hhh....hh.h..~~~~..fff....fff.ffff....fff.ff.',
    '.h::h....h:::..hhh....h::h..~~~~..fff....fff.ffff....fff.ff.',
    '.h::h....h:::h.hhh....h::h..~~~~..fff........ffff....fff....',
    '.hhhh....hhhhh.hhh....hhhh..~~~~............................',
    '............................~~~~............................',
    '.hhhh....hhhh..hhh....hhhh..~~~~..aaaa...aaaaaaaa...aaaaaaa.',
    '.hhhh....hhhh..hhh....hhhh..~~~~..a:aa...a:aaaaaa...aaaaaaa.',
    '............................~~~~..aaaa...aaaaaaaa...aaaaaaa.',
    '............................====............................',
    '............................====............................',
    '.hhhh.......................~~~~..aaaa...........aaa..aaaaa.',
    '.hhhh.................fff...~~~~..a:aa...kkkkkk..aaa..aaaaa.',
    '.hhhh...bbbbbbbbbbbb..fff...~~~~..aaaa...kkkkkk..aaa........',
    '........bbbbbbbbbbbb..fff...~~~~.........kkkkkk.............',
    '........bbbbbbbbbbbb........~~~~..aaa...............aaa...~~',
    '......................fff...~~~~..aaa.aaa......aaa.....~~~~~',
    '......................fff...~~~~..aaa.aaa.aaa..aaa..~~~~~~~~',
    '+++++++++++++++++++++++++++.~~~~......aaa.aaa....~~~~~~~~~~~',
    '............................~~~~..aa.........~~~~~~~~~~~~~~~',
    '+++++++++++++++++++++++++++.~~~~..aa......~~~~~~~~~~~~~~~~::',
    '...........................~~~~~~......~~~~~~~~~~~~~~~~:::::',
    '.hhhhh...hhhhh...hhhhh.::::~~~~~~...~~~~~~~~~~~~~~~~::::::::',
    '.hhhhh...hh:hh...hh:hh.:::~~~~~~~~~~~~~~~~~~~~~~~:::::::::::',
    '.hhhhh...hhhhh...hhhhh.:::~~~~~~~~~~~~~~~~~~~:::::::::::::::',
    '.......................:::~~~~~~~~~~~~~~~~::::::::::::::::::',
    '::::::..::::::..::::::::::~~~~~~~~~~~~~:::::::::::::::::::::',
    '::::::..::::::..::::::::::~~~~~~~~~~::::::::::::::::::::::::',
  ],
  viertel: [
    { id: 'wiesengrund', name: 'Wiesengrund', wert: 1.1, offen: true, dichte: 0.6, flaechen: [[0, 0, 59, 11]] },
    { id: 'speicherviertel', name: 'Speicherviertel', wert: 1.35, dichte: 0.4, flaechen: [[32, 12, 59, 20]] },
    { id: 'unterstadt', name: 'Unterstadt', wert: 1.3, dichte: 1.2, flaechen: [[32, 21, 59, 40]] },
    { id: 'bahnviertel', name: 'Bahnviertel', wert: 1.4, dichte: 0.8, flaechen: [[0, 12, 27, 43]] },
  ],
  orte: {
    anger: [38, 11], speicher: [39, 16], nordtor: [39, 21], zollamt: [44, 26], markt: [39, 30], osttor: [50, 21],
    chaussee: [20, 11], gasthof: [20, 21], bahnhof: [15, 27], ufer: [26, 25], brueckenkopf: [33, 26], gueterhof: [20, 33],
    weiher: [25, 10], wiese: [30, 5], ostwiese: [50, 11],
  },
  wohin: {
    anger: ['an den Ortsrand', 'den Ortsrand'], chaussee: ['an den Ortsrand', 'den Ortsrand'], speicher: ['zu den Speichern', 'die Speicher'], nordtor: ['zum Nordtor', 'das Nordtor'], zollamt: ['zum Zollamt', 'das Zollamt'],
    gasthof: ['ins Bahnviertel', 'das Bahnviertel'], bahnhof: ['zum Bahnhof', 'den Bahnhof'], ufer: ['ans Ufer vor der Brücke', 'das Ufer'], brueckenkopf: ['über die Brücke', 'den Brückenkopf', 'zum Brückenkopf'],
  },
  stellen: [
    { name: 'Speichergasse', felder: [[37, 18], [38, 18], [39, 18], [40, 18]] },
    { name: 'Nordtor', felder: [[38, 23], [39, 23], [40, 23]] },
    { name: 'Ostgasse', felder: [[49, 23], [50, 23], [51, 23]] },
    { name: 'Brückenkopf', felder: [[32, 25], [32, 26]] },
    { name: 'Lagergasse', felder: [[44, 17]] },
    { name: 'Bahnstraße', felder: [[18, 19], [19, 19], [20, 19], [21, 19]] },
  ],
  ziel: 'unterstadt', kern: 'zollamt', amKern: 'am Zollamt', funkturm: 'unterstadt', bruecke: { ufer: 'ufer', kopf: 'brueckenkopf', sonst: 'durch die Speicher', jenseits: ['unterstadt'] }, gleis: { viertel: 'bahnviertel', ort: 'bahnhof', truppe: 'Forstwache' },
  seiten: [
    { zone: ['wiesengrund'], haelt: ['wiesengrund'], rand: 'nord', nachschub: 'wiesengrund', barrikaden: 0, geschuetz: ['wiese', 'anger', 'chaussee', 'weiher'], truppen: [
      { art: 'infanterie', name: 'Ahorn', x: 20, y: 9 }, { art: 'infanterie', name: 'Buche', x: 23, y: 10 }, { art: 'infanterie', name: 'Erle', x: 38, y: 9 }, { art: 'infanterie', name: 'Kiefer', x: 50, y: 9 },
      { art: 'panzer', name: 'Ulme', x: 35, y: 10 }, { art: 'artillerie', name: 'Weide', x: 30, y: 5 }] },
    { zone: ['unterstadt', 'speicherviertel', 'bahnviertel'], haelt: ['unterstadt', 'speicherviertel', 'bahnviertel'], rand: 'sued', nachschub: 'unterstadt', barrikaden: 2, geschuetz: ['markt', 'ufer'], truppen: [
      { art: 'infanterie', name: 'Granit', x: 39, y: 24 }, { art: 'infanterie', name: 'Basalt', x: 15, y: 27 }, { art: 'infanterie', name: 'Schiefer', x: 39, y: 16 }, { art: 'infanterie', name: 'Quarz', x: 44, y: 26 }] },
  ],
  /* Im Feldzug ist jede Seite anders besetzt. Deshalb nennen diese Texte keine Zahlen von Verbänden, außer den eigenen. */
  besprechung: [
    { titel: 'Nimm die Unterstadt', text: 'Du hast {eigene} Verbände und {minuten} Minuten. Der Gegner sitzt zwischen Bach und Fluss. Solange er den Bahnhof hat, kann ein Zug mit Verstärkung kommen.', ohneZug: 'Du hast {eigene} Verbände und {minuten} Minuten. Der Gegner sitzt zwischen Bach und Fluss. Die Stadt ist abgeschnitten, Verstärkung kommt keine mehr.', merke: 'Die Gassen sind eng. Wer ohne Feuerschutz hineinläuft, kommt selten weit.', kurz: 'Ein Bach, ein Fluss, enge Gassen. Nimm die Unterstadt.' },
    { titel: 'Halte die Unterstadt', text: 'Du hast {barrikaden} Barrikaden und {minuten} Minuten. Der Gegner kommt von Norden, durch die Speicher oder über den Bahnhof.', merke: 'Über die Brücke kommt deine Verstärkung. Wer sie sprengt, bleibt allein.', kurz: '{barrikaden} Barrikaden und eine Brücke im Rücken. Halte die Unterstadt {minuten} Minuten.' },
  ],
  plaene: {
    speicher: { seite: 0, name: 'Durch die Speicher', vorschlag: true, schritte: [
      ['{uhu} nimmt die Speicher unter Feuer.', 'So lange, bis sich dort keiner mehr rührt.'],
      ['Dann alle zusammen zum Nordtor.', 'Kein Wasser im Weg, aber enge Gassen und Barrikaden.'],
      ['Von dort zum Zollamt.', 'Der Weg ist kurz. Wer zu früh losläuft, zahlt teuer.']],
    ohneRohre: [
      ['Alle zusammen durch die Speicher.', 'Von Haus zu Haus. Ohne Artillerie kostet jede Gasse doppelt.'],
      ['Dann zum Nordtor.', 'Kein Wasser im Weg, aber Barrikaden.'],
      ['Von dort zum Zollamt.', 'Der Weg ist kurz. Wer sich verzettelt, zahlt teuer.']],
    trupps: [{ etappen: ['anger', 'speicher', 'nordtor', 'zollamt'], infanterie: 4, panzer: 1 }] },
    bahnhof: { seite: 0, name: 'Über den Bahnhof', schritte: [
      ['Alle am Bach entlang ins Bahnviertel.', 'Der längere Weg, und er kennt ihn auch.'],
      ['Dann über die Brücke, schnell.', 'Dort gibt es keine Deckung, und er kann sie sprengen.'],
      ['Von der Seite zum Zollamt.', 'An den Barrikaden im Norden sind wir dann vorbei.']],
    trupps: [{ etappen: ['chaussee', 'gasthof', 'ufer', 'brueckenkopf', 'zollamt'], infanterie: 4, panzer: 1, bruecke: true }] },
    zange: { seite: 0, name: 'Von zwei Seiten', schritte: [
      ['Einer geht über das Bahnviertel.', 'Er muss dort nicht siegen, er muss den Gegner teilen.'],
      ['{uhu} nimmt die Speicher unter Feuer.', 'Die anderen warten so lange.'],
      ['Dann durch die Speicher zum Zollamt.', 'Zieht er alle nach Norden, ist die Brücke frei.']],
    ohneRohre: [
      ['Einer geht über das Bahnviertel.', 'Er muss dort nicht siegen, er muss den Gegner teilen.'],
      ['Die anderen gehen durch die Speicher.', 'Von Haus zu Haus. Ohne Artillerie kostet jede Gasse doppelt.'],
      ['Am Zollamt treffen wir uns.', 'Wer zuerst dort ist, wartet nicht.']],
    trupps: [{ etappen: ['anger', 'speicher', 'nordtor', 'zollamt'], infanterie: 3, panzer: 1 }, { etappen: ['chaussee', 'gasthof', 'ufer', 'brueckenkopf', 'zollamt'], infanterie: 1, bruecke: true }] },
    /* Beim Verteidiger steht der wichtigste Posten zuerst. Wer nur einen Verband hat, hat nur den. */
    riegel: { seite: 1, name: 'Riegel mit Reserve', schritte: [
      ['Wir sperren Nordtor und Speicher.', 'Dort führt der kurze Weg hinein.'],
      ['Am Bahnhof steht eine Wache.', 'Hält sie, kommt Verstärkung.'],
      ['Der Rest wartet am Zollamt.', 'Er geht dorthin, wo es brennt.']],
    trupps: [
      { etappen: ['nordtor', 'zollamt'], infanterie: 1, halten: true }, { etappen: ['zollamt'], infanterie: 1, panzer: 1, reserve: true, halten: true },
      { etappen: ['speicher', 'nordtor', 'zollamt'], infanterie: 1, halten: true }, { etappen: ['bahnhof', 'brueckenkopf'], infanterie: 1, halten: true, wache: true }], barrikaden: [0, 1] },
    kern: { seite: 1, name: 'Unterstadt halten', schritte: [
      ['Die meisten ans Nordtor.', 'Dicke Mauern, enge Gassen. Die Speicher geben wir auf.'],
      ['Eine Wache an den Brückenkopf.', 'So kommt niemand von der Seite.'],
      ['Der Rest wartet am Zollamt.', 'Er geht dorthin, wo es brennt.']],
    trupps: [
      { etappen: ['nordtor', 'zollamt'], infanterie: 2, halten: true }, { etappen: ['brueckenkopf', 'zollamt'], infanterie: 1, halten: true }, { etappen: ['zollamt'], infanterie: 1, panzer: 1, reserve: true, halten: true }], barrikaden: [1, 2] },
    bahn: { seite: 1, name: 'Den Bahnhof sichern', schritte: [
      ['Die meisten ins Bahnviertel.', 'Solange der Bahnhof hält, kommt Verstärkung.'],
      ['Am Nordtor steht nur eine Wache.', 'Das ist das Wagnis dabei.'],
      ['Der Rest wartet am Brückenkopf.', 'Von dort ist es nach beiden Seiten gleich weit.']],
    trupps: [
      { etappen: ['nordtor', 'zollamt'], infanterie: 1, halten: true }, { etappen: ['brueckenkopf'], infanterie: 1, panzer: 1, reserve: true, halten: true }, { etappen: ['gasthof', 'bahnhof', 'brueckenkopf'], infanterie: 2, halten: true, wache: true }], barrikaden: [5, 1] },
  },
};
export const STAEDTE: Record<string, Stadtplan> = { wien: WIEN, dreiwasser: DREIWASSER };
