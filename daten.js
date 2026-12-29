/* Volldampf 1.1 – Waren, Maschinen, Startwerte */
'use strict';

/* ============ HIER ANPASSEN (Standardwerte) ============
   Alles davon lässt sich auch im Spiel unter Mehr → Verwaltung ändern. */
const STANDARD = {
  tempo: 1,              // Tempo aller Maschinen
  preisFaktor: 1,        // alle Verkaufspreise
  kostenFaktor: 1,       // alle Kosten in Geld
  preisSchwankung: 15,   // Preise schwanken um ± so viel Prozent
  grundDampf: 12,        // Dampf, der immer da ist (ohne Kohle)
  dampfFaktor: 1,        // Dampfverbrauch der Maschinen
  mindestTempo: 20,      // so viel Prozent Tempo bleibt bei Dampfmangel
  kohleVerbrauch: 0.004, // Kohle pro Dampf und Sekunde im Kesselhaus
  handMax: 20,           // so viele Handgriffe kann man am Anfang vormerken
  tragAnteil: 20,        // Tragen ohne Band: so viel Prozent vom Tempo eines Bandes
  leisteSekunden: 4,     // danach klappt die Leiste unten von selbst weg
  handJeStufe: 10,       // so viele kommen je Stufe Merkzettel dazu
  offlineMaxStunden: 24, // länger wird Abwesenheit nicht gerechnet
  offlineAbSekunden: 60, // kürzere Pausen zählen voll
  auftragBonus: 50,      // Aufschlag auf den Warenwert in Prozent
  auftragMinuten: 8,     // so oft kommt ein neuer Auftrag
  ausstellungFaktor: 1,  // Mengen für die Weltausstellung
  // Nachtschicht: Prozent, Geld, dazu Automaten
  nacht: [
    { p: 10 },
    { p: 20, geld: 1200 },
    { p: 30, geld: 15000 },
    { p: 45, geld: 120000, ware: 'aufzieh', n: 10 },
    { p: 60, geld: 1200000, ware: 'dampfautomat', n: 5 },
    { p: 75, geld: 12000000, ware: 'dampfautomat', n: 40 },
    { p: 90, geld: 120000000, ware: 'roboter', n: 30 },
    { p: 100, geld: 1000000000, ware: 'roboter', n: 150 }
  ]
};

/* Waren: n Name, s Stufe (0 Rohstoff), p Preis, z Sekunden, e Eingang, a Ausgabe-Menge,
   k Baukosten, f Farbe, m Maschinenname, b Bauart (Aussehen) */
const WAREN = {
  holz:      { n: 'Holz',        s: 0, p: 2, z: 4, k: 0,    f: '#a5713c', m: 'Holzplatz',      b: 'saege' },
  kupfererz: { n: 'Kupfererz',   s: 0, p: 2, z: 4, k: 0,    f: '#c8693a', m: 'Kupfergrube',    b: 'grube' },
  zinkerz:   { n: 'Zinkerz',     s: 0, p: 2, z: 4, k: 25,   f: '#8fa3b5', m: 'Zinkgrube',      b: 'grube' },
  kohle:     { n: 'Kohle',       s: 0, p: 2, z: 4, k: 250,  f: '#4b4f58', m: 'Kohlezeche',     b: 'grube' },
  lehm:      { n: 'Lehm',        s: 0, p: 2, z: 4, k: 400,  f: '#b0714f', m: 'Lehmgrube',      b: 'bagger' },
  sand:      { n: 'Sand',        s: 0, p: 2, z: 4, k: 700,  f: '#d9bd7c', m: 'Sandgrube',      b: 'bagger' },
  eisenerz:  { n: 'Eisenerz',    s: 0, p: 3, z: 4, k: 1000, f: '#8d4a3c', m: 'Eisengrube',     b: 'grube' },
  kalk:      { n: 'Kalkstein',   s: 0, p: 2, z: 4, k: 1300, f: '#d8d4c4', m: 'Kalkbruch',      b: 'bagger' },
  kautschuk: { n: 'Kautschuk',   s: 0, p: 4, z: 4, k: 1800, f: '#5f7d57', m: 'Kautschuk-Lager', b: 'saege' },

  kupfer:    { n: 'Kupfer',      s: 1, p: 6,  z: 5, a: 1, e: { kupfererz: 2 }, k: 40, f: '#e0824a', m: 'Kupferofen', b: 'ofen' },
  zink:      { n: 'Zink',        s: 1, p: 6,  z: 5, a: 1, e: { zinkerz: 2 }, k: 60, f: '#b5c4d2', m: 'Zinkofen', b: 'ofen' },
  bretter:   { n: 'Bretter',     s: 1, p: 6,  z: 5, a: 1, e: { holz: 2 }, k: 60, f: '#cf9a5b', m: 'Sägewerk', b: 'saege' },
  ziegel:    { n: 'Ziegel',      s: 1, p: 6,  z: 5, a: 2, e: { lehm: 2, kohle: 1 }, k: 900, f: '#c2583c', m: 'Ziegelbrennerei', b: 'ofen' },
  glas:      { n: 'Glas',        s: 1, p: 12, z: 6, a: 1, e: { sand: 2, kohle: 1 }, k: 1500, f: '#9fd4d0', m: 'Glashütte', b: 'ofen' },
  eisen:     { n: 'Eisen',       s: 1, p: 14, z: 6, a: 1, e: { eisenerz: 2, kohle: 1 }, k: 2200, f: '#9a9da3', m: 'Hochofen', b: 'ofen' },
  gummi:     { n: 'Dichtungen',  s: 1, p: 14, z: 6, a: 1, e: { kautschuk: 2 }, k: 3000, f: '#6c6f66', m: 'Gummikocherei', b: 'kessel' },

  messing:   { n: 'Messing',     s: 2, p: 14, z: 6, a: 2, e: { kupfer: 2, zink: 1 }, k: 130, f: '#e3b04b', m: 'Messinggießerei', b: 'ofen' },
  zahnrad:   { n: 'Zahnräder',   s: 2, p: 42, z: 8, a: 1, e: { messing: 2 }, k: 220, f: '#f0c869', m: 'Zahnradfräse', b: 'fraese' },
  rohr:      { n: 'Kupferrohre', s: 2, p: 20, z: 7, a: 1, e: { kupfer: 2 }, k: 1200, f: '#ef9a62', m: 'Rohrzieherei', b: 'fraese' },
  stahl:     { n: 'Stahl',       s: 2, p: 30, z: 8, a: 2, e: { eisen: 2, kohle: 1, kalk: 1 }, k: 6000, f: '#a9b6c4', m: 'Stahlwerk', b: 'ofen' },
  blech:     { n: 'Kesselblech', s: 2, p: 85, z: 9, a: 1, e: { stahl: 2 }, k: 12000, f: '#7f8fa1', m: 'Walzwerk', b: 'presse' },
  feuerung:  { n: 'Feuerungen',  s: 2, p: 60, z: 9, a: 1, e: { ziegel: 4, eisen: 1 }, k: 10000, f: '#e06a3a', m: 'Ofenbauer', b: 'presse' },

  aufzieh:   { n: 'Aufziehautomaten', s: 3, p: 240, z: 15, a: 1, e: { zahnrad: 4, bretter: 2 }, k: 300, f: '#e8c27a', m: 'Automatenwerkstatt', b: 'montage' },
  ventil:    { n: 'Ventile',     s: 3, p: 65,  z: 10, a: 1, e: { messing: 2, gummi: 1 }, k: 9000, f: '#d9a03f', m: 'Ventildreherei', b: 'fraese' },
  kolben:    { n: 'Kolben',      s: 3, p: 110, z: 11, a: 1, e: { stahl: 2, gummi: 1 }, k: 20000, f: '#c3ccd6', m: 'Kolbenpresse', b: 'presse' },
  uhrwerk:   { n: 'Uhrwerke',    s: 3, p: 260, z: 14, a: 1, e: { zahnrad: 4, bretter: 1 }, k: 6000, f: '#f3d68b', m: 'Uhrmacherei', b: 'montage' },
  manometer: { n: 'Manometer',   s: 3, p: 125, z: 12, a: 1, e: { glas: 1, messing: 2, zahnrad: 1 }, k: 15000, f: '#f2ead2', m: 'Instrumentenbau', b: 'montage' },
  kessel:    { n: 'Dampfkessel', s: 3, p: 720, z: 20, a: 1, e: { blech: 4, rohr: 3, gummi: 2, feuerung: 1 }, k: 120000, f: '#b9652f', m: 'Kesselschmiede', b: 'kessel' },

  dampfautomat:  { n: 'Dampfautomaten',  s: 4, p: 2100,  z: 30, a: 1, e: { uhrwerk: 2, kessel: 1, manometer: 1 }, k: 900000, f: '#d98d3a', m: 'Automatenfabrik', b: 'gross' },
  dampfmaschine: { n: 'Dampfmaschinen',  s: 4, p: 3100,  z: 40, a: 1, e: { kessel: 2, kolben: 2, ventil: 3, manometer: 1 }, k: 5000000, f: '#8fa0ad', m: 'Maschinenbau', b: 'gross' },
  roboter:       { n: 'Dampfroboter',    s: 4, p: 4800,  z: 45, a: 1, e: { dampfautomat: 1, kolben: 2, ventil: 2, uhrwerk: 2 }, k: 25000000, f: '#f0b04a', m: 'Roboterwerk', b: 'gross' },
  lokomotive:    { n: 'Lokomotiven',     s: 4, p: 14000, z: 90, a: 1, e: { dampfmaschine: 2, kessel: 2, blech: 6, bretter: 8, manometer: 2 }, k: 150000000, f: '#c94f38', m: 'Lokomotivwerk', b: 'gross' }
};
const ROH = Object.keys(WAREN).filter(k => WAREN[k].s === 0);
const PRODUKTE = Object.keys(WAREN).filter(k => WAREN[k].s > 0);

/* Bedienung einer Maschine: 0 niemand, 1–3 selbst gebaute Helfer */
const HELFER = [
  { n: 'von Hand', v: 0, d: 0 },
  { n: 'Aufziehautomat', ware: 'aufzieh', v: 1, d: 1 },
  { n: 'Dampfautomat', ware: 'dampfautomat', v: 2, d: 1.8 },
  { n: 'Dampfroboter', ware: 'roboter', v: 4, d: 3.2 }
];

/* Plätze in der Halle: die ersten 6 sind frei */
const PLATZ_KOSTEN = [0, 0, 0, 0, 0, 0, 800, 2500, 6000, 12000, 22000, 40000, 70000, 120000, 200000, 350000, 600000, 1000000, 1800000, 3000000, 5000000, 9000000, 16000000, 30000000, 50000000];

const AUSBAU = {
  hand:  { n: 'Handgeschick',     max: 15, k: 60,   w: 2,   t: 'Du arbeitest schneller.' },
  merk:  { n: 'Merkzettel',       max: 8,  k: 80,   w: 2.2, t: 'Mehr Handgriffe vormerken.' },
  lager: { n: 'Lagerregale',      max: 40, k: 150,  w: 2.1, t: 'Mehr Platz je Ware.' },
  band:  { n: 'Bandantrieb',      max: 30, k: 500,  w: 2.3, t: 'Bänder und Träger schaffen mehr.' },
  spar:  { n: 'Dampfsparventile', max: 12, k: 3000, w: 2.6, t: 'Maschinen brauchen weniger Dampf.' }
};

const LEUTE = {
  haendler:   { n: 'August',   r: 'Händler',      k: 1500,   t: l => `Verkaufspreise +${4 * l} %` },
  mechanik:   { n: 'Frieda',   r: 'Mechanikerin', k: 5000,   t: l => `Bedient eine Maschine deiner Wahl, dort +${50 + 25 * l} % Tempo` },
  heizer:     { n: 'Karl',     r: 'Heizer',       k: 15000,  t: l => `Kesselhaus: +${6 * l} % Dampf, −${5 * l} % Kohle` },
  erfinderin: { n: 'Mathilde', r: 'Erfinderin',   k: 80000,  t: l => `Alle Ausbauten −${3 * l} % Kosten` }
};
const LEUTE_MAX = 10;

const EXPONATE = [
  { n: 'Astronomische Uhr', t: 'Zeigt Stunde, Mondphase und Sternbilder.', w: { zahnrad: 300, bretter: 300, uhrwerk: 60 } },
  { n: 'Dampforgel', t: 'Man hört sie drei Stadtteile weit.', w: { rohr: 20000, ventil: 8000, glas: 6000, manometer: 2500 } },
  { n: 'Orchester der Automaten', t: 'Vierzig Musiker, kein einziger davon atmet.', w: { aufzieh: 40000, uhrwerk: 60000, dampfautomat: 12000 } },
  { n: 'Großer Dampfkran', t: 'Hebt ein ganzes Haus, wenn es sein muss.', w: { stahl: 5000000, kolben: 1000000, kessel: 400000, dampfmaschine: 150000 } },
  { n: 'Lokomotive „Titan“', t: 'Die größte Dampflokomotive der Welt.', w: { blech: 12000000, roboter: 250000, dampfmaschine: 600000, lokomotive: 300000 } }
];
const RUHM_JE = 10; // Prozent Preis und Tempo je fertigem Exponat

if (typeof module !== 'undefined') module.exports = { STANDARD, WAREN, ROH, PRODUKTE, HELFER, PLATZ_KOSTEN, AUSBAU, LEUTE, LEUTE_MAX, EXPONATE, RUHM_JE };
