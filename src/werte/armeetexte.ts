/** Das Blatt zur Armeefrage, die Zeile im Haushalt und die Auskunft am Feld bei Bremen. Ernst und ohne Witz. Zahlen und Stimmen stehen in amtszeit.ts. */

export const ARMEEBLATT = {
  dafuer: 'Dafür', dagegen: 'Dagegen', antwort: 'Deine Antwort', /** In schmalen Fenstern liegen beide Seiten untereinander. */ unten: 'Die Antworten stehen weiter unten auf dem Blatt.',
  westen: 'Die Westmächte', stand: ['Sie sind noch nicht überzeugt: {n} von 100, nötig sind {noetig}.', 'Sie sind überzeugt: {n} von 100, nötig sind {noetig}.'], anfang: 'Ausgangslage', marke: '{n} nötig',
  waehle: 'Wähl eine Antwort', nimm: 'Ich antworte: {antwort}', weglegen: 'Brief weglegen', zurueck: 'Es bleibt, wie es ist',
  uhr: 'Die Uhr steht so lange.', frist: 'Ohne Antwort gilt {antwort}.',
  /** Ein Ja, nachdem schon geantwortet ist. Das Blatt ist dasselbe, geschrieben hat niemand. */
  nachtrag: { titel: 'Doch eine eigene Armee?', neu: 'Eine eigene Armee?', frueh: 'Noch hat niemand gefragt. Die Westmächte hören dir aber zu, wenn du es selbst vorschlägst.', spaeter: 'Im {datum} hast du die Antwort offen gelassen. Die Westmächte fragen kein zweites Mal, aber die Tür steht noch auf.', nein: 'Im {datum} hast du Nein gesagt, und viele haben aufgeatmet. Wer jetzt Ja sagt, muss es ihnen erklären.' },
  /** Folge eines Ja. Der Streit soll niemanden überraschen. */
  streit: 'im Wald hinter Regensburg sitzt Halmstätt auf alten Waffendepots, mit einer Armee wird daraus ein Streit, und wenn du es darauf anlegst, ein Krieg',
  /** Was „Später“ offen lässt */
  offen: 'ein Ja geht auch danach noch, im Büro auf dem Blatt Haushalt',
};

export const ARMEEZEILE = {
  titel: 'Eigene Armee', keine: 'Es gibt keine.', gefragt: 'Die Westmächte fragen danach. Das Schreiben liegt auf deinem Tisch.', geht: 'Bedingungen und Folgen stehen auf dem Blatt.', aufschlagen: 'Schreiben aufschlagen', aufstellen: 'Armee aufstellen',
  divisionen: ['Noch keine Division', '1 Division', '{n} Divisionen'], monat: '{wie}, kostet {kostet} und bringt {bringt} Geld im Monat.', ohne: '{wie}, kostet im Monat noch nichts.',
  aufbau: {
    laeuft: 'Die {n}. von {soll} kommt im {datum} und kostet {geld} Geld und {stahl} Stahl.', wartet: 'Die {n}. von {soll} wartet. {was}', ruht: 'Der Aufbau ruht. Die {n}. von {soll} kommt erst, wenn es weitergeht.',
    krieg: 'Solange geschossen wird, kommt keine dazu.', fertig: 'Der Aufbau ist abgeschlossen.', schluss: 'Mehr werden es nicht.',
  },
  anhalten: 'Anhalten', weiter: 'Weiter aufbauen', angehalten: 'Der Aufbau der Armee ruht. Was steht, kostet und bringt weiter.', weitergeht: 'Der Aufbau der Armee geht weiter.',
};

export const ARMEEFELD = {
  pfloecke: { titel: 'Ein vermessenes Feld', text: 'Vier Pflöcke, eine Schnur und niemand, der etwas dazu sagt. Die Westmächte haben vorgesorgt.' },
  sportplatz: { titel: 'Der Sportplatz bei {stadt}', text: 'Vermessen war das Feld für eine Kaserne. Nach deinem Nein spielt hier der Turnverein.' },
  kaserne: { titel: 'Die Kaserne bei {stadt}', bau: 'Hier entstehen Unterkünfte für die erste Division.', ruht: 'Die Baustelle ruht, solange der Aufbau ruht.', rohbau: 'Der Rohbau steht. Gebraucht wird er nicht.', text: 'Drei Häuser, ein Hof, eine Schranke, eine Fahne. Morgens um sechs geht das Licht an.' },
  von: '{n} von {soll} Divisionen', haushalt: 'Zum Haushalt',
};
