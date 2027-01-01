import type { Befehlsart, Seite } from './schlacht';

/*
 * Texte der Stadtschlacht. {v} ist ein Verband, {o} ein Viertel, {zug} die Verstärkung, {uhu} die Artillerie des Angreifers, {ziel} das Viertel, um das es geht, und {kern} sein Ort, etwa „am Dom“, {sonst} der Weg ohne die Brücke. Gefüllt wird mit `fuelle` aus themen.ts.
 * Der General heißt auf beiden Seiten gleich. Alle Namen sind erfunden, kein Heer, kein Abzeichen, keine Person ist echt.
 */
export const GENERALNAME = 'Rettensteiner';
export const GEFECHT = { titel: 'Gefecht um {stadt}', satz: 'Ein Manöver, {minuten} Minuten, ohne Folgen für deine Partie.', angreifer: 'Du greifst an', verteidiger: 'Du verteidigst' };
/** Name und eine Zeile Hilfe je Befehl */
export const BEFEHLSTEXTE: Readonly<Record<Befehlsart, readonly [string, string]>> = {
  vorruecken: ['Vorrücken', 'Geh hin und kämpf dich durch.'],
  halten: ['Halten', 'Bleib, wo du bist, und such dir Deckung.'],
  umgehen: ['Umgehen', 'Nimm den Weg, den der Gegner nicht sieht.'],
  unterstuetzen: ['Unterstützen', 'Artillerie schießt auf das Ziel. Wer dort steht, duckt sich.'],
  zurueck: ['Zurückziehen', 'Zurück in Sicherheit, bevor die Leute laufen.'],
};
/** Hinweise zu einem Befehl, der geht, aber einen Haken hat */
export const HINWEISE = {
  eigene: 'Eigene Leute sind zu nah. Das Feuer schweigt, bis sie weg sind.', blind: 'Niemand sieht das Ziel. Die Granaten streuen weit.', offen: 'Dort gibt es keine Deckung.', feuer: 'Der Weg liegt im Feuer des Gegners.', barrikade: 'Unterwegs steht eine Barrikade. Räumen kostet Zeit.',
  schlecht: 'Der Gegner ist dort stärker. Lass erst die Artillerie schießen und nimm alle mit.', eng: 'Das wird eng. Erst die Artillerie, dann alle zugleich.', schlechtWehr: 'Der Gegner ist dort stärker. Bleib lieber in Deckung.', engWehr: 'Das wird eng. Aus dem Haus heraus stehst du besser.',
};

/** Funk zur ganzen Lage: was der Angreifer und was der Verteidiger liest. Die Reihenfolge hier und in FUNK ist der Rang, Wichtiges zuerst. */
export const LAGEFUNK = {
  gesprengt: ['Die Brücke ist weg. Jetzt geht es nur noch {sonst}.', 'Die Brücke ist weg. Hier kommt keiner mehr herüber.'],
  kabel: ['Drüben legt jemand Kabel an die Brücke. Gleich fliegt sie in die Luft!', 'Die Ladung liegt. Weg von der Brücke!'],
  schwach: ['Die Hälfte deiner Infanterie ist weg. Bleibt nur ein Drittel, musst du weichen.', 'Die Hälfte deiner Infanterie ist weg. Bleibt nur ein Drittel, musst du weichen.'],
  schluss: ['Noch eine Minute. Wem dann die {ziel} gehört, der hat gewonnen.', 'Noch eine Minute. Wem dann die {ziel} gehört, der hat gewonnen.'],
  entsatz: ['Ein Zug rollt in den Bahnhof. Der Gegner bekommt Verstärkung.', 'Ein Zug! {zug} steigt am Bahnhof aus.'],
  keinZug: ['Der Zug des Gegners kehrt um. Der Bahnhof gehört uns.', 'Unser Zug kehrt um. Der Bahnhof ist verloren.'],
  angebot: ['Wir bieten dem Gegner freien Abzug an.', 'Der Gegner bietet uns freien Abzug an.'],
  abzugNein: ['Der Gegner lehnt ab. Es geht weiter.', 'Wir bleiben. Es geht weiter.'],
} as const satisfies Readonly<Record<string, readonly [string, string]>>;
/** Funk von Verbänden und Vierteln: was die eigene Seite und was die andere liest. null heißt: Sie erfährt nichts. */
export const FUNK = {
  genommen: ['{o} gehört uns.', '{o} ist verloren.'],
  zurueckerobert: ['{o} ist wieder unser.', 'Der Gegner hat {o} zurück.'],
  gewinnt: [null, 'Anwohner melden aus dem Viertel {o}: Der Gegner nimmt uns Straße um Straße ab.'],
  ergeben: ['{v} ist umstellt und gibt auf.', '{v} legt die Waffen nieder.'],
  aufgerieben: ['{v} meldet sich nicht mehr.', '{v} gibt es nicht mehr.'],
  geflohen: ['{v} hat das Gefecht verlassen.', '{v} ist abgezogen.'],
  flieht: ['{v} läuft. Die hält keiner mehr auf.', '{v} läuft davon.'],
  weicht: ['{v}: Wir müssen hier weg.', null],
  aufBruecke: ['{v}: Die Brücke liegt unter Feuer. Hier gibt es keine Deckung.', null],
  barrikade: ['{v}: Vor uns steht eine Barrikade.', null],
  gesehen: ['{v}: Gegner in Sicht, {o}.', null],
  wieder: ['{v}: Wir sind wieder da.', null],
} as const satisfies Readonly<Record<string, readonly [string | null, string | null]>>;
/** Kurz für die Zeitleiste */
export const MARKEN = { beginn: 'Beginn', ende: 'Ende', genommen: '{o}', zurueckerobert: '{o}', entsatz: 'Zug', keinZug: 'Zug kehrt um', kabel: 'Kabel an der Brücke', gesprengt: 'Brücke gesprengt', angebot: 'Freier Abzug?', abzugNein: 'Abgelehnt' } as const;

export interface Fragetext { titel: string; text: string; /** Knopf und Folge */ ja: readonly [string, string]; nein: readonly [string, string] }
export const FRAGEN: Readonly<Record<'anbieten' | 'annehmen' | 'sprengen', Fragetext>> = {
  anbieten: {
    titel: 'Freien Abzug anbieten?', text: 'Drüben wankt es. Lässt du sie gehen, könnte die {ziel} ohne letzten Kampf fallen.',
    ja: ['Anbieten', 'Nimmt der Gegner an, ist die {ziel} dein. Gefangene gibt es dann keine.'], nein: ['Weiterkämpfen', 'Es bleibt beim Kampf um jedes Haus.'],
  },
  annehmen: {
    titel: 'Freier Abzug?', text: 'Der Gegner lässt dich ziehen. Die {ziel} ist dann verloren, aber es stirbt niemand mehr.',
    ja: ['Abziehen', 'Das Gefecht ist verloren. Alle, die noch stehen, kommen heim.'], nein: ['Weiterkämpfen', 'Wer umstellt wird, muss sich ergeben.'],
  },
  sprengen: {
    titel: 'Die Brücke sprengen?', text: 'Es kommen noch mehr herüber.',
    ja: ['Sprengen', 'In {vorlauf} Sekunden ist sie weg. Der Gegner sieht die Kabel. Danach kommt hier niemand mehr durch, du auch nicht.'], nein: ['Stehen lassen', 'Der Weg bleibt offen, für beide.'],
  },
};

/** Überschrift und Satz, wenn der Spieler gewonnen und wenn er verloren hat */
export const ENDEN: Readonly<Record<'ziel' | 'weicht' | 'zeit' | 'abzug' | 'aufgabe', readonly [readonly [string, string], readonly [string, string]]>> = {
  ziel: [['Die {ziel} gehört dir.', 'Der Gegner hat sie aufgegeben.'], ['Die {ziel} ist gefallen.', 'Der Gegner steht {kern}.']],
  weicht: [['Der Gegner weicht.', 'Von seiner Infanterie steht nicht einmal mehr ein Drittel.'], ['Du musst weichen.', 'Von deiner Infanterie steht nicht einmal mehr ein Drittel.']],
  zeit: [['Du hast gehalten.', '{minuten} Minuten sind um, die {ziel} ist deine.'], ['Die Zeit ist um.', 'Der Gegner hält die {ziel} noch.']],
  abzug: [['Der Gegner zieht ab.', 'Die {ziel} fällt ohne letzten Kampf.'], ['Du ziehst ab.', 'Die {ziel} ist verloren, deine Leute leben.']],
  aufgabe: [['Der Gegner gibt auf.', 'Das Gefecht ist vorbei.'], ['Du hast aufgegeben.', 'Auch das ist eine Entscheidung.']],
};
/** Läuft die Zeit ab und die Stadt gehört schon dem Angreifer */
export const KNAPP: readonly [readonly [string, string], readonly [string, string]] = [['Gerade noch.', 'Die Zeit ist um, und die {ziel} ist deine.'], ['Zu spät.', 'Die Zeit ist um, und der Gegner steht in der {ziel}.']];

type Satz = readonly [string, string];
/** Warum es so kam. Je Siegerseite und Grund: was der Sieger liest und was der Verlierer liest */
export const GRUENDE: Readonly<Record<Seite, Readonly<Record<string, readonly [Satz, Satz]>>>> = {
  0: {
    stellung: [['Haus für Haus.', 'Deine Leute haben sich in den Häusern festgesetzt und von dort zurückgeschossen.'], ['Er saß in deinen Häusern.', 'Was er nahm, gab er nicht wieder her.']],
    artillerie: [['{uhu} hat vorgearbeitet.', 'Wo die Granaten fielen, hielt keiner mehr stand.'], ['Seine Artillerie.', 'Du bist zu lange im Feuer geblieben.']],
    ueberzahl: [['Zwei gegen einen.', 'Du warst dort stärker, wo es zählte.'], ['Allein gegen zwei.', 'Er war dort stärker, wo es zählte.']],
    bruecke: [['Der Gegner stand auf der Brücke.', 'Dort gab es keine Deckung für ihn.'], ['Du standest auf der Brücke.', 'Dort gab es keine Deckung für dich.']],
    moral: [['Er hat zuerst gewankt.', 'Deine Leute waren frisch, seine erschöpft.'], ['Deine Leute waren erschöpft.', 'Zieh sie das nächste Mal früher zurück.']],
    gefangene: [['Umstellt.', 'Wer nicht mehr zurückkonnte, gab auf.'], ['Umstellt.', 'Deine Leute kamen nicht mehr zurück und gaben auf.']],
    'ohne stellung': [['Er kam nicht in Stellung.', 'Seine Leute standen zu oft auf der Straße.'], ['Zu selten in Deckung.', 'Deine Leute standen zu oft auf der Straße.']],
    'ohne ueberzahl': [['Er war zu weit verteilt.', 'Seine Verbände standen einzeln da.'], ['Zu weit verteilt.', 'Deine Verbände standen einzeln da.']],
    'ohne bruecke': [['Nicht über die Brücke.', 'Dort hätte er die meisten getroffen.'], ['Er mied die Brücke.', 'Deine Stellung dort hat kaum jemanden aufgehalten.']],
    'ohne entsatz': [['Der Zug half ihm nicht.', '{zug} kam nicht mehr rechtzeitig.'], ['Der Zug half nicht mehr.', '{zug} kam nicht mehr rechtzeitig.']],
    keinZug: [['Kein Zug für den Gegner.', 'Der Bahnhof gehörte dir, also kam niemand nach.'], ['Kein Zug.', 'Der Bahnhof war verloren, also kam niemand nach.']],
  },
  1: {
    stellung: [['Gute Stellungen.', 'Deine Leute schossen aus Häusern, seine standen auf der Straße.'], ['Seine Stellungen.', 'Er schoss aus Häusern, du standest auf der Straße.']],
    barrikade: [['Die Barrikaden hielten.', 'Davor blieb er stecken.'], ['Die Barrikaden.', 'Du bist davor stecken geblieben.']],
    ueberzahl: [['Am richtigen Ort.', 'Wo er ankam, warst du schon zu zweit.'], ['Er war schon da.', 'Wo du ankamst, stand er zu zweit.']],
    bruecke: [['Die Brücke war sein Fehler.', 'Dort gab es keine Deckung für ihn.'], ['Die Brücke war teuer.', 'Dort gab es keine Deckung für dich.']],
    entsatz: [['Der Zug kam rechtzeitig.', '{zug} hat die Lücke geschlossen.'], ['Der Zug.', 'Solange der Bahnhof ihm gehörte, bekam er Verstärkung.']],
    moral: [['Er hat zuerst gewankt.', 'Deine Leute waren frisch, seine erschöpft.'], ['Deine Leute waren erschöpft.', 'Zieh sie das nächste Mal früher zurück.']],
    gefangene: [['Umstellt.', 'Wer nicht mehr zurückkonnte, gab auf.'], ['Umstellt.', 'Deine Leute kamen nicht mehr zurück und gaben auf.']],
    'ohne artillerie': [['Seine Artillerie traf kaum.', 'Er lief los, bevor sie gewirkt hatte.'], ['{uhu} kam kaum zum Schuss.', 'Wo keine Granaten fallen, kostet jeder Schritt doppelt.']],
    vorbei: [['Seine Artillerie traf wenig.', 'Er schoss viel, aber deine Leute standen woanders oder in guter Deckung.'], ['{uhu} schoss viel und traf wenig.', 'Ziel auf Gegner, die jemand von dir gerade sieht. Dann streut es kaum.']],
    'ohne rohre': [['Er kam ohne Artillerie.', 'Deine Stellungen blieben heil.'], ['Ohne Artillerie.', 'Wo keine Granaten fallen, kostet jeder Schritt doppelt.']],
    'ohne ueberzahl': [['Er kam einzeln.', 'So warst du jedes Mal stark genug.'], ['Einer nach dem anderen.', 'Deine Verbände kamen einzeln an statt zusammen.']],
    zeit: [['Die Uhr war auf deiner Seite.', 'Er kam zu spät in die {ziel}.'], ['Die Zeit lief dir davon.', 'Du kamst zu spät in die {ziel}.']],
    drin: [['Die {ziel} hielt.', 'Er kam hinein, konnte sie aber nicht nehmen.'], ['Die {ziel} hielt.', 'Du kamst hinein, konntest sie aber nicht nehmen.']],
    gesprengt: [['Die Brücke war weg.', 'Damit war sein Angriff geteilt.'], ['Die Brücke war weg.', 'Damit war dein Angriff geteilt.']],
  },
};
/** Der Preis für die Stadt. Ohne Farbe, ohne Klang, ohne Jubel */
export const PREIS = {
  haeuser: '{ruinen} {ruinen|Haus|Häuser} zerstört, {beschaedigt} beschädigt.', opfer: '{opfer} Menschen aus der Stadt kamen ums Leben.', einer: 'Ein Mensch aus der Stadt kam ums Leben.', keiner: 'Aus der Stadt kam niemand ums Leben.', heil: 'Kein Haus wurde zerstört.',
};
/** Wo gerade etwas zu entscheiden ist, für die Liste der Verbände */
/** Der nächste Schritt aus der Lagebesprechung, für den, der selbst führt */
export const SCHRITTE = {
  vor: 'Als Nächstes {v} {b}.', feuer: 'Lass erst {u} auf {b} schießen.', rohre: '{u} muss näher heran, bevor es {b} geht.', warte: '{u} schießt noch höchstens {n} Sekunden auf {b}, dann geht es weiter.', faehrt: '{u} fährt in Stellung, dann geht es weiter.', alle: 'alle',
} as const;
/** Was der General über seinen eigenen Plan sagt, wenn er führt */
export const ANSAGEN = {
  marsch: '{v} {b}.', sturm: 'Sturm auf {g}! {v} los!', feuer: 'Noch nicht. Erst soll {u} wirken.', posten: 'Alle bleiben auf ihren Posten.', hilfe: '{v} geht zu Hilfe, dorthin, wo es brennt: {b}.', kern: '{v} zurück in die {ziel}, sofort!', alle: 'Alle',
} as const;
export const ANLAESSE = {
  matt: '{v} hält das nicht mehr lange durch. Zurückziehen?', offen: '{v} verliert gegen {g}: Der sitzt im Haus, deine Leute stehen offen. Lass erst die Artillerie schießen, dann alle zugleich.', ruht: '{v} ist wieder bei Kräften und wartet auf einen Befehl.', rohre: '{v} schießt gerade nicht. Gib ein Ziel.', eigeneNah: '{v} schweigt, weil eigene Leute im Ziel stehen.',
  frei: '{v} steht ohne Gegner da.', steckt: '{v} kommt an der Barrikade nicht vorbei.', umgangen: '{v} ist abgeschnitten.',
} as const;
/** Steht für den Namen, wenn niemand mit dieser Waffe dabei ist */
export const OHNE = { uhu: 'die Artillerie', panzer: 'der Panzer' } as const;
/** Zahlwörter für die Lagebesprechung */
export const ZAHLWORT = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'] as const;
