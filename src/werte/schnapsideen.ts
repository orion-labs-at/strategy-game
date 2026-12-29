import type { Ereignisart, Folgen } from './ereignisse';

/* Was dem Kabinett nach Feierabend einfällt. Du erlässt es selbst, es wirkt wirklich, und nach einigen Monaten hat es ein Nachspiel. */

export interface Schnapswerte {
  gruppe: Schnapsgruppe;
  titel: string;
  text: string;
  /** Was die Zeitung daraus macht */
  schlagzeile: string;
  /** Ein Satz der Beraterin. Sie rät nie dazu. */
  rat: string;
  /** Ohne Nachspiel, das steht unten */
  folgen: Omit<Folgen, 'danach'>;
  /** Monate bis zum Nachspiel, oder der Kalendermonat, Januar = 0. Dann läuft auch `laufend` bis dahin. */
  nach: { monate: number } | { im: number };
  /** Was daraus werden kann. Das Erste gilt, bis `nachspielart` in logik/schnapsideen.ts es besser weiß. */
  nachspiele: readonly Ereignisart[];
  /** Wovon das Nachspiel abhängt. Steht vorher auf der Karte. */
  bedingung?: string;
  /** Nur in diesen Kalendermonaten, und was sonst als Grund dasteht */
  monate?: { gehen: readonly number[]; sonst: string };
}

export const SCHNAPSGRUPPEN = { lustig: 'Lustig', verrueckt: 'Verrückt' } as const;
export type Schnapsgruppe = keyof typeof SCHNAPSGRUPPEN;

export const SCHNAPSREGEL = {
  /** Frühester Monat der Partie, damit der Einstieg ruhig bleibt */
  ab: 3,
  /** So viele Monate ist Ruhe, nachdem ein Nachspiel beantwortet ist */
  ruhe: 2,
};

/** Neue kommen ans Ende. Der Spielstand merkt sich den Namen. */
export const SCHNAPSIDEEN = {
  bierpreis: {
    gruppe: 'lustig', titel: 'Bierpreisbremse', text: 'Die Halbe kostet ab sofort höchstens 40 Pfennig. Den Rest zahlt der Staat, und die Gerste bringt er auch gleich mit.',
    schlagzeile: 'Die Halbe für 40 Pfennig: Das Land hebt das Glas',
    rat: 'Der Staat wird also Wirt. Dann muss er abends auch die Stühle hochstellen.',
    folgen: { vorrat: { getreide: -8 }, stimmung: { arbeiter: 6, bauern: -1, unternehmer: -7 }, laufend: { geld: -5, monate: 5 } }, nach: { monate: 5 }, nachspiele: ['duennbier'],
  },
  mittagsschlaf: {
    gruppe: 'lustig', titel: 'Amtlicher Mittagsschlaf', text: 'Von eins bis zwei ruht das Land. Wer in dieser Zeit hämmert, bekommt Besuch von einem sehr leisen Beamten.',
    schlagzeile: 'Pst! Von eins bis zwei schläft das Land',
    rat: 'In den oberen Stockwerken ändert sich dadurch weniger, als man denkt.',
    folgen: { stimmung: { arbeiter: 5, bauern: 1, unternehmer: -7 }, tempo: { mehr: -0.04, monate: 4 } }, nach: { monate: 4 }, nachspiele: ['dreiUhr'],
  },
  launesteuer: {
    gruppe: 'lustig', titel: 'Steuer auf schlechte Laune', text: 'Wer morgens mürrisch schaut, zahlt zehn Pfennig. Die Prüfer stehen an der Straßenbahn.',
    schlagzeile: 'Zehn Pfennig für ein langes Gesicht',
    rat: 'Ich habe vorsorglich für das ganze Jahr bezahlt.',
    folgen: { stimmung: { arbeiter: -2, bauern: -3, unternehmer: -1 }, laufend: { geld: 7, monate: 4 } }, nach: { monate: 4 }, nachspiele: ['dauergrinsen'],
  },
  gartenzwerge: {
    gruppe: 'lustig', titel: 'Gartenzwerg-Offensive', text: 'Hunderttausend Zwerge aus heimischem Stein für die Vorgärten der Welt. Die Zipfelmütze ist genormt.',
    schlagzeile: 'Rote Mützen für die Welt: Der Zwerg geht in den Export',
    rat: 'Über die Länge der Mütze wurde elf Stunden beraten. Ich war dabei.',
    folgen: { geld: -34, vorrat: { stein: -8 }, stimmung: { arbeiter: 1, bauern: -1, unternehmer: 2 }, laufend: { geld: 7, monate: 6, ab: 1 } }, nach: { monate: 5 }, nachspiele: ['riesenzwerg'],
  },
  bratwurst: {
    gruppe: 'lustig', titel: 'Die Bratwurst wird Staatsgericht', text: 'Bei jedem Staatsempfang gibt es ab sofort Bratwurst. Zur Einführung grillt die Regierung auf allen Marktplätzen.',
    schlagzeile: 'Es geht um die Wurst, und zwar amtlich',
    rat: 'Der Botschafter hat nach Besteck gefragt. Ich habe ihm eine Serviette gegeben.',
    folgen: { vorrat: { nahrung: -20, vieh: -3 }, stimmung: { arbeiter: 1, bauern: 3, unternehmer: 1 } }, nach: { monate: 4 }, nachspiele: ['senfstreit'],
  },
  kuh: {
    gruppe: 'lustig', titel: 'Eine Kuh wird Ministerin', text: 'Kuh Liesel übernimmt das Landwirtschaftsministerium. Sie kennt das Fach von Grund auf und nimmt keine Geschenke an, außer Heu.',
    schlagzeile: 'Liesel vereidigt: Die Formel sprach sie laut und deutlich',
    rat: 'Sie ist die Erste im Kabinett, die mich ausreden lässt.',
    folgen: { geld: -12, stimmung: { arbeiter: 1, bauern: 9, unternehmer: -8 } }, nach: { monate: 4 }, nachspiele: ['haushaltGefressen'],
  },
  montag: {
    gruppe: 'verrueckt', titel: 'Der Montag wird abgeschafft', text: 'Auf Sonntag folgt ab sofort Dienstag. Die Kalender werden von Hand berichtigt.',
    schlagzeile: 'Nie wieder Montag!',
    rat: 'Montags kommt die Post. Das muss dann bitte jemand anders dem Briefträger sagen.',
    folgen: { stimmung: { arbeiter: 8, bauern: -2, unternehmer: -11 }, tempo: { mehr: -0.06, monate: 4 } }, nach: { monate: 4 }, nachspiele: ['neuerMontag'],
  },
  mond: {
    gruppe: 'verrueckt', titel: 'Auf zum Mond', text: 'Eine Rakete aus Schrott, vier Blechtonnen und sehr viel Zuversicht. Gebaut wird auf einer Wiese bei Köln.',
    schlagzeile: 'Zum Mond und zurück, am besten in dieser Reihenfolge',
    rat: 'Ich habe nach dem Rückflug gefragt. Der Ingenieur hat Kaffee geholt.',
    folgen: { geld: -60, vorrat: { stahl: -8 }, stimmung: { arbeiter: 3, bauern: -4, unternehmer: 1 } }, nach: { monate: 5 }, nachspiele: ['rheinlandung', 'mondflug'],
    bedingung: 'Gilt beim Start das Gesetz „neue Schulen für alle“, fliegt sie wirklich. Sonst landet sie im Rhein.',
  },
  tunnel: {
    gruppe: 'verrueckt', titel: 'Tunnel nach Australien', text: 'Los geht es in Hamburg, dann immer geradeaus. Wer gräbt, hat Arbeit, und wer ankommt, hat Urlaub.',
    schlagzeile: 'Spatenstich in Hamburg: Nächster Halt Australien',
    rat: 'Ich wollte nur wissen, ab wann man nach oben gräbt. Es wurde still.',
    folgen: { geld: -40, vorrat: { holz: -12 }, stimmung: { arbeiter: 5, bauern: -2, unternehmer: -4 } }, nach: { monate: 5 }, nachspiele: ['buxtehude'],
  },
  wetter: {
    gruppe: 'verrueckt', titel: 'Ministerium für schönes Wetter', text: 'Zwölf Beamte, ein Barometer und ein Dienstschirm. Sonne gibt es ab sofort auf Antrag.',
    schlagzeile: 'Sonne nur noch auf Antrag, Regen nur mit Stempel',
    rat: 'Der neue Minister hat einen Schirm mitgebracht. Mehr möchte ich dazu nicht sagen.',
    folgen: { stimmung: { arbeiter: -1, bauern: 6, unternehmer: -3 }, laufend: { geld: -4, monate: 8 } }, nach: { im: 8 }, nachspiele: ['bilderbuchsommer', 'regenmacher', 'suendenbock'],
    bedingung: 'Es kommt auf den Sommer an: Ein schöner, ein trockener und ein verregneter gehen verschieden aus.',
    monate: { gehen: [0, 1, 2, 3, 4], sonst: 'Dieser Sommer ist nicht mehr zu retten. Das geht nur von Januar bis Mai.' },
  },
} as const satisfies Record<string, Schnapswerte>;
export type Schnapsidee = keyof typeof SCHNAPSIDEEN;
export const SCHNAPSLISTE = Object.keys(SCHNAPSIDEEN) as Schnapsidee[];
export const schnapswerte = (x: Schnapsidee): Schnapswerte => SCHNAPSIDEEN[x];
/** Zu welcher Idee dieses Nachspiel gehört. null bei jedem anderen Ereignis */
export const ideeZu = (art: Ereignisart): Schnapsidee | null => SCHNAPSLISTE.find(x => schnapswerte(x).nachspiele.includes(art)) ?? null;

/** Was die Karte zeigt: wo etwas steht und mit welcher Antwort im Nachspiel sich etwas ändert (Nummer in `wahlen`) */
export const SCHNAPSBILDER = {
  startplatz: 'Köln', /** Solange die Bierpreisbremse läuft, steht bei diesen Städten ein Festzelt. */ biergaerten: ['Köln', 'München', 'Hamburg'],
  zwergWeg: 2, rathausHoeher: 1, geborgen: 1, ausflug: 2, nochEine: 2,
  /** So viele Monate nach dem Start wird das leere Gerüst abgebaut. */
  geruestBleibt: 2,
} as const;

/** Was unter der Maus steht. Auf diesen Feldern darf gebaut werden, dann weicht das Bild aus. */
export const SCHNAPSORTE = {
  startplatz: { name: 'Startplatz der Mondrakete', text: 'Hier wird noch genietet. Das Feld bleibt zum Bauen frei.' },
  rampe: { name: 'Leerer Startplatz', text: 'Es riecht noch nach Aufbruch.' },
  zweite: { name: 'Die zweite Rakete', text: 'Mit Fenster und Vorhang. Ein Starttermin fehlt noch.' },
  spitze: { name: 'Spitze der Mondrakete', text: 'Der Mond war es nicht, aber nass ist es auch hier.' },
  biergarten: { name: 'Biergarten', text: 'Die Halbe für 40 Pfennig, und alle bleiben noch auf eine.' },
  zwerg: { name: 'Der große Zwerg', text: 'Er steht neben dem Rathaus und grüßt nicht zuerst.' },
} as const;
export type Schnapsort = keyof typeof SCHNAPSORTE;
export type Schauplatz = 'rakete' | 'zwerg' | 'biergarten';
/** Nachspiele, zu denen es auf der Karte etwas zu sehen gibt */
export const SCHAUPLATZ: Partial<Record<Ereignisart, Schauplatz>> = { rheinlandung: 'rakete', mondflug: 'rakete', riesenzwerg: 'zwerg', duennbier: 'biergarten' };
