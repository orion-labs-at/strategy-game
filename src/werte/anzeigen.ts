import type { Partei } from './politik';
import type { Blatt } from './presse';
import type { Moment } from './scherz';

/** Was über einer Anzeige steht. Firmen nennen sich selbst. */
export const RUBRIKEN = { firma: 'Anzeige', klein: 'Kleinanzeige', presse: 'In eigener Sache', verein: 'Aus den Vereinen', welt: 'Aus aller Welt' } as const;
export type Rubrik = keyof typeof RUBRIKEN;

/** `wann` sagt, worauf die Zeile wartet. `nach` nennt die Anzeige, die in einem früheren Monat gedruckt sein muss, `blatt` die Zeitung, in die sie gehört. */
export interface Anzeigenwerte { rubrik: Rubrik; /** Firma, Ware und Ort */ von?: string; text: string; wann?: Moment; nach?: string; blatt?: Blatt }

const UNGEFAEHR = 'Die Ungefähr, Versicherung, Bremen', BEINAHE = 'Beinahe, Kaffee-Ersatz, Hamburg', NEIDWEISS = 'Neidweiß, Waschpulver, Hannover', HUSCHHUSCH = 'Haus Huschhusch, Fertighäuser, Nürnberg', SCHNAUF = 'Schnauf, Kleinwagen, Bonn';

/** Reine Verzierung: Jede kommt einmal je Partie und höchstens eine je Ausgabe. Alle Firmen und Vereine sind erfunden. */
export const ANZEIGEN = {
  ungefaehr1: { rubrik: 'firma', von: UNGEFAEHR, text: 'Wir zahlen. Im Großen und Ganzen.' },
  ungefaehr2: { rubrik: 'firma', von: UNGEFAEHR, text: 'Schlaglöcher gelten bei uns ab sofort als Badeunfall.', wann: { brief: 'schlagloch' } },
  ungefaehr3: { rubrik: 'firma', von: UNGEFAEHR, text: 'Neu: Versicherung gegen Wahlversprechen. Am ersten Tag ausverkauft.', wann: { wahl: 'kampf' } },
  ungefaehr4: { rubrik: 'firma', von: UNGEFAEHR, text: 'Police erweitert: Sturm, Hagel, Kabinett.', wann: { wahl: 'danach' } },
  beinahe1: { rubrik: 'firma', von: BEINAHE, text: 'Schmeckt wie Kaffee. Haben wir gehört.' },
  beinahe2: { rubrik: 'firma', von: BEINAHE, text: 'Jetzt mit echten Bohnen. Drei je Lieferwagen.', wann: { gueter: 100 }, nach: 'beinahe1' },
  beinahe3: { rubrik: 'firma', von: BEINAHE, text: 'Kunden beschweren sich: Der neue Kaffee schmeckt nach Kaffee.', wann: { gueter: 300 }, nach: 'beinahe2' },
  neidweiss1: { rubrik: 'firma', von: NEIDWEISS, text: 'Was nützt sauber, wenn es keiner sieht?' },
  neidweiss2: { rubrik: 'firma', von: NEIDWEISS, text: 'Die Nachbarin grüßt nicht mehr? Dann wirkt es.' },
  neidweiss3: { rubrik: 'firma', von: NEIDWEISS, text: 'Bei Rauch: Hängen Sie die Wäsche drinnen auf und erzählen Sie davon.', wann: { brief: 'rauchwaesche' } },
  neidweiss4: { rubrik: 'firma', von: NEIDWEISS, text: 'Neidweiß wäscht jetzt auch Wahlversprechen. Danach sieht man nichts mehr davon.', wann: { wahl: 'danach' } },
  huschhusch1: { rubrik: 'firma', von: HUSCHHUSCH, text: 'In drei Tagen fertig. Am vierten bitte nicht anlehnen.' },
  huschhusch2: { rubrik: 'firma', von: HUSCHHUSCH, text: 'Huschhusch verklagt ein altes Haus. Es steht noch.' },
  huschhusch3: { rubrik: 'firma', von: HUSCHHUSCH, text: 'Jetzt auch Hühnerställe. Die Hühner prüfen das Angebot.', wann: { lage: 'hoefe' }, nach: 'huschhusch1' },
  huschhusch4: { rubrik: 'firma', von: HUSCHHUSCH, text: 'Huschhusch gründet eine Firma für Reparaturen. Sie ist jetzt größer als Huschhusch.' },
  knatter1: { rubrik: 'firma', von: SCHNAUF, text: 'Der Stöpsel. Vier Sitzplätze. Nacheinander.' },
  knatter2: { rubrik: 'firma', von: SCHNAUF, text: 'Das Lenkrad gibt es schon. Der Wagen wird nachgereicht.' },
  knatter3: { rubrik: 'firma', von: SCHNAUF, text: 'Der Stöpsel mit Pedalen. Verbraucht nichts außer dem Fahrer.', wann: { teuer: 'oel' } },
  funkstill: { rubrik: 'firma', von: 'Funkstill, Radios, Köln', text: 'So klar, als stünde das Orchester im Zimmer und wollte Geld.' },
  gernweh: { rubrik: 'firma', von: 'Gernweh, Reisen', text: 'Eine Woche Nordsee! Ebbe im Preis enthalten. Flut gegen Aufschlag.' },

  posaune: { rubrik: 'klein', text: 'Posaune, kaum gespielt, sofort abzugeben. Die Nachbarn zahlen das Porto.', wann: { brief: 'posaune' } },
  wahrsagerin: { rubrik: 'klein', text: 'Wahrsagerin sucht Nachfolgerin. Bitte nicht bewerben, sie meldet sich.' },
  tuer: { rubrik: 'klein', text: 'Suche Zimmer. Bringe eigene Tür mit.' },
  hahn: { rubrik: 'klein', text: 'Hahn abzugeben. Kräht pünktlich um drei. Sofort.' },
  reich: { rubrik: 'klein', text: 'Reich in vier Abenden. Gebühr zahlbar am ersten. Der Lehrer verreist am zweiten.' },
  ursula1: { rubrik: 'klein', text: 'Entlaufen: Huhn. Hört auf Ursula.' },
  ursula2: { rubrik: 'klein', text: 'Ursula ist wieder da. Sie hat Freunde mitgebracht.', nach: 'ursula1' },
  ursula3: { rubrik: 'klein', text: 'Suche größeren Stall. Eilt.', nach: 'ursula2' },
  abgeordneter: { rubrik: 'klein', text: 'Abgeordneter a. D. sucht Stellung. Kann lange reden und nichts dafür.', wann: { wahl: 'danach' } },
  meinung: { rubrik: 'klein', text: 'Meinung günstig abzugeben. Einmal getragen, im Wahlkampf.', wann: { wahl: 'danach' } },
  brieftasche: { rubrik: 'klein', text: 'Volle Brieftasche gefunden. Die Brieftasche kann abgeholt werden.' },
  redner: { rubrik: 'klein', text: 'Redner für jeden Anlass. Zuhörer gegen Aufpreis.' },
  millionaer: { rubrik: 'klein', text: 'Künftiger Millionär sucht fünf Mark. Rückzahlung zehnfach, Zeitpunkt offen.', wann: { verein: 'millionaere' } },
  antrag: { rubrik: 'klein', text: 'Antrag abgelehnt? Bringen Sie ihn her. Wir haben Zeit. Das Freiwillige Amt.', wann: { verein: 'freiesamt' } },
  tausch: { rubrik: 'klein', text: 'Tausche Kraftwerk vor meiner Tür gegen Kraftwerk vor Ihrer Tür.', wann: { verein: 'woanders' } },

  berichtigung: { rubrik: 'presse', text: 'Berichtigung. Gestern stand hier die Wahrheit. Wir bitten um Entschuldigung.' },
  vorhersage: { rubrik: 'presse', text: 'Der Handelsbote sucht einen Fachmann für Vorhersagen. Der letzte hat es nicht kommen sehen.', blatt: 'boerse' },
  seitedrei: { rubrik: 'presse', text: 'Das Wetter steht auf Seite drei. Seite drei ist leider nass geworden.' },

  bedenken: { rubrik: 'verein', text: 'Bund der Bedenkenträger. Hat sich noch nie getroffen. Es könnte etwas passieren.' },
  postkutsche: { rubrik: 'verein', text: 'Freunde der Postkutsche. Gegen jede Autobahn. Zum Treffen kommen alle mit dem Auto.' },
  richtfest: { rubrik: 'verein', text: 'Richtfestfreunde, dem Aufbaubund nahe. Vierzig Richtfeste im letzten Jahr. Zwei davon mit Haus.' },
  arbeitskreis: { rubrik: 'verein', text: 'Arbeitskreis Arbeitskreise, dem Bund der Arbeit nahe. Gearbeitet wird jeweils in einem anderen.' },
  selbstzahler: { rubrik: 'verein', text: 'Selbstständige Selbstzahler, der Freien Wirtschaft nahe. Lehnen Staatshilfe ab, sobald sie überwiesen ist.' },
  klageverband: { rubrik: 'verein', text: 'Klageverband der Landwirte, dem Hofbund nahe. Klagt über Regen, klagt über Sonne und klagt gegen den, der nicht klagt.' },

  sanjose: { rubrik: 'welt', text: 'San José: Kapelle nimmt Nachbarstadt ein. Es wurde bis zwei Uhr getanzt.' },
  moskau: { rubrik: 'welt', text: 'Moskau: Plan für 1955 erfüllt. Es fehlen nur noch die Jahre davor.' },
  canberra: { rubrik: 'welt', text: 'Canberra: Verkehrsamt nennt Schlange schüchtern. Der Reporter ist inzwischen vom Baum herunter.' },
  monrovia: { rubrik: 'welt', text: 'Monrovia: Neues Schiff im Heimathafen angemeldet. Es hat eine Karte geschickt.' },
  ulanbator: { rubrik: 'welt', text: 'Ulan-Bator: Ärger auf dem Land. Neuer Nachbar zieht bis auf dreißig Kilometer heran.' },
  paris: { rubrik: 'welt', text: 'Paris: Generalstreik gegen das Streiken. Alle arbeiten, die Regierung tagt in Sorge.' },
  santiago: { rubrik: 'welt', text: 'Santiago: Kongress der Längsdenker. Wer breit denkt, bekommt nasse Füße.' },
  genf: { rubrik: 'welt', text: 'Genf: Weltkonferenz für kürzere Konferenzen geht in die fünfte Woche.' },
  zuerich: { rubrik: 'welt', text: 'Zürich: Verein der Erbsenzähler zählt noch einmal nach. Es fehlt eine.' },
  rom: { rubrik: 'welt', text: 'Rom: Regierung zurückgetreten. Die neue ist dieselbe in anderer Reihenfolge.' },
  stockholm: { rubrik: 'welt', text: 'Stockholm: Preis für den bescheidensten Menschen der Welt verliehen. Seine Dankesrede läuft noch.' },
  edinburgh: { rubrik: 'welt', text: 'Edinburgh: Schlossgespenst hat gekündigt. Die Gäste waren ihm unheimlich.' },
} as const satisfies Record<string, Anzeigenwerte>;
export type Anzeigenart = keyof typeof ANZEIGEN;
export const ANZEIGENLISTE = Object.keys(ANZEIGEN) as Anzeigenart[];
export const anzeigenwerte = (a: Anzeigenart): Anzeigenwerte => ANZEIGEN[a];

/** Wahlplakate hängen nur im Wahlkampf und immer alle vier zugleich, damit niemand allein verspottet wird. */
export const PLAKATE = {
  volksbund: 'Wir bauen auf. Auf Sie. Auf Pump.',
  arbeiterpartei: 'Kürzer arbeiten. Länger tagen.',
  wirtschaft: 'Weniger Staat. Mehr Zuschüsse.',
  hofbund: 'Erst die Kuh. Dann das Land. Dann noch mal die Kuh.',
} as const satisfies Record<Partei, string>;
