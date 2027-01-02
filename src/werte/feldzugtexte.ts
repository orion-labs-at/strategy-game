import type { Druckgrund, Richtlinie, Willegrund } from './feldzug';
import type { Generalsname, Waffe } from './feldzugkarte';

/*
 * Alles, was im Feldzug jemand sagt oder liest. {o} ist ein Ort, {v} ein Verband, {n} eine Zahl, {ziele} eine Liste. Gefüllt wird mit `fuelle` aus themen.ts.
 * Der Streit, das Zwischenland und alle Leute sind erfunden, kein Heer und kein Abzeichen ist echt. Alle duzen, nur Halmstätt siezt.
 */
export const VERBANDSNAMEN: readonly [readonly string[], readonly string[]] = [
  ['Ahorn', 'Birke', 'Buche', 'Eiche', 'Erle', 'Esche', 'Fichte', 'Kiefer', 'Linde', 'Pappel', 'Tanne', 'Ulme', 'Weide', 'Hasel', 'Holunder', 'Lärche', 'Wacholder', 'Eibe'],
  ['Granit', 'Basalt', 'Schiefer', 'Quarz', 'Marmor', 'Sandstein', 'Feldspat', 'Porphyr', 'Gneis', 'Kalk', 'Tuff', 'Kreide', 'Glimmer', 'Achat', 'Jaspis', 'Kiesel'],
];
export const GENERALSNAMEN: Readonly<Record<Generalsname, string>> = { rettensteiner: 'Aurel Rettensteiner', polterauer: 'Kasimir Polterauer', halmstaett: 'Severin Halmstätt' };
export const nachname = (id: Generalsname): string => GENERALSNAMEN[id].split(' ')[1];
/** Nur die eigenen Pläne haben einen Namen. Seine erfährt niemand. */
export const PLANTEXTE: Readonly<Record<string, { name: string; satz: string; folge: string }>> = {
  zange: { name: 'Die Zange', satz: 'Links über Waagehaus, rechts über Fuchsgrund. Dann sitzt Rauhenfels im Sack.', folge: 'Langsamer, gründlich, weniger Verluste.' },
  keil: { name: 'Der Keil', satz: 'Mit allem nach Dreiwasser. Dort liegt sein Lager, danach hat er nichts mehr.', folge: 'Schnell, teuer, hängt an der Straße.' },
};
export const ZIELNAMEN: Readonly<Record<string, string>> = {
  frei: 'Straßen, Schienen und Strom sind frei', dreiwasser: 'Dreiwasser kommt zurück', sperre: 'Die Talsperre kommt zurück', aufloesung: 'Das Zwischenland wird aufgelöst',
  zollrecht: 'Der Zoll bleibt', landau: 'Landau und das Isartal', straubing: 'Straubing mit der Donaubrücke', schwandorf: 'Schwandorf mit dem Bahnhof',
};
export const RICHTLINIENTEXTE: Readonly<Record<Richtlinie, string>> = { zivilisten: 'Zivilisten schonen', truppen: 'Truppen schonen', schnell: 'Schnell' };

/** Was der General gerade sagt */
export const LAGESAETZE = { haelt: 'Die Linie steht.', angriff: 'Wir gehen auf {o}.', kampf: 'In {o} wird gekämpft.', weicht: 'Wir müssen zurück.', kessel: 'Bei {o} kommt nichts mehr durch.', ruhig: 'Hier ist es ruhig.', schwach: 'Er ist stärker. Ich halte und warte auf eine Lücke.', matt: 'Deine Truppen greifen nicht mehr an. Sie wollen nach Hause.' };
export const AUFTRAGSAETZE: Readonly<Record<'rettensteiner' | 'polterauer', string>> = { rettensteiner: '{o}. Gut. Ich brauche etwa {n}.', polterauer: '{o}? Bin unterwegs.' };
/** Was er zu seinem Auftrag sagt: woran es noch liegt und wie lange */
export const AUFTRAG = { zuSchwach: 'Wenn du darauf bestehst. Ich warte, bis es reicht.', unterwegs: ['Ein Verband ist noch unterwegs. Etwa {n}.', '{a} Verbände sind noch unterwegs. Etwa {n}.'], muede: 'Die Leute müssen sich erst erholen.', mangel: 'Es fehlt noch Munition.', eng: 'Noch ist es mir zu knapp. Ich sammle.', fertig: '{o} ist unser. Wohin jetzt?', verbaut: 'An {o} komme ich gerade nicht heran.', halte: 'Ich halte {o}.', kommen: ['Ich halte {o}. Ein Verband kommt dazu.', 'Ich halte {o}. {a} Verbände kommen dazu.'], sicher: '{o} ist sicher. Wohin jetzt?' };

/** Wie ein Kampf steht: je Balken ein Satz */
export const KAMPFSAETZE = {
  wir: { voran: 'Wir kommen voran. Noch etwa {n}.', steht: 'Wir kommen nicht weiter.', kippt: 'Das kippt. Noch {n}, dann brechen wir ab.' },
  die: { voran: 'Er kommt voran. Noch etwa {n}.', steht: 'Er kommt nicht weiter.', kippt: 'Er kommt nicht durch und gibt bald auf.' },
} as const;
/** Woran ein Angriff gescheitert ist und was hilft */
export const SCHEITERT = {
  verstaerkung: 'Er hat Verstärkung bekommen. Greif auch anderswo an, dann fehlt sie ihm.', nachschub: 'Die Munition war aus. Gib den Leuten zwei Wochen.',
  stellung: 'Er war zu tief eingegraben. Artillerie hilft.', kraft: 'Es waren zu wenige. Nimm mehr Leute mit.', gefecht: 'Das Gefecht ging verloren. Lass die Leute erst ausruhen.',
} as const;

/** Fragen, die der Krieg stellt. Je Antwort Name und Folge */
export const FRAGENTEXTE = {
  kriegsrat: { kopf: 'Kriegsrat', text: 'Zwei Generäle, zwei Pläne. Welchen nehmen wir?', ziele: 'Wer weniger verlangt, bekommt es eher ganz. Ein kleines Ziel allein ist nur ein Teilerfolg.' },
  stadt: { kopf: 'Vor der Stadt', text: 'Wir stehen vor {o}.' },
  nachstoss: { kopf: 'Durchbruch', text: '{o} ist genommen. Er läuft.' },
  reserven: { kopf: 'Reserven', text: 'Er stellt mehr auf als wir.' },
  frieden: { kopf: 'Am Tisch', text: { sieg: 'Er will reden. Es gäbe alles, was du verlangt hast.', teilerfolg: 'Er will reden. Alles gibt er nicht her.', niederlage: 'Er bietet dir einen Frieden an. Zu seinen Bedingungen.', waffenstillstand: 'Beide können nicht mehr.' } },
};
export const ANTWORTTEXTE: Readonly<Record<string, readonly [string, string]>> = {
  sturm: ['Stürmen', 'Schnell. Viele Tote in der Stadt.'], langsam: ['Haus für Haus', 'Dauert länger, schont die Leute.'], abzug: ['Freier Abzug', 'Stadt heil, seine Truppen auch.'], selbst: ['Ich führe selbst', 'Ein Gefecht um die Stadt, höchstens acht Minuten. Das gibt es in diesem Krieg nur einmal.'],
  nach: ['Nachsetzen', 'Er kann sich nicht eingraben. Der Nachschub hinkt.'], sichern: ['Sichern', 'Zwei Wochen Ruhe, dann stehen Lager und Gleise. Das Lager füllt die Kriegskasse.'],
  alles: ['Alles für die Front', 'Kriegskasse auf Alles. Das Land murrt.'], lassen: ['Alles lassen', 'Das Land lebt weiter.'],
  unterschreiben: ['Unterschreiben', ''], weiter: ['Weiter', 'Der Krieg geht weiter.'], weiterTeuer: ['Weiter', 'Der Krieg geht weiter. Das Land versteht es nicht: {n} Kriegswillen weniger.'],
};
export const LINIE_BLEIBT = 'Die Linie bleibt, wo sie ist.';

/** Ab diesem Kriegswillen gilt der Satz */
export const WILLEWORTE: readonly (readonly [number, string])[] = [[75, 'Das Land steht hinter dir.'], [50, 'Das Land trägt mit.'], [25, 'Vor den Werken wird geredet.'], [10, 'Das Land will Frieden. Bald.'], [-1, 'Deine Truppen greifen nicht mehr an. Sie wollen nach Hause.']];
/** Mehr als seine Laune kennt man drüben nicht */
export const SEIN_WILLE: readonly (readonly [number, string])[] = [[50, 'Er wirkt entschlossen.'], [25, 'Seine Leute werden müde.'], [-1, 'Drüben will keiner mehr.']];
export const WILLEGRUENDE: Readonly<Record<Willegrund, string>> = { dauer: 'Der Krieg dauert', verluste: 'Verluste', gefangene: 'Gefangene', orte: 'Verlorene Orte', hauptort: 'Der Hauptort ist verloren', genommen: 'Genommene Orte', gescheitert: 'Gescheiterte Angriffe', ruestung: 'Alles für die Front', weiter: 'Frieden ausgeschlagen' };
export const DRUCKGRUENDE: Readonly<Record<Druckgrund, string>> = { land: 'Land in deiner Hand', seinland: 'Land in seiner Hand', gefangene: 'Gefangene', wille: 'Wer müder ist', hauptort: 'Sein Hauptort' };

/** Faktoren der Vorschau */
export const FAKTOREN = { nurWachen: 'Nur Wachen im Ort', wachen: 'Dazu die Wachen im Ort', zange: 'Von zwei Seiten', fluss: 'Über den Fluss', gebirge: 'Er steht im Gebirge', stadt: 'Er steht in der Stadt', wald: 'Er steht im Wald', graben: 'Er ist eingegraben', artillerie: 'Deine Artillerie', mangel: 'Deinen Leuten fehlt Nachschub', panzer: 'Panzer kommen dort schlecht voran', zahl: 'Mehr Leute', wenig: 'Weniger Leute' };
export const RATSAETZE = { kessel: 'Erst den Nachschub frei machen.', mangel: 'Warte zwei Wochen, dann ist die Munition da.', dazu: 'Von {o} aus dazu, dann reicht es.', spaeher: 'Schick erst Späher, dann weißt du es genauer.', halt: 'Halt lieber. Hier gewinnst du nichts.' };
export const GEHT_NICHT = { eigen: 'Der Ort gehört dir schon.', weit: 'Dafür muss jemand direkt daneben stehen.', niemand: 'Dafür ist gerade niemand frei.', matt: LAGESAETZE.matt };

/** Funk: eigener Vorteil und eigener Schaden. `{v}` nur für eigene Verbände */
export const KRIEGSFUNK = { angriff: 'Er greift {o} an.', genommen: '{o} genommen.', verloren: '{o} verloren.', geraeumt: '{g} räumt {o}.', gehalten: 'Angriff auf {o} abgewehrt.', gescheitert: 'Unser Angriff auf {o} ist gescheitert.', vorDerStadt: 'Wir stehen in {o}. Wenn du willst, führst du dort selbst.', gefechtGewonnen: 'Das Gefecht um {o} ist gewonnen.', kessel: 'Verband {v} ist eingekesselt.', seinKessel: 'Bei {o} sitzt er in der Falle.', zerschlagen: 'Verband {v} gibt es nicht mehr.', seinZerschlagen: 'Bei {o} hat er einen Verband verloren.', ergeben: 'Verband {v} hat sich ergeben.', seinErgeben: 'Bei {o} ergeben sich seine Leute.' };
/** Bei Wenig entscheidet der General. Dann steht im Funk, was er getan hat. */
export const RATFUNK: Readonly<Record<string, string>> = { sturm: '{g} stürmt {o}.', langsam: '{g} nimmt {o} Haus für Haus.', abzug: '{g} lässt sie aus {o} abziehen.', nach: '{g} setzt nach.', sichern: '{g} sichert {o}.', alles: '{g} hat alles für die Front verlangt.', lassen: '{g} kommt ohne Reserven aus.' };

/** Das eine Gefecht, das du selbst führst: vorher, währenddessen und danach */
export const GEFECHTSWORTE = {
  knopf: 'Ich führe selbst', einmal: 'Das gibt es in diesem Krieg nur einmal. Es zählt, wie es ausgeht.', mit: ['Mit dir kommen {a} Verbände. Drüben steht wohl einer, dazu die Wachen.', 'Mit dir kommen {a} Verbände. Drüben stehen wohl {b}, dazu die Wachen.'],
  /** Wenn seine mit den Wachen so viele sind wie deine */ schwer: 'Das wird schwer, ihr seid kaum mehr als sie.',
  doch: 'Doch der General', los: 'Sobald du beginnst, zählt es. Wer mittendrin geht, hat verloren.', zurueck: 'Zurück zur Karte',
  gewonnen: '{o} fällt. Was du verloren hast, fehlt dort auch.', verloren: 'Der Angriff auf {o} bricht ab. Was du verloren hast, fehlt dort auch.',
  /** Bevor es so weit ist: im Kriegsrat und am Ortszettel */ vorab: ['Um {o} kannst du einmal selbst kämpfen.', 'Hier kannst du einmal selbst kämpfen, sobald unser Angriff steht.'],
  /** Knopf am Ort und auf der Karte des Generals, mit Taste F */ hier: 'In {o} selbst führen', kurz: 'Höchstens {n} Minuten, nur einmal in diesem Krieg.',
  /** Das Blatt davor: links das Stichwort, rechts der Satz */
  davor: {
    kopf: 'Selbst führen', titel: 'Du führst den Angriff auf {o}.', weiter: 'Zur Lagebesprechung', deine: 'Deine Verbände und ihre Stärke', schwach: 'Bei ▼ fehlt Nachschub. Diese Leute sind schwächer als sonst.', worum: 'Worum es geht', dauer: 'Wie lange', minuten: 'Höchstens {n} Minuten. Die Uhr steht.',
    sieg: 'Gewinnst du', faellt: 'Dann fällt die Stadt.', niederlage: 'Verlierst du', bricht: 'Der Angriff bricht ab, und das Land murrt.', immer: 'In jedem Fall', fehlt: 'Verluste zählen auch auf der Karte.',
    sonst: 'Lässt du es, führt {g} den Angriff auf der Karte zu Ende.', steht: 'Das geht nur einmal je Krieg. Noch ist nichts entschieden.',
  },
  /** Im Gefecht: Menü und Bericht */
  menue: { general: 'Dem General überlassen', generalFolge: '{g} kämpft zu Ende. Du siehst gleich, wie es ausgeht.', generalSicher: 'Wirklich überlassen?', abbrechen: 'Abbrechen', abbrechenFolge: 'Dann ist das Gefecht verloren, und der Angriff auf {o} bricht ab.', abbrechenSicher: 'Wirklich abbrechen?', zurueckFolge: 'Noch ist nichts entschieden. Du kannst es später tun.' },
  karte: 'Auf der Karte:', fehler: 'Das Gefecht lässt sich auf diesem Rechner nicht öffnen. {g} führt den Angriff weiter.',
  /** Das Blatt danach: was es im Feldzug geändert hat */
  danach: {
    kopf: 'Nach dem Gefecht', faellt: '{o} fällt.', bricht: 'Der Angriff auf {o} ist abgebrochen.', abgebrochen: 'Das Gefecht um {o} ist abgebrochen.', zaehlt: 'Du bist mittendrin gegangen. Es zählt als verloren.',
    stand: 'Angriff auf {o}', vonBis: 'Von {a} auf {b} von 100', vonWeg: 'Von {a} auf 0 von 100', verband: 'Verband', vorher: 'Vorher', jetzt: 'Jetzt', weg: 'weg', verteilt: 'Stärke auf der Karte. Ein Teil der Leute kommt zurück, die Lücken verteilt {g} auf alle.', wille: 'Kriegswille', gefallen: 'Gefallene', etwa: 'etwa {n} bei allen Truppen um die Stadt. Der Gefechtsbericht zählt nur die Leute, die du geführt hast, auch die Verwundeten.',
    rueckt: 'Deine Leute rücken ein, sobald die Uhr weiterläuft.', ruht: 'Die Leute brauchen Ruhe. {g} führt wieder allein.', knopf: 'Weiter',
  },
} as const;
/** Halmstätt am Tisch. Er siezt. */
export const TISCH = {
  offen: 'Setzen Sie sich. Es ist spät genug.', gibtNach: 'Gut. Schreiben wir es auf, ehe einer es sich anders überlegt.', stur: 'So reden Sie mit jemandem, der verloren hat. Das habe ich nicht.', matt: 'Meine Leute wollen heim. Ihre auch.',
  zuWenig: 'Dafür reicht es nicht.', frueh: 'Vor dem vierten Monat redet niemand.', alleAb: 'Alles gibt er her, wenn sein Kriegswille unter {n} fällt.', teilAb: 'Einen Teil gibt er her, wenn sein Kriegswille unter {n} fällt.', gleich: 'Du bist so müde wie er. Das merkt er.', koennte: 'Das könnte gehen.', alles: 'Er gibt alles her.', seins: 'Er bekommt, was er will.',
};
export const BILANZ = {
  frei: ['Der Krieg ist vorbei.', 'Das Zwischenland gibt es nicht mehr. Die Schranken sind offen.'], sieg: ['Der Krieg ist vorbei.', 'Halmstätt hat alles unterschrieben: {ziele}.'], klein: ['Der Krieg ist vorbei.', 'Viel hast du nicht verlangt, aber es steht im Vertrag: {ziele}.'], teilerfolg: ['Der Krieg ist vorbei.', 'Nicht alles, aber das hier steht im Vertrag: {ziele}.'],
  waffenstillstand: ['Die Waffen schweigen.', 'Die Linie bleibt, wo sie ist. Ein Vertrag ist das nicht.'], niederlage: ['Du hast den Krieg verloren.', 'Halmstätt bekommt: {ziele}.'],
  uebergabe: ['Halmstätt hat die Schlüssel auf den Tisch gelegt.', 'Das Waldland kommt zurück. Kein Schuss ist gefallen.'], zollvertrag: ['Es bleibt beim Zoll.', 'Du zahlst, und es bleibt ruhig.'], einigung: ['Ihr habt euch geeinigt.', 'Der Zoll fällt weg, die Depots behält er.'],
} as const;
/** Was nach dem Krieg bleibt, oder nachdem er nachgegeben hat. {n} mit Vorzeichen */
export const DANACH = { er: 'Halmstätt zahlt dir {geld} Geld im Monat bis {datum}.', du: 'Du zahlst Halmstätt {geld} Geld im Monat bis {datum}.', punkte: '{n} Punkte bei allen bis {datum}.', punkt: '{n} Punkt bei allen bis {datum}.' } as const;
export const BEI_IHM = 'Bei ihm: {was}';
export const ABSCHIED = { rettensteiner: 'Ich habe jeder Familie geschrieben. Mehr kann ich heute nicht sagen.', polterauerTeuer: 'Ich war zu schnell. Das sage ich dir lieber selbst.', polterauer: 'Ich fahre heim. Das Tuch gebe ich ab.' };
export const WAFFENNAMEN: Readonly<Record<Waffe, string>> = { infanterie: 'Infanterie', artillerie: 'Artillerie', panzer: 'Panzer' };
export const ERFUNDEN = 'Erfundener Streit. In keinem Geschichtsbuch zu finden.';

/* ---------- Bedienung ---------- */
/** Kriegsziele in der Leiste und auf den Haken im Kriegsrat. Der ganze Satz steht im Hinweis dazu. */
export const ZIELKURZ: Readonly<Record<string, string>> = { frei: 'Freie Straßen', dreiwasser: 'Dreiwasser', sperre: 'Talsperre', aufloesung: 'Zwischenland auflösen' };
export const URTEILSWORTE = { gelingt: 'Gelingt wohl', eng: 'Wird eng', scheitert: 'Scheitert wohl', haelt: 'Hält wohl', faellt: 'Fällt wohl' } as const;
export const KASSENNAMEN: readonly [string, string, string] = ['Sparsam', 'Normal', 'Alles'];
/** Was die drei Schalter im Krieg heißen. Ihre Namen kommen aus dem Kabinett. */
export const FUEHRTEXTE = { machDu: 'Er führt hier allein. Dein Auftrag gilt trotzdem.', fragMich: 'Er fragt, bevor er einen besetzten Ort angreift. Nach einer Woche tut er es. Leere Orte nimmt er mit.', ichSelbst: 'Hier gibst du Marsch, Angriff und Halt. Klick erst deine Leute an, dann das Ziel.' } as const;
/** Alles, was auf Leiste, Karte, Zettel und Blättern steht. {a} und {b} sind Zahlen. */
export const KRIEGSWORTE = {
  leiste: { krieg: 'Krieg im Zwischenland', monat: '{n}. Monat', name: 'Der Krieg auf einen Blick', ziele: 'Ziele', deinWille: 'Dein Kriegswille', seinWille: 'Seiner', wohl: 'wohl', gefallen: 'Gefallene', zivil: 'Zivilisten', tisch: 'An den Tisch', ruft: 'Er will reden', waren: 'Waren', warenTitel: 'Vorräte und Bauen zurückholen', zurueck: ['Zum ', 'Krieg'], zeit: 'Kriegszeit', steht: 'Uhr steht' },
  karte: { name: 'Dein General', auftrag: 'Sein Auftrag', nimm: 'Nimm {o}', halte: 'Halte {o}', ohne: 'Kein Auftrag. Klick einen orangen Ort an.', loeschen: 'Auftrag löschen', mehr: 'Mehr', weniger: 'Zurück', wartet: 'Offen: {n}', funk: 'Funk', wer: 'Wer führt hier?', will: '{g} will {o} nehmen.', noch: 'Er wartet noch {n} Tage.', nochEinen: 'Er wartet noch einen Tag.', ja: 'Ja', anderes: 'Anderes Ziel', warte: 'Warte' },
  mehr: { kasse: 'Kriegskasse', imMonat: 'Von uns {a} Geld und {b} Leute im Monat, den Rest stellen die Westmächte', einmal: 'Kostet einmal {n} Kriegswillen.', da: 'Da sind {a} Geld, {b} Material, {n} Rekruten.', vorgaben: 'Vorgaben, höchstens zwei', ausbilden: 'Neuer Verband', dauert: '{n} Monate', fehlt: 'Es fehlen {n}.', voll: 'Beide Kasernen sind belegt.', merkt: 'Was du vormerkst, kommt als Nächstes dran.', vormerken: 'vormerken', vorgemerkt: 'vorgemerkt', keine: 'Dafür brauchst du deine Kaserne.', unterwegs: 'In Ausbildung', plan: 'Plan' },
  zettel: { nimm: 'Nimm {o}', halte: 'Halte {o}', haelt: 'Er hält den Ort für dich.', mit: 'Mit {n}', kommen: '{n} unterwegs', abbrechen: 'Abbrechen', dazu: 'Von {o} dazu', dran: 'Er ist schon dran.', zurueck: 'Auftrag löschen', spaeher: 'Späher', kostet: '{n} Geld', genau: 'Späher waren da.', dauer: 'Dauert etwa {n}.', nie: 'So kommt ihr nicht durch.', deins: 'Deins', seins: 'Seins', hier: 'Hier: {n}', leer: 'Hier steht niemand.', angegriffen: 'Er greift hier an.', waehlen: 'Alle hier wählen', gewaehlt: '{n} gewählt. Klick auf ihr Ziel.', angreifen: 'Angreifen', hierher: 'Hierher', halt: 'Halt', weiter: 'Nächster Ort' },
  hinweis: { farben: 'Blau ist deins, Orange seins.', klick: 'Klick auf {o}.', plan: '{was} führt hier entlang.', taste: 'Oder Taste O' },
  blatt: { schau: 'Zeig auf einen Plan, dann liegt sein Pfeil auf der Karte.', ziele: 'Was willst du am Ende?', nimm: 'Diesen Plan', raet: '{g} rät dazu.', spaeter: 'Später', steht: 'Die Uhr steht so lange.', laeuft: 'Ohne Antwort entscheidet dein General.' },
  tisch: { kopf: 'Am Tisch mit Halmstätt', deine: 'Das willst du', seine: 'Das bekommt er', waage: 'Was für dich spricht', du: 'Du', er: 'Er', geht: 'Gibt er her', steht: 'Steht dir zu', heute: 'Heute nicht', erst: 'Erst {o} nehmen', einer: 'Nimm noch einen Ort', mehrere: 'Nimm noch ein paar Orte', streichen: 'Streichen', streichtitel: 'Darauf verzichten. Dann wird es höchstens ein Teilerfolg.', kaempfen: 'Weiterkämpfen', kostet: 'Kostet {n} Kriegswillen', schluss: 'Bei uns will niemand mehr kämpfen.', spaeter: 'Später', unterschreiben: 'Unterschreiben', aufstehen: 'Aufstehen', raet: '{g} würde unterschreiben.', raetAb: '{g} würde weitermachen.', nichts: 'Heute gibt es nichts zu unterschreiben.' },
  bilanz: { gefallen: 'Gefallene bei uns', seine: 'Gefallene drüben', zivil: 'Tote Zivilisten', dauer: 'Dauer', kosten: 'Kosten', vertrag: 'Vertrag', gruende: 'Daran lag es', danach: 'Danach', heim: 'Nach Hause', rueckblick: 'Wie es dazu kam', stopp: 'Anhalten' },
};

/** Startmenü und die Seite „Steuerung“, solange Krieg ist */
export const FELDZUGSMENUE = {
  titel: 'Feldzug 1954', satz: 'Halmstätt gibt die Depots im Wald nicht her. Das Ultimatum ist abgelaufen. Du führst die neue Armee.', danach: 'Danach regierst du weiter, mit allem, was der Krieg gekostet hat.',
  faden: 'Der Krieg ist im {n}. Monat.', nehmen: 'Dein Auftrag: {o} nehmen.', halten: 'Dein Auftrag: {o} halten.', frage: 'Offen ist noch: {a}.',
  steht: 'Stand: {n}. Spiel weiter oder fang neu an.', weiter: 'Weiterspielen', neu: 'Neuer Feldzug', verloren: 'Dein letzter Feldzug vom {n} geht damit verloren.', fehlt: 'Der Feldzug lässt sich gerade nicht laden.',
};
export const FELDZUGSTASTEN: readonly (readonly [string, string])[] = [['Klick auf einen Ort', 'Auftrag geben'], ['O, mit Umschalt zurück', 'Nächster Ort an der Front'], ['Eingabe', 'Auftrag auf dem Zettel geben'], ['G', 'Zum General'], ['N', 'Zum Verhandlungstisch'], ['1 bis 4', 'Auf eine Frage antworten'], ['F', 'Selbst führen, wenn es geht']];
