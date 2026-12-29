/** Titel am Wahlabend: ein Augenzwinkern unter dem Ergebnis, ohne Vorteil und nie vorher angekündigt. Wer sie bekommt, steht in `titel` in logik/verzierung.ts. {n} sind die Monate im Amt, {p} ist der Anteil der Stimmen. */
export const TITEL = {
  denkmalpfleger: { name: 'Denkmalpfleger', text: 'Kein Stein bewegt. Das Amt lobt das geschlossene Stadtbild.' },
  unsichtbar: { name: 'Der Unsichtbare', text: '{n} Monate im Amt. Niemand hat dich beim Entscheiden erwischt.' },
  ehrenwort: { name: 'Ehrenwort außer Dienst', text: 'Dein Wort gilt. Nur nicht so lange.' },
  erdrutsch: { name: 'Erdrutsch im Kleinen', text: 'Gewonnen mit {p} Prozent. Du sprichst von einem klaren Auftrag.' },
  chefredakteur: { name: 'Chefredakteur', text: 'Die Zeitung lobt dich jeden Tag. Du schreibst wirklich gut.' },
} as const satisfies Record<string, { name: string; text: string }>;
export type Titelart = keyof typeof TITEL;
export const TITELLISTE = Object.keys(TITEL) as Titelart[];

export const TITELREGEL = { /** So viele gibt es an einem Abend höchstens. */ hoechstens: 2, /** So viele liegen gelassene Akten */ versaeumt: 5, /** So viele gebrochene Versprechen */ gebrochen: 2, /** Darunter ist ein Sieg knapp. */ knapp: 51 };
