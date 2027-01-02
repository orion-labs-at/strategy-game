/* Alle Sätze zum Streit um die Depots im Wald und zu dem, was ein Krieg im Land hinterlässt. Der Feldzug selbst spricht in `feldzugtexte.ts`.
   Alle duzen, nur Halmstätt siezt. {datum} ist Monat und Jahr, {g} der General, {m} wer im Kabinett für Inneres sitzt. Zahlen kommen immer aus `krieg.ts`. */

/** Meldung und Chronik, in einem Satz */
export const STREITTEXTE = {
  beginn: 'Halmstätt gibt die Depots im Wald nicht heraus. Er nimmt jetzt Zoll.',
  mobil: 'Halmstätt macht mobil. In Rauhenfels fahren jede Nacht Laster ein.',
  reserve: 'Die Reservisten sind einberufen.',
  ultimatum: 'Halmstätt stellt ein Ultimatum.',
  krieg: 'Das Ultimatum ist abgelehnt. Im Zwischenland ist Krieg.',
  uebergabe: 'Halmstätt gibt die Depots heraus. Kein Schuss ist gefallen.',
  zollvertrag: 'Der Zollvertrag mit Halmstätt ist unterschrieben. Der Streit ruht.',
  gekauft: 'Halmstätt hat genug Zoll bekommen und lässt alle durch. Die Depots behält er.',
  einigung: 'Du hast dich mit Halmstätt geeinigt. Der Zoll fällt weg, die Depots behält er.',
  vorbei: 'Über die Depots verhandelt jetzt jemand anderes.',
  frieden: 'Im Zwischenland wird nicht mehr geschossen.',
  heimkehr: 'Die letzten Verwundeten sind daheim. Viele von ihnen suchen jetzt eine Wohnung.',
  ruinen: ['In {o} ist ein Haus zerstört.', 'In {o} sind {n} Häuser zerstört.'],
  /** Auskunft an einem Haus im Kampfgebiet */
  still: 'Hier wird gekämpft. Das Haus steht still.',
} as const;

/** Gründe der Stimmung. `reserve` und `vertrag` klingen ab, die anderen gelten, solange sie gelten. */
export const STREITGRUENDE = {
  krieg: 'Es ist Krieg', reserve: 'Reservisten einberufen', vertrag: 'Nachgegeben im Streit um die Depots',
  sieg: 'Der Krieg ist gewonnen', teilerfolg: 'Der Krieg ist vorbei und hat etwas gebracht', waffenstillstand: 'Es wird nicht mehr geschossen', niederlage: 'Der Krieg ist verloren',
  uebergabe: 'Die Depots sind zurück, ohne einen Schuss', zollvertrag: 'Im Zwischenland ist Ruhe', einigung: 'Der Zoll im Wald ist weg',
} as const;

/** Ständige Karte links oben und der Zettel dahinter */
export const STREITKARTE = {
  name: 'Zwischenland', titel: 'Streit im Zwischenland', kurs: 'Dein Kurs: {kurs}', ruft: 'Hier wartet eine Frage.', klein: 'Kleiner', gross: 'Größer',
  stufen: { ruhe: 'Ruhig', spannung: 'Gespannt', mobil: 'Er macht mobil', ultimatum: 'Ultimatum' },
  /** Balken: links die Ruhe, rechts der Krieg, der Strich bei `mobil` */
  groll: 'Sein Groll: {n} von 100', krieg: 'Krieg', marke: 'Ab {n} macht er mobil, wenn du forderst.',
  ist: { ruhe: 'Halmstätt nimmt Zoll. Sonst ist es still.', spannung: 'Laster warten stundenlang an der Schranke.', mobil: 'Er ruft seine Leute zusammen.', ultimatum: 'Er hat dir eine Frist gesetzt.' },
  /** Was als Nächstes kommt, wenn alles so bleibt */
  kommt: {
    einigung: 'Solange du redest, schießt niemand. Im {datum} einigt ihr euch.', gekauft: 'Zahlst du weiter, ist der Streit im {datum} vorbei.', mobil: 'Forderst du weiter, macht er im {datum} mobil.', warten: 'Er wartet ab. Noch hast du keine Division.',
    wahl: 'Vor der Wahl fängt er nichts an. Er will wissen, wer danach regiert.', ultimatum: 'Im {datum} stellt er ein Ultimatum.', uebergabe: 'Du bist klar stärker. Im {datum} gibt er nach.', krieg: 'Ohne Unterschrift ist im {datum} Krieg.',
  },
  staerke: 'Wir haben {a} Verbände, er {b}. Mehr als {c} bringt er nicht zusammen.', staerkeVoll: 'Wir haben {a} Verbände, er {b}.', staerkeNull: 'Wir haben noch keine Division, er hat {b} Verbände. Mehr als {c} bringt er nicht zusammen.', uebermacht: 'Gegen {n} Verbände schießt er nicht, dann gibt er nach. Eine Division bringt {d}, Reservisten {r}.',
  gruende: { fordern: 'Du forderst', reden: 'Du redest', zahlen: 'Du zahlst', division: 'Eine neue Division' },
  gilt: 'Gilt jetzt', wechsel: 'Ein neuer Kurs gilt ab dem nächsten Monat.', zuSpaet: 'Seine Leute sind schon gerufen. Ein neuer Kurs hält das nicht mehr auf.', zeigen: 'Auf der Karte zeigen',
  /** Halmstätt, je Stufe. Er siezt. */
  er: {
    ruhe: 'Ich habe die Schlüssel, weil sonst keiner da war. So einfach ist das.', spannung: 'Wissen Sie, wie viele Menschen hier vom Zoll leben? Ich schon. Ich bezahle sie.',
    mobil: 'Ihre Divisionen üben eine Tagesreise vor meiner Schranke. Was täten Sie an meiner Stelle?', ultimatum: 'Ich will kein Land und keinen Ruhm. Ich will, dass Ihre Soldaten wegbleiben.',
  },
} as const;

/** Die drei Kurse, auf Blatt 1 und auf dem Zettel gleich. `folge` bei „Fordern“ hängt davon ab, was dann kommt. */
export const KURSTEXTE = {
  reden: { name: 'Reden', folge: 'Kostet {geld} Geld im Monat bis {datum}. Dann einigt ihr euch: Der Zoll fällt weg, die Depots behält er.' },
  zahlen: { name: 'Zahlen', folge: 'Kostet {geld} Geld im Monat bis {datum}. Dann lässt er alle durch, die Depots behält er.' },
  fordern: {
    name: 'Fordern',
    folge: {
      schwach: 'Kostet kein Geld. Im {datum} macht er mobil. Danach heißt es nachgeben oder Krieg.',
      stark: 'Kostet kein Geld. Im {datum} macht er mobil. Mit Reservisten seid ihr dann {n}, und er gibt nach.',
      wahl: 'Kostet kein Geld. Vor der Wahl fängt er nichts an.', warten: 'Kostet kein Geld. Ohne Division nimmt er dich nicht ernst.',
    },
  },
} as const;

/** Die drei Blätter vor dem Krieg */
export const STREITBLATT = {
  erfunden: 'Erfundener Streit', spaeter: 'Später', raet: '{g} rät dazu.', steht: 'Die Uhr steht so lange.', wartet: 'Die Uhr steht, bis du antwortest.',
  zwischenland: {
    kopf: 'Das Zwischenland', text: 'Im Wald hinter Regensburg liegen Waffen. Wem gehören sie?',
    lage: 'Die Westmächte überlassen unserer Armee die alten Depots. Severin Halmstätt bewacht sie seit 1945 und gibt sie nicht her. Wer durch den Wald will, zahlt ihm jetzt Zoll.',
    er: 'Mit diesen Waffen hat seit 1945 niemand geschossen. Dafür habe ich gesorgt. Und nun soll ich sie Soldaten geben?',
    meinung: 'General {g} würde fordern. {m} würde reden.', laeuft: 'Ohne Antwort wird geredet. Den Kurs kannst du später ändern.',
  },
  mobil: {
    kopf: 'Er macht mobil', text: 'In Rauhenfels fahren jede Nacht Laster ein.',
    lage: 'Halmstätt sagt, es sei Inventur. Unsere Leute zählen {b} Verbände und jeden Monat einen mehr, bis es {c} sind. Im {datum} stellt er ein Ultimatum.',
    er: 'Ihre Divisionen üben eine Tagesreise vor meiner Schranke. Was täten Sie an meiner Stelle?',
    wahl: {
      reserve: ['Reservisten einberufen', 'Kostet {geld} Geld und {n} Punkte bei allen. Kommt es zum Krieg, seid ihr {a} gegen {c}.'],
      reserveStark: ['Reservisten einberufen', 'Kostet {geld} Geld und {n} Punkte bei allen. Dann seid ihr {a} gegen {c}, und er gibt nach.'],
      beobachten: ['Nur beobachten', 'Kostet nichts. Kommt es zum Krieg, seid ihr {a} gegen {c}.'],
      nachgeben: ['Nachgeben', 'Ein Zollvertrag. Er kostet {geld} Geld im Monat, zwei Jahre lang, und {n} Punkte bei allen. Die Depots behält er.'],
    },
    laeuft: 'Ohne Antwort holt {g} Reservisten, wenn Geld da ist.',
  },
  ultimatum: {
    kopf: 'Ultimatum bis {datum}', text: 'Halmstätt verlangt vier Jahre Zoll und eine Entschuldigung.',
    lage: 'Sonst sperrt er die Donau und die Straßen nach Osten. Wir haben {a} Verbände, er {b}. {g} rechnet mit einem halben Jahr Krieg, eher mehr. Das kostet {geld} Geld im Monat und viele Leben.',
    /** Nur, wenn es eng ist */
    duenn: 'Nur {z} von 100 stehen hinter dir.',
    er: 'Ich will kein Land und keinen Ruhm. Ich will, dass Ihre Soldaten wegbleiben. Unterschreiben Sie, und es bleibt still.',
    wahl: {
      vertrag: ['Unterschreiben', 'Kein Krieg. Kostet {geld} Geld im Monat, vier Jahre lang, und {n} Punkte bei allen.'],
      ablehnen: ['Ablehnen', 'Das heißt Krieg. Er kostet {k} Punkte bei allen, in Bayern {kb}, solange geschossen wird. Wer verliert, zahlt danach vier Jahre lang.'],
      /** In letzter Minute kam noch eine Division dazu. */
      ablehnenStark: ['Ablehnen', 'Ihr seid inzwischen {a} gegen {b}. Das wagt er nicht. Er gibt nach.'],
    },
  },
  /** Steht im Kriegsrat vor der Frage nach dem Plan */
  kriegsrat: 'Du hast abgelehnt. Halmstätt sperrt die Donau, seine Leute gehen über die Linie.',
} as const;

/** Warum etwas im Streit gerade nicht geht */
export const STREITNEIN = { vorbei: 'Darüber wird gerade nicht geredet.', kurs: 'Diesen Kurs gibt es nicht.', schonDa: 'Die Reservisten sind schon da.', antwort: 'Diese Antwort gibt es nicht.' } as const;

/** Zeile auf dem Blatt Haushalt und was die Zeitleiste ankündigt: Titel und Satz */
export const STREITZEILE = { titel: 'Zwischenland', stand: '{stufe}. Dein Kurs: {kurs}. Er kostet {geld} Geld im Monat.', umsonst: '{stufe}. Dein Kurs: {kurs}. Er kostet kein Geld.', mobil: '{stufe}.', vertrag: 'Der Zollvertrag kostet {geld} Geld im Monat, bis {datum}.', er: 'Halmstätt zahlt dir {geld} Geld im Monat, bis {datum}.', kasse: 'Die Kriegskasse nimmt {geld} Geld im Monat. Den Rest und die Waffen stellen die Westmächte.', knopf: 'Kurs ansehen' } as const;
export const STREITTERMINE = {
  mobil: ['Er macht mobil', 'Wenn du weiter forderst.'], ultimatum: ['Ultimatum', 'Dann sind seine Leute da.'], uebergabe: ['Er gibt nach', 'Wenn du so stark bleibst.'], gekauft: ['Der Streit ist vorbei', 'Wenn du weiter zahlst.'], einigung: ['Ihr einigt euch', 'Wenn du weiter redest.'],
  vertrag: ['Zollvertrag endet', 'Danach zahlst du nichts mehr.'], seins: ['Halmstätts letzte Rate', 'Danach zahlt er nichts mehr.'], verwundete: ['Verwundete kommen heim', '{n} Soldaten sind dann wieder gesund.'], gedenken: ['Ein Jahr danach', 'Am Stein bei Dreiwasser.'],
  armee: ['Die Westmächte fragen', 'Es geht um eine eigene Armee. Du kannst auch vorher antworten.'],
} as const;

/** Die Beraterin meldet sich dazu genau einmal: wenn Fordern ohne Krieg ausgehen kann. */
export const STREITRAT = { titel: 'Jetzt kannst du fordern', text: 'Bis sein Ultimatum kommt, hast du {a} Verbände. Mit Reservisten sind es {n}, und er hat nur {c}. Dann gibt er nach, ohne einen Schuss.', knopf: 'Kurs ansehen' } as const;

/** Blasen im Kabinett, höchstens eine je Moment. Ernst, ohne Witz. */
export const STREITSTIMMEN = {
  reuschling: { spannung: 'An der Schranke gilt gerade kein Recht, nur Halmstätt. Schau dir das bitte an.' },
  luettjohann: { spannung: 'Da stehen dreißig Laster, und keiner hupt mehr. Das ist kein gutes Zeichen.' },
  wershoven: { spannung: 'In den Wirtschaften reden sie nur noch vom Wald. Kümmere dich drum.' },
  vahrenkamp: { heim: 'Die Verwundeten sind daheim. Viele brauchen eine Wohnung, das zählt ab heute zuerst.' },
  brosig: { heim: 'Viele Heimkehrer suchen eine Wohnung. Das dauert. Schaffen wir.' },
  rieblinger: { heim: 'Viele Heimkehrer suchen ein Dach. Arbeit habe ich. Ich frage keinen, was er gesehen hat.' },
  knopf: 'Ansehen', weg: 'Gut',
} as const;

/** Halmstätt, wenn alles vorbei ist. Erst schreibt er dir, knapp ein Jahr darauf fragt ihn die Zeitung. Beides je Ausgang, `gekauft` heißt: Zoll bezahlt, kein Vertrag. Er siezt. */
export const NACHSPIEL = {
  kopf: 'Brief aus dem Waagehaus', von: 'Severin Halmstätt', chronik: 'Halmstätt schreibt: „{text}“', hin: 'Auf der Karte ansehen', weg: 'Brief weglegen',
  brief: {
    sieg: 'Sie haben gewonnen, und ich habe unterschrieben. Das Waagehaus steht noch. Bei Tag wiege ich Getreide, abends schreibe ich Namen auf, Ihre und unsere.',
    teilerfolg: 'Wir haben beide nicht bekommen, was wir wollten. Vielleicht hält es deshalb. Gestern fuhr der erste Bus nach Dreiwasser. Ich habe die Schranke selbst gehoben.',
    waffenstillstand: 'Es ist still, mehr nicht. Nachts horche ich noch auf Motoren. Aber die Bauern pflügen wieder, auf beiden Seiten. Lassen Sie uns wenigstens das nicht stören.',
    niederlage: 'Man gratuliert mir hier. Ich habe die Listen gelesen, auch Ihre, und mir ist nicht danach. Ihr Geld geht an die Familien, die jemanden verloren haben.',
    uebergabe: 'Die Schlüssel liegen jetzt bei Ihnen. Seit 1945 hatte ich sie nachts neben dem Bett. Ich schlafe besser, und ich hoffe, Sie auch.',
    zollvertrag: 'Ihr Geld kommt pünktlich. Wir haben davon die Brücke bei Dreiwasser geflickt. Ich weiß, dass man Sie dafür schilt. Bei uns lebt deshalb noch jeder.',
    gekauft: 'Sie haben gezahlt, bis es reichte, und ich lasse alle durch. Gestern fragte mich ein Fahrer, wozu hier überhaupt eine Schranke steht. Das war ein guter Tag.',
    einigung: 'Es hat lange gedauert, und keiner ist vom Tisch aufgestanden. Die Schranke ist offen. Der Stuhl, auf dem Ihr Mann saß, steht noch da. Kommen Sie einmal vorbei.',
  },
  /** {wort} in der Zeitung */
  wort: {
    sieg: 'Wer hier durchfährt, grüßt. Mehr Zoll brauche ich nicht.', teilerfolg: 'Ein Teil gehört jetzt Ihnen, ein Teil uns. Der Regen fällt auf beides.', waffenstillstand: 'Da drüben steht noch ein Posten. Er ist neunzehn und pflanzt Bohnen.',
    niederlage: 'Gewonnen, sagen sie. Ich gehe jeden Morgen am Stein vorbei.', uebergabe: 'Ich habe keine Schlüssel mehr. Seitdem klopfen die Leute.', zollvertrag: 'Ich nehme, was im Vertrag steht. Keinen Pfennig mehr.',
    gekauft: 'Die Depots sind zu, und die Straße ist offen. So herum gefällt es mir.', einigung: 'Wir haben geredet, bis keiner mehr wusste, wozu man schießen soll.',
  },
} as const;

/** Der Stein bei Dreiwasser. Die drei Zahlen stehen gleich groß untereinander. */
export const MAHNMAL = {
  titel: 'Der Stein am Fluss', inschrift: 'Den Toten des Krieges im Zwischenland.', seit: 'Aufgestellt im {datum}.',
  zahlen: ['Soldaten von uns', 'Soldaten von drüben', 'Menschen, die nur hier wohnten'], text: 'Er steht dort, wo die drei Flüsse zusammenkommen. Jemand hat Blumen hingelegt.', zu: 'Weitergehen',
} as const;
