/** Öffentliche Seite der Spiellogik. Darstellung und Oberfläche greifen nur hierüber zu. */
export * from './typen';
export { neuePartie, fuehreAus, schritt, profilProblem, profilVon, VERSION } from './partie';
export { alsText, ausText, type Ladeergebnis } from './spielstand';
export { pruefeBau, neuland, standortProblem, ertragAuf, abrissProblem, fehlt, type Bauvorschau, type Neuland } from './bauen';
export { bezirkslage, hausstufe, lebensstandard, raumVon, type Bezirkslage } from './bezirke';
export { landflaeche } from './gebiet';
export { stadtBei, STAEDTE } from './szenario';
export { arbeitsfaehig, monatsfaktor, schritteProMonat, sekundenProMonat } from './zeit';
export { haltungen, istErfuellt, noetig, politikTempo, versprechenProblem, versprechenStand, wahlredeOffen, wahlversprechen, wirkung, wunsch, type Haltung } from './politik';
export { ausgabensumme, giltJetzt, gewinnbremse, kauflaune, laufendeAusgaben, saldo, steuereinnahme, steuerfolgen, steuerlaune, steuerProblem, steuersumme, type Steuerfolgen } from './haushalt';
export { dringendstes, landesanteil, neuerBezirk, streikt, ursachen, type Problem, type Ursache, type Ursachen } from './stimmung';
export { besuchProblem, besuchswirkung, hauptgruende, umfrage, type Umfrage } from './wahl';
export {
  arbeitskraefte, arbeitstempo, baukosten, besetzungsauskunft, betriebstempo, besetzung, datum, eintraege, gebaeudeVon, ladungText, lage, monat, rundweg, stellen, umfeld, wegauskunft, wohnraum,
  type Besetzungsauskunft, type Lage, type Umfeld, type Wegauskunft,
} from './kennzahlen';
export { spalte, zeile, feldAuf, aufKarte, abstand, umkreis, FELDER } from './felder';
export { anzahl, tempoVon } from './kennzahlen';
export { weltform, seewege, type Weltform, type Seeweg } from './weltform';
export { hauptstadt, istHauptstadt, projektHindernis, projektwerte, regionenVon, regionErtrag, fehltDafuer } from './regionen';
export { strom, type Stromlage } from './strom';
export { routen, neben, type Route } from './routen';
export { bilanz, winterluecke } from './bilanz';
export { beziehung, bewerteVertrag, sindNachbarn, vertragProblem, vertraegeVon, vertragsfluss, weltstaaten } from './handel';
export { einkaufspreis, preisziel, verkaufspreis } from './weltmarkt';
export { rat, handelsrat, type Vorschlag } from './rat';
export { landrat } from './landrat';
export { punkte, rangliste, zielauswahl, zielFortschritt } from './rang';
export { bekannte, erinnerung, gunst, reifung, stadtIn, vorfalltext, wahlProblem, wahlwert } from './ereignisse';
export { jahreswetter, lagewerte, type Jahreswetter } from './lagewerte';
export { bestand } from './chronik';
export { briefProblem } from './leserbriefe';
export { briefschreiber, buerger, type Buerger } from './buerger';
export { waehleAus, wuerfel } from './zufall';
export { besterPlatz } from './bauplatz';
