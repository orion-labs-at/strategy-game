import type { GebaeudeTyp } from './gebaeude';
import type { Gruppe } from './politik';
import type { Thema } from './themen';

/*
 * Die Menschen hinter den Fenstern. Nichts davon wird gespeichert: Name, Beruf und Familie folgen aus Startwert und Hausnummer,
 * die Meinung aus den wahren Gründen im Bezirk. Alle Namen sind erfunden.
 */

export const VORNAMEN = {
  frau: ['Hannelore', 'Gerda', 'Irmgard', 'Ursula', 'Käthe', 'Elfriede', 'Waltraud', 'Christa', 'Lieselotte', 'Hedwig', 'Erna', 'Anneliese', 'Margot', 'Rosemarie', 'Hildegard', 'Edith', 'Ingeborg', 'Frieda', 'Renate', 'Magdalena', 'Berta', 'Lotte', 'Adelheid', 'Gisela'],
  mann: ['Heinz', 'Günter', 'Werner', 'Horst', 'Karl-Heinz', 'Erwin', 'Alfred', 'Otto', 'Herbert', 'Rudi', 'Siegfried', 'Egon', 'Manfred', 'Bruno', 'Gustav', 'Emil', 'Paul', 'Walter', 'Hermann', 'Josef', 'Artur', 'Friedhelm', 'Anton', 'Richard'],
} as const;

/** Je Bezirk in `land` ein paar Namen, die dort zu Hause sind, dazu die für alle */
export const NACHNAMEN = {
  alle: ['Lindner', 'Brinkmeier', 'Rothe', 'Kallweit', 'Teichmann', 'Hartung', 'Seidler', 'Wendland', 'Kranz', 'Pohlmann', 'Reimers', 'Gutzeit', 'Damerau', 'Voss', 'Lorenzen', 'Zabel', 'Riedel', 'Sommerfeld', 'Neubert', 'Kessler', 'Bartsch', 'Hollmann'],
  bezirke: [
    ['Petersen', 'Harms', 'Claasen', 'Behrens', 'Janßen', 'Thode', 'Wulff', 'Ohlsen'],
    ['Kowalski', 'Nowak', 'Schimanek', 'Grabowski', 'Pottbeck', 'Kaminski', 'Overbeck', 'Lewandek'],
    ['Schmitz', 'Eschbach', 'Pütz', 'Klütsch', 'Breuer', 'Zündorf', 'Nettekoven', 'Hürth'],
    ['Vogler', 'Schaub', 'Dietz', 'Gombert', 'Euler', 'Heil', 'Trageser', 'Krug'],
    ['Häberle', 'Pflugfelder', 'Schwenk', 'Bäuerle', 'Knödler', 'Rominger', 'Eberle', 'Klenk'],
    ['Niedermoser', 'Obermeier', 'Brandl', 'Hinterwimmer', 'Gruber', 'Schachtner', 'Zirngibl', 'Aigner'],
  ],
  /** Anteil der Namen aus dem Bezirk */
  heimisch: 0.65,
};

/** Berufe als Frau und als Mann */
export const BERUFE: Record<Gruppe, { allgemein: readonly (readonly [string, string])[] } & Partial<Record<GebaeudeTyp, readonly (readonly [string, string])[]>>> = {
  arbeiter: {
    allgemein: [['Trümmerfrau', 'Maurer'], ['Näherin', 'Schlosser'], ['Straßenbahnschaffnerin', 'Straßenbahnfahrer'], ['Krankenschwester', 'Krankenpfleger'], ['Verkäuferin', 'Lagerarbeiter'], ['Telefonistin', 'Elektriker'], ['Lehrerin', 'Lehrer'], ['Wäscherin', 'Dachdecker'], ['Köchin', 'Koch'], ['Schreibkraft im Rathaus', 'Briefträger'], ['Weberin', 'Dreher'], ['Packerin', 'Lokführer']],
    zeche: [['Kauenwärterin', 'Hauer'], ['Leserin am Kohlenband', 'Steiger'], ['Lampenwärterin', 'Schlepper']],
    stahlwerk: [['Kranführerin', 'Schmelzer'], ['Laborantin', 'Walzwerker'], ['Schreiberin im Werk', 'Gießer']],
    fabrik: [['Löterin', 'Werkzeugmacher'], ['Näherin am Band', 'Mechaniker'], ['Packerin', 'Vorarbeiter']],
    muehle: [['Müllerin', 'Müller']], baeckerei: [['Bäckerin', 'Bäcker'], ['Brotverkäuferin', 'Backstubenhelfer']], schlachthof: [['Fleischverkäuferin', 'Metzger']],
    kraftwerk: [['Schaltwärterin', 'Heizer']], flusskraftwerk: [['Schaltwärterin', 'Turbinenwart']], holzfaeller: [['Köchin im Holzlager', 'Holzfäller']], steinbruch: [['Schreiberin im Steinbruch', 'Steinhauer']],
    erzmine: [['Lampenwärterin', 'Bergmann']], lagerhaus: [['Lageristin', 'Lagerist'], ['Schreiberin am Lager', 'Fahrer']],
  },
  bauern: {
    allgemein: [['Bäuerin', 'Bauer'], ['Magd', 'Knecht'], ['Gärtnerin', 'Gärtner'], ['Marktfrau', 'Imker'], ['Winzerin', 'Winzer'], ['Eierhändlerin', 'Landmaschinenschlosser']],
    viehhof: [['Melkerin', 'Melker'], ['Bäuerin', 'Viehwirt'], ['Käserin', 'Hirte']],
  },
  unternehmer: { allgemein: [['Ladenbesitzerin', 'Ladenbesitzer'], ['Gastwirtin', 'Gastwirt'], ['Schneidermeisterin', 'Schreinermeister'], ['Fuhrunternehmerin', 'Fuhrunternehmer'], ['Verlegerin', 'Drucker'], ['Apothekerin', 'Apotheker'], ['Inhaberin eines Friseursalons', 'Bauunternehmer'], ['Fabrikantin', 'Fabrikant']] },
};

/** {n} Kinder. Wer allein lebt, hat trotzdem etwas zu erzählen. */
export const FAMILIEN = {
  frau: ['verheiratet, {n} Kinder', 'verheiratet, ein Kind', 'verwitwet, {n} Kinder', 'verlobt, die Hochzeit wartet auf eine Wohnung', 'ledig, wohnt mit der Schwester', 'ledig, wohnt bei den Eltern', 'verheiratet, {n} Kinder und die Schwiegermutter', 'wartet noch auf Nachricht von ihrem Mann, ein Kind', 'zieht {n} Neffen groß', 'ledig, zwei Untermieter und ein Kanarienvogel'],
  mann: ['verheiratet, {n} Kinder', 'verheiratet, ein Kind', 'verwitwet, {n} Kinder', 'verlobt, die Hochzeit wartet auf eine Wohnung', 'ledig, wohnt beim Bruder', 'ledig, wohnt bei den Eltern', 'verheiratet, {n} Kinder und die Schwiegermutter', 'seit einem Jahr aus der Gefangenschaft zurück, ein Kind', 'verheiratet, {n} Kinder, eines davon spielt Trompete', 'ledig, wohnt mit einem Dackel'],
} as const;

/** Was jemand sagt. Platzhalter: {im}, {wer}, {n}, {ware}, {name} */
export const MEINUNGEN: Record<Thema, { gut?: readonly string[]; schlecht?: readonly string[] }> = {
  hunger: {
    gut: ['Der Teller ist voll. Das war lange nicht selbstverständlich.', 'Sonntags gibt es wieder Braten, und montags reden wir noch davon.', 'Meine Mutter hortet immer noch Zucker. Dabei gibt es welchen.', 'Satt ins Bett zu gehen ist ein Regierungsprogramm, das ich verstehe.'],
    schlecht: ['Mein Magen knurrt lauter als der Nachbarshund.', 'Wir teilen das Brot jetzt mit dem Lineal.', 'Die Kinder fragen nicht mehr, was es gibt, sondern ob.', 'Steckrüben am Montag, am Dienstag, am Mittwoch. Ich hatte gehofft, das sei vorbei.'],
  },
  kaelte: { schlecht: ['Im Schlafzimmer gefriert das Waschwasser.', 'Wir heizen ein Zimmer und wohnen zu fünft darin.', 'Gestern haben wir den Gartenzaun verheizt. Der Garten fehlt mir nicht, der Zaun schon.', 'Ich gehe in Mantel und Mütze ins Bett. Vornehm geht anders.'] },
  wohnungsnot: { schlecht: ['So viele {im} suchen noch ein Dach. Zwei davon schlafen in meiner Küche.', 'Wir hausen im Keller. Oben ist ja nichts mehr.', 'Auf dem Wohnungsamt kennt man mich inzwischen beim Vornamen.', 'Mein Cousin wohnt in der Badewanne. Baden können wir jetzt beim Nachbarn.'] },
  enge: { schlecht: ['Drei Familien, ein Herd. Du kannst dir die Gespräche denken.', 'Im Treppenhaus wird schon geschlafen, natürlich in Schichten.', 'Es ist so eng, dass man beim Umdrehen Bitte sagt.'] },
  arbeitslos: {
    gut: ['Ich habe Arbeit. Die Hände tun weh, der Rest ist zufrieden.', 'Wer {im} arbeiten will, findet etwas. Mein Schwager sucht trotzdem noch.', 'Lohntüte am Freitag, Tanz am Samstag. So darf es bleiben.'],
    schlecht: ['Jeden Morgen um sechs stehe ich am Werkstor. Um sieben gehe ich wieder heim.', 'Wer {im} keine Arbeit hat, sitzt in derselben Kneipe wie ich, vor einem Glas Wasser.', 'Ich kann mauern, schweißen und Trecker fahren. Zurzeit fahre ich Kinderwagen.', 'Der Stempel vom Arbeitsamt ist der einzige, der hier Überstunden macht.'],
  },
  lohnsteuer: {
    gut: ['In der Lohntüte klimpert es wieder. Das hört man gern.', 'Vom Lohn bleibt etwas übrig. Ich habe zweimal nachgezählt.'],
    schlecht: ['Meine Lohntüte ist so dünn, ich benutze sie als Lesezeichen.', 'Ich arbeite bis Mittwoch für den Staat und ab Donnerstag für mich.', 'Vom Lohn bleibt so viel, dass man es nicht versteuern müsste. Man tut es trotzdem.'],
  },
  gewinnsteuer: {
    gut: ['Der Staat lässt uns Luft. Ich habe zwei Lehrlinge eingestellt.', 'Endlich lohnt es sich, eine neue Maschine zu kaufen.'],
    schlecht: ['Ich habe einen stillen Teilhaber. Er heißt Finanzamt und ist gar nicht still.', 'Den Gewinn vom letzten Jahr habe ich gesehen. Kurz.', 'Wer investiert, wird bestraft. Also streiche ich nur den Zaun neu.'],
  },
  brotpreis: {
    gut: ['Beim Bäcker bekomme ich wieder Wechselgeld.', 'Der Einkauf passt in den Korb und ins Budget.'],
    schlecht: ['Auf die Butter zahle ich so viel Steuer, dass ich sie nur noch ansehe.', 'An der Kasse rechne ich im Kopf und lege dann den Käse zurück.', 'Das Brot wird teurer, die Scheiben werden dünner. Bald kann man hindurchlesen.'],
  },
  gueter: {
    gut: ['Im Schaufenster steht ein Radio. Ich besuche es jeden Tag.', 'Neue Schuhe! Meine Füße haben mich erst gar nicht erkannt.', 'Die Läden {im} sind voll. Man weiß gar nicht, wo man zuerst nichts kaufen soll.'],
    schlecht: ['Ich brauche einen Topf. Es gibt keinen. Also gibt es auch keine Suppe.', 'Im Laden steht: Komme gleich wieder. Gemeint ist die Ware.', 'Die Kinder teilen sich ein Paar Stiefel. Bei Regen geht das reihum.', 'Leere Regale sind leicht abzustauben. Mehr Gutes fällt mir nicht ein.'],
  },
  wohnen: {
    gut: ['Wir haben jetzt ein Bad. Mit Tür! Ich habe Gäste nur dafür eingeladen.', 'Tapete, Balkon, Geranien. Meine Mutter weint jedes Mal ein bisschen.', 'Seit das Haus fertig ist, putzt mein Mann freiwillig. Ein Wunder, sagt der Pfarrer.'],
    schlecht: ['Durch die Wand höre ich den Nachbarn denken.', 'Pappe im Fenster ist auch nur ein Fenster für Leute mit Fantasie.', 'Die Notwohnung heißt so, weil wir sie nötig haben. Schön ist sie nicht.'],
  },
  truemmer: { schlecht: ['Vor meinem Fenster liegt noch das halbe Nachbarhaus.', 'Die Kinder spielen Burg im Schutt. Mir wäre ein Spielplatz lieber.', '{n} {n|Trümmerfeld|Trümmerfelder} {im}. Ich habe nachgezählt, ich komme ja jeden Tag vorbei.', 'Aus dem Schutt wachsen schon Birken. So lange liegt er da.'] },
  aufbau: { gut: ['Hier wird gehämmert von früh bis spät. Schlaf wird überschätzt.', 'Jede Woche steht {im} etwas, das vorher nicht da war.', 'Man muss aufpassen, wo man hintritt, überall frischer Beton. Herrlich.'] },
  hoefe: {
    gut: ['{im} hat jeder Bauer seinen Hof. So gehört sich das.', 'Der Hof läuft, die Kinder helfen, der Hahn übertreibt.'],
    schlecht: ['Ich verstehe etwas von Rüben und stehe in einer Schlange für Papier. Uns fehlt ein Hof.', 'Vier Bauern, ein Hof. Beim Melken wird es eng.', 'Land ist genug da {im}. Nur kein Hof darauf.'],
  },
  getreide: {
    gut: ['Die Mühle nimmt alles, was wir dreschen. So macht das Säen Freude.', 'Das Getreide geht weg wie warme Semmeln. Es sind ja auch welche.'],
    schlecht: ['Mein Weizen liegt in der Scheune und bekommt langsam Persönlichkeit.', 'Keiner kauft das Korn. Die Mäuse sind sehr zufrieden mit dir.'],
  },
  vieh: { gut: ['Das Vieh verkauft sich gut. Die Kühe wissen es zum Glück nicht.'], schlecht: ['Für meine Rinder findet sich kein Käufer. Sie haben inzwischen alle Namen.', 'Der Stall ist voll, der Geldbeutel leer. Umgekehrt wäre es praktischer.'] },
  hofwege: { schlecht: ['Bis zum Lager fahre ich so lange, dass die Milch unterwegs Butter wird.', 'Der Gaul kennt den Weg zum Lager im Schlaf. Er schläft auch unterwegs.', 'Ein Lager in der Nähe, und ich hätte den halben Tag gewonnen.'] },
  leute: { schlecht: ['Ich hänge das Schild „Helfer gesucht“ gar nicht mehr ab.', 'Maschinen habe ich, Aufträge auch. Nur Leute fehlen {im}.', 'Der beste Arbeiter im Betrieb bin ich. Das ist kein gutes Zeichen.'] },
  werke: {
    gut: ['Die Werke laufen, die Bücher stimmen, ich schlafe wie ein Stein.', 'Bei uns raucht der Schornstein, und zwar vor Aufträgen.'],
    schlecht: ['Ich hätte Geld für ein Werk. Es fehlt nur das Werk.', '{im} wird viel geredet und wenig hergestellt.', 'Mein Erspartes liegt unter der Matratze, weil es hier nichts zu gründen gibt.'],
  },
  werkstoff: { schlecht: ['Die Maschinen stehen. Es fehlt {ware}. Wir polieren sie jetzt täglich.', 'Ohne {ware} ist mein Betrieb ein sehr teures Dach.', 'Wir warten auf {ware}. Die Karten sind schon ganz abgegriffen.'] },
  rauch: { schlecht: ['Die Wäsche wird draußen grauer als vorher.', 'Mein Husten hat inzwischen einen eigenen Rhythmus.', 'Bei Westwind sehe ich das Haus gegenüber nur noch aus Erinnerung.'] },
  strom: { schlecht: ['Gestern wieder Kerzen. Romantisch war das nur beim ersten Mal.', 'Das Licht ging aus, als der Zahnarzt bohrte.', 'Das Radio schweigt immer genau vor dem Tor.'] },
  wachstum: { gut: ['Es geht voran. Mein Steuerberater lächelt, das macht mir fast Angst.', 'Mehr Aufträge als im letzten Jahr. Ich habe einen zweiten Bleistift gekauft.'], schlecht: ['Das Geschäft tritt auf der Stelle. Die Stelle ist schon ganz ausgetreten.', 'Stillstand ist Rückschritt, sagte mein Vater. Er hatte immerhin Kundschaft.'] },
  streik: { schlecht: ['Am Tor stehen die Leute mit Plakaten und in der Halle die Maschinen.', 'Der Streik kostet mich jeden Tag eine Woche.'] },
  unbezahlt: { schlecht: ['Das Gesetz steht im Blatt, nur das Geld dazu ist nie angekommen.', 'Beschlossen habt ihr viel. Bezahlt habt ihr davon wenig.'] },
  gesetz: {
    gut: ['Beim Gesetz „{name}“ habt ihr euch ausnahmsweise etwas gedacht.', '„{name}“, so heißt das Gesetz. Ich finde es richtig, und das sage ich selten.', 'Ich habe das Gesetz „{name}“ gelesen. Bis zum Ende! Es ist gut.'],
    schlecht: ['Das Gesetz „{name}“ hat jemand geschrieben, der noch nie gearbeitet hat.', 'Beim Stichwort „{name}“ wird am Stammtisch laut geredet. Nicht freundlich.', 'Wer sich „{name}“ ausgedacht hat, darf gern einmal bei mir vorbeikommen.'],
  },
  ereignis: {
    gut: ['„{name}“, darüber redet hier jeder, und zwar gut.', 'Ich sage nur: „{name}“. Das vergesse ich dir nicht.', 'Seit „{name}“ grüßt sogar mein Nachbar wieder, wenn dein Name fällt.'],
    schlecht: ['„{name}“, das nimmt man dir hier übel.', 'Frag mich nicht nach dem Wetter. Frag mich nach „{name}“.', 'Über „{name}“ rede ich nur, wenn die Kinder im Bett sind.'],
  },
  innenstadt: { gut: ['Am Markt bleibe ich jetzt wieder stehen.', 'Der Platz gefällt mir. Das sage ich selten.', 'Meine Schwiegermutter findet die Innenstadt schön. Ich auch. Das gab es noch nie.'] },
  gegenseite: { schlecht: ['Auf dem Marktplatz wurde über dich geredet. Ich habe zweimal genickt, einmal davon aus Höflichkeit.', 'Was die Gegenseite sagt, stimmt nicht immer. Diesmal habe ich nachgezählt.', 'Bei der Kundgebung gab es Wurst und ein gutes Argument. Die Wurst war schneller weg.'] },
  werk: {
    gut: ['Man sieht es schon von Weitem, und ich sage jedem, dass ich das Fundament kenne.', '„{name}“, das bleibt stehen, wenn wir alle längst weg sind.', 'Sonntags gehen wir jetzt zum großen Werk. Es kostet nichts und ist jedes Mal da.'],
    schlecht: ['Mein bester Acker ist jetzt eine Zufahrt. Man hat sich sehr freundlich bedankt.', '„{name}“, sagen sie. Ich sage: Staub in der Milch.'],
  },
  krieg: { schlecht: ['Mein Bruder ist im Zwischenland. Seit drei Wochen kam kein Brief.', 'Kann das nicht jemand beenden?'] },
  nachkrieg: { gut: ['Es ist wieder still im Osten. Das höre ich am liebsten.'], schlecht: ['Mein Nachbar ist zurück. Er sagt nicht viel.', 'Wofür war das nun gut?'] },
  muede: { schlecht: ['Ich habe nichts gegen dich. Ich kenne nur schon alles.', 'Dein Bild hängt so lange im Amt, dass die Tapete dahinter noch neu ist.', 'Man gewöhnt sich an alles. Das ist ja das Schlimme.'] },
};

/** So viele der stärksten Gründe kommen für eine Meinung in Frage */
export const BUERGERREGEL = { gruende: 4, ab: 0.8, kinder: [2, 5] as const, /** Jahre alt, und wenn noch jemand auf die Hochzeit wartet oder bei den Eltern wohnt */ alter: [24, 69] as const, jung: [20, 33] as const, ohneMeinung: ['Ich kann nicht klagen. Ich könnte schon, aber mir fällt gerade nichts ein.', 'Es geht seinen Gang. Mehr sage ich ohne Kaffee nicht.', 'Früher war alles anders. Vieles zum Glück.'] as const };
