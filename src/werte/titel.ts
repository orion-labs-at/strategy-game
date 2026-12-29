/** Titel am Wahlabend: ein Augenzwinkern unter dem Ergebnis, ohne Vorteil und nie vorher angekündigt. Wer sie bekommt, steht in `titel` in logik/verzierung.ts. {n} sind die Monate im Amt, {p} ist der Anteil der Stimmen. */
export const TITEL = {
  denkmalpfleger: { name: 'Denkmalpfleger', text: 'Kein Stein bewegt. Das Amt lobt das geschlossene Stadtbild.' },
  unsichtbar: { name: 'Der Unsichtbare', text: '{n} Monate im Amt. Niemand hat dich beim Entscheiden erwischt.' },
  ehrenwort: { name: 'Ehrenwort außer Dienst', text: 'Dein Wort gilt. Nur nicht so lange.' },
  erdrutsch: { name: 'Erdrutsch im Kleinen', text: 'Gewonnen mit {p} Prozent. Du sprichst von einem klaren Auftrag.' },
  chefredakteur: { name: 'Chefredakteur', text: 'Die Zeitung lobt dich jeden Tag. Du schreibst wirklich gut.' },

  // Verleiht der Verein, dessen Akte in dieser Wahlperiode auf dem Tisch lag, und nur, wenn sonst keiner etwas verleiht. Heißt wie die Akte und passt zu Sieg und Niederlage.
  wanderung: { name: 'Ehrenwanderer', text: 'Die Kreisdenker überreichen dir die Nadel. Danach fangen sie wieder von vorn an.' },
  zweiterrhein: { name: 'Ritter vom geraden Lineal', text: 'Kanthaus hat deine Amtszeit nachgemessen. Sie hat eine Kurve.' },
  allechef: { name: 'Oberdirektor', text: 'Alle Direktoren gratulieren. Unterschrieben hat Piepenbrink.' },
  kruemel: { name: 'Hüter des Krümels', text: 'Das Buffet wurde heute gerecht geteilt. Es ging wieder nicht auf.' },
  hollerstett: { name: 'Oberförster ehrenhalber', text: 'Hollerstett bekam heute auch Stimmen. Er stand auf keinem Zettel.' },
  schonerledigt: { name: 'Zweitschnellste Behörde', text: 'Das Freiwillige Amt hatte das Ergebnis schon gestern.' },
  ferienstau: { name: 'Ehrenfahrer zu Fuß', text: 'Vor den Wahllokalen standen heute neun Kilometer. Einer hupte.' },
  allesnachwoanders: { name: 'Ehrenbürger von Woanders', text: 'Elf Einwohner haben dich einstimmig gewählt. Einladen wollte dich keiner.' },
  spirale: { name: 'Baumeister der Spirale', text: 'Die Auszählung drehte sich drei Stunden und kam dann doch an.' },
  gleichreich: { name: 'Künftiger Ehrenbürger', text: 'Du bist so gut wie geehrt. Es fehlt nur noch die Ehrung.' },
  formfehler: { name: 'Trauzeuge ohne Paar', text: 'Das Freiwillige Amt hat auch dich geprüft. Dich gibt es.' },
  umgehung: { name: 'Großmeister der Umgehung', text: 'Die Straße führt um alles herum. Genau wie deine Reden.' },
} as const satisfies Record<string, { name: string; text: string }>;
export type Titelart = keyof typeof TITEL;
export const TITELLISTE = Object.keys(TITEL) as Titelart[];

export const TITELREGEL = { /** So viele gibt es an einem Abend höchstens. */ hoechstens: 2, /** So viele liegen gelassene Akten */ versaeumt: 5, /** So viele gebrochene Versprechen */ gebrochen: 2, /** Darunter ist ein Sieg knapp. */ knapp: 51 };
