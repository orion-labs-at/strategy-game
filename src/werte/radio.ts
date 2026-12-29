import type { Moment, Vereinsart } from './scherz';

/** Die Sendungen des Landesrundfunks. Alle Namen sind erfunden. */
export type Sendung = 'petersil' | 'rat' | 'kommastell' | 'kreis' | 'hollerstett' | 'munter' | 'wetter' | 'kurzwelle';
/** Platzhalter: {n} zählt mit dem Monat, {im} nennt den Bezirk, um den es geht. */
export interface Radiowerte { sendung: Sendung; text: string; wann?: Moment }

/** `name` steht über der Zeile, wenn sie sich nicht selbst vorstellt. `alle`: So viele Monate liegen mindestens zwischen zwei Folgen. `folge`: So weit war die Sendung im Januar 1950. */
export interface Sendungswerte { name?: string; alle?: number; folge?: number }
export const SENDUNGEN: Record<Sendung, Sendungswerte> = {
  petersil: { folge: 1 }, rat: {}, kommastell: {}, kreis: { name: 'Die runde Viertelstunde, mit den Kreisdenkern', alle: 2 }, hollerstett: { folge: 190 }, munter: { name: 'Munter um fünf, mit Alfons Zwirn' }, wetter: {},
  kurzwelle: { name: 'Kurzwelle, mit viel Rauschen', alle: 7 },
};

const wer = (verein: Vereinsart): Moment => ({ verein });

/** Reine Verzierung. Einmal im Monat gewinnt die erste Zeile von oben, die passt, und jede kommt nur einmal je Partie. Hat sie keinen Anlass, lost der Startwert unter allen ohne Anlass, die Kurzwelle für sich. So klingt nicht jede Partie gleich. Höchstens 150 Zeichen, sonst läuft sie im Büro aus dem Kasten. */
export const RADIO = {
  // Ganz oben, weil sie nur in den ersten Monaten kommt. Später kennt das ganze Land den Oberförster.
  hollerstett: { sendung: 'hollerstett', text: 'Heute Abend: Oberförster Hollerstett, Folge {n}. Er hat zwei Eisen im Feuer und keine Ahnung.', wann: { bis: 5 } },
  // Vereine aus aller Welt, einmal im knappen halben Jahr
  welleErde: { sendung: 'kurzwelle', text: 'Wellington: Der Klub der eckigen Erde sucht die vierte Ecke. Gefunden hat er bisher fünf.' },
  welleUhr: { sendung: 'kurzwelle', text: 'Montevideo: Ein Dorf hat die Uhr abgeschafft. Niemand kommt mehr zu spät. Es kommt auch niemand mehr.' },
  welleEile: { sendung: 'kurzwelle', text: 'Buenos Aires: Der Verband der Ungeduldigen hat sich schon wieder aufgelöst. Die Gründung ist nächste Woche.' },
  welleStille: { sendung: 'kurzwelle', text: 'Kopenhagen: Der Bund für mehr Stille hat getagt. Die Polizei kam dreimal wegen Lärms.' },
  welleVorhang: { sendung: 'kurzwelle', text: 'Lissabon: Der Verein der Unsichtbaren hat ein Gruppenfoto gemacht. Es zeigt einen sehr schönen Vorhang.' },
  welleBesser: { sendung: 'kurzwelle', text: 'Toronto: Der Klub der Besserwisser hat gewählt. Es gibt jetzt neunzig Vorsitzende.' },

  petersilAufsicht: { sendung: 'petersil', text: 'Oberinspektor Petersil, Teil {n}. Auf Wunsch der Aufsicht löst ab heute die Aufsicht den Fall. Sie war es nicht.', wann: { gesetz: ['presse', 1] } },
  petersilStreik: { sendung: 'petersil', text: 'Oberinspektor Petersil, Teil {n}. Wegen Streiks spricht er alle Rollen selbst. Er verhört sich seit acht Uhr und schweigt.', wann: { streik: true } },
  petersilKasse: { sendung: 'petersil', text: 'Oberinspektor Petersil, Teil {n}. Aus Kostengründen wird nur noch gestohlen. Morde sind dem Sender zu teuer.', wann: { lage: 'kasseLeer' } },
  petersilStrom: { sendung: 'petersil', text: 'Oberinspektor Petersil, Teil {n}. Wegen Stromausfalls hörte keiner das Geständnis. Der Mörder ist gekränkt.', wann: { lage: 'stromKnapp' } },

  ratKochen: { sendung: 'rat', text: 'Rat in allen Lagen: sparsam kochen. Man nehme, was man hat. Frau Direktor hat zwei Gänse.', wann: { lage: 'nahrungKnapp' } },
  ratZimmer: { sendung: 'rat', text: 'Rat in allen Lagen: zu sechst in einem Zimmer. Unser Fachmann bewohnt zwölf und sagt, man gewöhnt sich an alles.', wann: { lage: 'wohnungsnot' } },
  ratGeschenk: { sendung: 'rat', text: 'Rat in allen Lagen: das schöne Geschenk. In den Läden gibt es nur Schachteln. Schenken Sie die große.', wann: { lage: 'ladenLeer' } },
  ratHeizen: { sendung: 'rat', text: 'Rat in allen Lagen: Heizen ohne Kohle. Frau Direktor empfiehlt einen zweiten Kamin.', wann: { lage: 'kohleKnapp' } },

  kommastellVoll: { sendung: 'kommastell', text: 'Die Staatskasse ist voll. Professor Kommastell warnt: Herumliegendes Geld zieht Minister an.', wann: { lage: 'kasseVoll' } },
  kommastellLeer: { sendung: 'kommastell', text: 'Die Staatskasse ist leer. Professor Kommastell ist erleichtert. Jetzt kann niemand mehr etwas Falsches damit tun.', wann: { lage: 'kasseLeer' } },
  kommastellBrot: { sendung: 'kommastell', text: 'Professor Kommastell rät, nicht auf den Brotpreis zu achten. Er lässt einkaufen.', wann: { lage: 'brotTeuer' } },
  kommastellGross: { sendung: 'kommastell', text: 'Die Wirtschaft wächst. Professor Kommastell hatte das Gegenteil vorhergesagt und erklärt heute, warum er recht hatte.', wann: { waechst: true } },
  kommastellMillion: { sendung: 'kommastell', text: 'Jeder hat die Million so gut wie sicher, rechnet Professor Kommastell vor. Es fehlen nur noch 999.800 Mark.', wann: wer('millionaere') },

  kreisTreppen: { sendung: 'kreis', text: 'Treppen haben nach unten genauso viele Stufen wie nach oben. Das kann kein Zufall sein.', wann: wer('kreisdenker') },
  kreisLineale: { sendung: 'kreis', text: 'Alle Lineale sind krumm. Es fällt nur nicht auf, weil man mit dem Lineal nachmisst.', wann: wer('kreisdenker') },
  kreisLaternen: { sendung: 'kreis', text: 'Kaum wird es dunkel, gehen überall die Laternen an. Wer hat ihnen Bescheid gesagt?', wann: wer('kreisdenker') },
  kreisMond: { sendung: 'kreis', text: 'Wir haben den Mond geprüft. Sobald wir alle wegschauen, sieht ihn keiner von uns.', wann: wer('kreisdenker') },
  kreisSchrank: { sendung: 'kreis', text: 'Im Schrank ist es dunkel. Sobald man nachsieht, ist es hell. Das sieht nach Vertuschung aus.', wann: wer('kreisdenker') },
  kreisAmt: { sendung: 'kreis', text: 'Zum Schluss: Wir haben das Amt gefragt, ob es etwas verschweigt. Es sagt Nein. Genau das hätten wir auch gesagt.', wann: wer('kreisdenker') },

  hollerstettBlumen: { sendung: 'hollerstett', text: 'Wir bitten, der Apothekerin keine Blumen mehr zu schicken. Sie ist allergisch, siehe Folge 94.', wann: wer('apothekerin') },
  hollerstettEcht: { sendung: 'hollerstett', text: 'Der Sender stellt klar: Den Oberförster gibt es nicht. Er selbst wollte sich dazu nicht äußern.', wann: wer('apothekerin') },

  munterSchicht: { sendung: 'munter', text: 'Guten Morgen! Sie sind auf dem Weg zur Schicht. Oder auf dem Heimweg. Das geht inzwischen ineinander über.', wann: { gesetz: ['arbeitszeit', 0] } },
  munterStreik: { sendung: 'munter', text: 'Guten Morgen! {im} wird gestreikt. Die Frühgymnastik schließt sich an und bleibt liegen.', wann: { streik: true } },

  wetterSchlote: { sendung: 'wetter', text: 'Das Wetter {im}: vermutlich. Man sieht heute nicht bis zum Thermometer.', wann: { lage: 'schlote' } },
  wetterWahl: { sendung: 'wetter', text: 'Die Regierung meldet Aufheiterung, die Opposition Sturm. Draußen ist Nebel.', wann: { wahl: 'kampf' } },
  wetterAmt: { sendung: 'wetter', text: 'Das Freiwillige Amt hat heute bis 22 Uhr geöffnet. Die anderen Ämter bitten, das nicht weiterzusagen.', wann: wer('freiesamt') },
  wetter: { sendung: 'wetter', text: 'Das Wetter: im Norden Regen, im Süden Regen, in Bonn zuversichtlich.' },

  ratBenehmen: { sendung: 'rat', text: 'Rat in allen Lagen: gutes Benehmen. Wer gähnt, hält die Hand vor den Mund. Wer regiert, hält sie auf.' },
  petersilUrlaub: { sendung: 'petersil', text: 'Oberinspektor Petersil, Teil {n}. Der Täter war der Gärtner. Der Gärtner war im Urlaub. Der Urlaub war nicht genehmigt.' },
  kommastellMinister: { sendung: 'kommastell', text: 'Professor Kommastell hat nachgerechnet: Jeder zweite Minister ist überflüssig. Welcher, sagt er erst nach der Wahl.' },
  hollerstettDackel: { sendung: 'hollerstett', text: 'Oberförster Hollerstett gesteht heute alles. Leider nur dem Dackel.' },
  munterBeugen: { sendung: 'munter', text: 'Guten Morgen! Heute Rumpfbeugen. Alfons Zwirn liegt noch und zählt für Sie mit.' },
} as const satisfies Record<string, Radiowerte>;
export type Radioart = keyof typeof RADIO;
export const RADIOLISTE = Object.keys(RADIO) as Radioart[];
export const radiowerte = (r: Radioart): Radiowerte => RADIO[r];

/** Bei Hunger oder Kälte scherzt auch der Rundfunk nicht. Die Zeile kommt, so oft es nötig ist. */
export const RADIO_NOT = 'Rat in allen Lagen entfällt heute. Es folgen die Nachrichten.';
