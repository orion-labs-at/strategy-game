/** Öffentliche Seite des Feldzugs. Bild und Bedienung lesen über `src/feldzugsicht.ts`. */
export * from './typen';
export { befiehl } from './befehle';
export { antworten, naechsteFrage } from './fragen';
export { angebot, druck, durchsetzbar, vertrag, zielpreis, zielwerte, type Angebot } from './frieden';
export { besterStoss, denke, kannStossen, naechsterStoss, plaeneVon, planVon, sammle, haltetrupp, stosstrupp, type Fuehrung } from './general';
export { gefechtsauftrag, gefechtsergebnis, imGefecht, kaempfer, schlachtMoeglich, schlachtort } from './gefecht';
export { feldzugHeil } from './heil';
export { angriffskraft, aussicht, blick, deckung, drohung, halt, grundkraft, kennt, nachschubfaktor, rechne, stellung, ueberFluss, uebermacht, vormarsch } from './kraft';
export { linien } from './linie';
export { verbunden, versorge } from './nachschub';
export { kalendermonat, neuerFeldzug, schritt, type Beginn } from './schritt';
export { abschnittVon, laufe, ueberlasse, vorgabe, weise } from './stab';
export { andere, armee, bewegeWille, inOrt, irrtum, istFront, kaempft, KARTEN, lebt, marschtage, monate, nebenan, netz, ort, schaetzung, strecke, streckenwert, truppe, umkaempft, verloren, wege, zwischen } from './stand';
