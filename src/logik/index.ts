/** Öffentliche Seite der Spiellogik. Darstellung und Oberfläche greifen nur hierüber zu. */
export * from './typen';
export { neuePartie, fuehreAus, schritt, profilProblem, profilVon, VERSION } from './partie';
export { alsText, ausText, type Ladeergebnis } from './spielstand';
export { pruefeBau, neuland, standortProblem, ertragAuf, abrissProblem, fehlt, type Bauvorschau, type Neuland } from './bauen';
export { bezirkslage, hausstufe, lebensstandard, raumVon, type Bezirkslage } from './bezirke';
export { landflaeche } from './gebiet';
export { haltungen, istErfuellt, noetig, politikTempo, versprechenProblem, wirkung, wunsch, type Haltung } from './politik';
export { ausgabensumme, gewinnbremse, kauflaune, laufendeAusgaben, saldo, steuereinnahme, steuerfolgen, steuerlaune, steuerProblem, steuersumme, type Steuerfolgen } from './haushalt';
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
export { rat, handelsrat, type Vorschlag } from './rat';
export { punkte, rangliste, zielauswahl, zielFortschritt } from './rang';
export { wahlProblem } from './ereignisse';
export { besterPlatz } from './bauplatz';
