'use strict';
/* Spiellogik. Kennt weder Bildschirm noch Maus: der ganze Zustand liegt in S (reines JSON). */
const N = 60, MONTH = 12, DT = 0.25;
const GOODS = {
  holz: ['Holz', 3], stein: ['Stein', 3], nahrung: ['Nahrung', 2], erz: ['Erz', 5], oel: ['Öl', 8],
  stahl: ['Stahl', 12], gueter: ['Güter', 14], waffen: ['Waffen', 18]
};
const GK = Object.keys(GOODS);
const GROUPS = [
  { k: 'A', name: 'Arbeiter', share: .4, want: 'Arbeit, Essen, Güter, niedrige Steuern' },
  { k: 'U', name: 'Unternehmer', share: .2, want: 'Handel, niedrige Steuern, offene Märkte' },
  { k: 'P', name: 'Patrioten', share: .2, want: 'Starke Armee, Land, Ansehen' },
  { k: 'J', name: 'Bürgerbewegung', share: .2, want: 'Frieden, freie Presse, Bildung' }
];
/* w = Arbeitskräfte, t = Arbeitszeit in Sekunden, bt = Bauzeit, r = Gebietsradius, cap = Truppenplätze */
const B = {
  hq: { name: 'Regierungssitz', r: 8, cap: 80, def: 1.6, store: 1, house: 40, w: 0, hidden: 1, d: 'Herz deines Staates. Fällt er, ist das Spiel verloren.' },
  haus: { name: 'Wohnhaus', cat: 'volk', cost: { holz: 5, stein: 3, geld: 10 }, house: 14, w: 0, bt: 7, d: 'Platz für 14 Einwohner.' },
  farm: { name: 'Bauernhof', cat: 'wirt', cost: { holz: 5, geld: 10 }, w: 3, t: 9, out: { nahrung: 6 }, bt: 7, d: 'Nahrung. Braucht freies Grasland ringsum.' },
  holz: { name: 'Holzfäller', cat: 'wirt', cost: { holz: 3, geld: 8 }, w: 2, t: 8, out: { holz: 3 }, bt: 5, d: 'Holz. Muss nah am Wald stehen.' },
  stein: { name: 'Steinbruch', cat: 'wirt', cost: { holz: 5, geld: 10 }, w: 3, t: 9, out: { stein: 3 }, bt: 6, d: 'Stein. Muss nah am Gebirge stehen.' },
  erz: { name: 'Erzmine', cat: 'wirt', cost: { holz: 8, stein: 4, geld: 25 }, w: 4, t: 10, out: { erz: 3 }, bt: 9, d: 'Erz. Braucht ein Erzvorkommen in der Nähe.' },
  oel: { name: 'Ölförderung', cat: 'wirt', cost: { holz: 6, stein: 6, geld: 40 }, w: 3, t: 10, out: { oel: 3 }, bt: 10, d: 'Öl. Braucht ein Ölfeld in der Nähe.' },
  stahl: { name: 'Stahlwerk', cat: 'wirt', cost: { holz: 8, stein: 10, geld: 50 }, w: 5, t: 10, in: { erz: 2, oel: 1 }, out: { stahl: 2 }, bt: 12, d: 'Aus 2 Erz und 1 Öl werden 2 Stahl.' },
  fabrik: { name: 'Fabrik', cat: 'wirt', cost: { holz: 8, stein: 10, geld: 50 }, w: 5, t: 10, in: { stahl: 1, holz: 1 }, out: { gueter: 3 }, bt: 12, d: 'Aus 1 Stahl und 1 Holz werden 3 Güter für das Volk.' },
  lager: { name: 'Lagerhaus', cat: 'wirt', cost: { holz: 8, stein: 5, geld: 20 }, w: 1, store: 1, bt: 8, d: 'Verkürzt die Wege der Träger. Nahe Betriebe liefern hierher.' },
  markt: { name: 'Handelshof', cat: 'wirt', cost: { holz: 10, stein: 6, geld: 40 }, w: 3, bt: 10, d: 'Erhöht die Handelsmenge um 14 Waren je Monat.' },
  schule: { name: 'Bürgerzentrum', cat: 'volk', cost: { holz: 8, stein: 8, geld: 50 }, w: 4, bt: 11, d: 'Schule und Klinik für 60 Einwohner. Hebt die Stimmung.' },
  medien: { name: 'Medienhaus', cat: 'volk', cost: { holz: 6, stein: 8, stahl: 2, geld: 70 }, w: 4, bt: 12, d: 'Ermöglicht Kampagnen im eigenen Land und im Ausland.' },
  posten: { name: 'Vorposten', cat: 'mil', cost: { holz: 8, stein: 6, geld: 30 }, w: 0, r: 5, cap: 25, def: 1.3, bt: 10, d: 'Erweitert dein Gebiet. Platz für 25 Soldaten.' },
  festung: { name: 'Festung', cat: 'mil', cost: { holz: 10, stein: 20, stahl: 6, geld: 80 }, w: 0, r: 6, cap: 60, def: 1.8, bt: 18, d: 'Schwer einzunehmen. Platz für 60 Soldaten.' },
  waffen: { name: 'Waffenwerk', cat: 'mil', cost: { holz: 8, stein: 10, geld: 60 }, w: 5, t: 11, in: { stahl: 1, oel: 1 }, out: { waffen: 3 }, bt: 12, d: 'Aus 1 Stahl und 1 Öl werden 3 Waffen.' },
  kaserne: { name: 'Kaserne', cat: 'mil', cost: { holz: 10, stein: 8, geld: 50 }, w: 3, t: 8, in: { waffen: 2, nahrung: 2 }, bt: 11, d: 'Bildet aus 2 Waffen und 2 Einwohnern 2 Soldaten aus.' },
  kanal: { name: 'Kontinentalkanal', cat: 'proj', cost: { holz: 50, stein: 90, stahl: 35, geld: 500 }, w: 10, bt: 110, d: 'Du kassierst 10 % Gebühr auf jeden Handel zwischen allen Staaten.' },
  satellit: { name: 'Satellitennetz', cat: 'proj', cost: { stahl: 50, oel: 35, gueter: 40, geld: 600 }, w: 10, bt: 110, d: 'Zeigt genaue Truppenzahlen und die geheimen Pläne aller Staaten.' },
  fusion: { name: 'Fusionskraftwerk', cat: 'proj', cost: { stein: 70, stahl: 60, geld: 700 }, w: 12, bt: 130, d: 'Deine Industrie braucht kein Öl mehr. Der Ölpreis bricht weltweit ein.' },
  forum: { name: 'Friedenspalast', cat: 'proj', cost: { holz: 60, stein: 80, gueter: 40, geld: 500 }, w: 8, bt: 100, d: 'Doppelte Stimme im Weltrat und der Weg zum Diplomatiesieg.' },
  schild: { name: 'Schutzschild', cat: 'proj', cost: { stahl: 70, waffen: 40, geld: 600 }, w: 10, bt: 120, d: 'Alle deine Stellungen verteidigen 35 % stärker. Nachbarn fühlen sich bedroht.' }
};
const PROJ = Object.keys(B).filter(k => B[k].cat === 'proj');
const TAX = [10, 20, 30, 40, 50];
const LEADERS = [
  { name: 'Halvaria', leader: 'General Brakk', col: '#c8382e', aggr: .8, trade: .3, honor: .7, amb: .3, scheme: .3, d: 'Militärstaat. Respektiert Stärke, hält aber sein Wort.' },
  { name: 'Solvene', leader: 'Präsidentin Moran', col: '#e0a100', aggr: .25, trade: .95, honor: .8, amb: .5, scheme: .2, d: 'Handelsrepublik. Will offene Märkte und verlässliche Partner.' },
  { name: 'Ostrel', leader: 'Vorsitzender Voss', col: '#7a4bb0', aggr: .55, trade: .5, honor: .2, amb: .5, scheme: .95, d: 'Geduldiger Stratege. Wartet auf Schwächen und bricht auch Verträge.' },
  { name: 'Merenth', leader: 'Kanzlerin Iversen', col: '#e8743b', aggr: .35, trade: .6, honor: .65, amb: .95, scheme: .4, d: 'Ölstaat mit großen Plänen. Will zuerst die Zukunft bauen.' }
];
const LATER = ['Lindqvist', 'Aramo', 'Teskov', 'Belcour', 'Nagory', 'Ferrant', 'Oduya', 'Hallas'];

let S = null;
const rnd = () => { let t = (S.seed = (S.seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const X = i => i % N, Y = i => (i / N) | 0, I = (x, y) => y * N + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
const dist = (a, b) => Math.hypot(X(a) - X(b), Y(a) - Y(b));
const nat = i => S.nat[i];
const alive = () => S.nat.filter(n => n.alive);
const bl = id => S.b[id];
const blds = n => Object.values(S.b).filter(b => b.n === n);
const isMil = b => b && B[b.type].r > 0;
const has = (n, type) => Object.values(S.b).some(b => b.n === n && b.type === type && b.done);
const projOwner = t => { for (const id in S.b) if (S.b[id].type === t && S.b[id].done) return S.b[id].n; return -1; };
const projCount = n => PROJ.filter(p => projOwner(p) === n).length;
const month = () => Math.floor(S.t / MONTH);

function around(i, r, f) {
  const x = X(i), y = Y(i), R = Math.ceil(r);
  for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++)
    if (a * a + b * b <= r * r + .5 && inside(x + a, y + b)) f(I(x + a, y + b), Math.hypot(a, b));
}
function news(text, kind, tile, who) {
  S.news.push({ m: month(), text, kind: kind || 'info', tile: tile == null ? -1 : tile, id: ++S.nid, who: who == null ? -1 : who });
  if (S.news.length > 80) S.news.shift();
}

/* ---------- Welt erzeugen ---------- */
function newGame(o) {
  S = { v: 1, seed: (o.seed | 0) || 1, t: 0, diff: o.diff == null ? 1 : o.diff, ter: [], res: [], own: [], bAt: [], road: [], b: {}, arm: {}, nat: [], news: [], tele: [], ev: null, council: null, id: 0, nid: 0, terr: 0, price: {}, rel: [], why: [], war: [], pact: [], ally: [], deal: [], sanc: [], truce: [], over: null, evDone: {}, wstart: [], prop: null, promise: null, stats: { trade: 0 }, freePlay: false };
  const M = N * N, grid = {}, vn = (x, y, s) => {
    const g = (a, b) => { const k = s + ':' + a + ':' + b; return grid[k] === undefined ? (grid[k] = rnd()) : grid[k]; };
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (g(x0, y0) * (1 - u) + g(x0 + 1, y0) * u) * (1 - v) + (g(x0, y0 + 1) * (1 - u) + g(x0 + 1, y0 + 1) * u) * v;
  };
  const starts = [];
  for (let k = 0; k < 5; k++) { const a = Math.PI / 4 + k * Math.PI * 2 / 5; starts.push(I(Math.round(30 + 19.5 * Math.cos(a)), Math.round(30 + 19.5 * Math.sin(a)))); }
  for (let i = 0; i < M; i++) {
    const x = X(i), y = Y(i), d = Math.hypot(x - 29.5, y - 29.5) / 30;
    let h = vn(x / 9, y / 9, 1) * .6 + vn(x / 4, y / 4, 2) * .3 - Math.pow(d, 5) * .95 + .2;
    for (const s of starts) h += .4 * Math.max(0, 1 - dist(i, s) / 10);
    const f = vn(x / 5, y / 5, 3) * .7 + vn(x / 2, y / 2, 4) * .3, m = vn(x / 6, y / 6, 5) * .75 + vn(x / 2.5, y / 2.5, 6) * .25;
    S.ter.push(h < .3 || x < 1 || y < 1 || x > N - 2 || y > N - 2 ? 0 : h < .35 ? 4 : m > .67 ? 3 : f > .57 ? 2 : 1);
    S.res.push(0); S.own.push(-1); S.bAt.push(0); S.road.push(0);
  }
  /* Rohstoffe sind absichtlich ungleich verteilt: niemand kommt ohne Handel oder Eroberung aus. */
  const blob = (c, ter, res, r) => around(c, r, i => { if (S.ter[i] && rnd() < .85) { S.ter[i] = ter; if (res) S.res[i] = res; } });
  const at = (s, a, d) => I(clamp(Math.round(X(s) + d * Math.cos(a)), 2, N - 3), clamp(Math.round(Y(s) + d * Math.sin(a)), 2, N - 3));
  starts.forEach((s, k) => {
    around(s, 7, i => { S.ter[i] = 1; });
    const c = Math.atan2(30 - Y(s), 30 - X(s));
    blob(at(s, c + 2.2, 5.5), 2, 0, 1.6); blob(at(s, c - 2.4, 5.5), 2, 0, 1.6);
    blob(at(s, c + 1.1, 6), 3, 0, 1.2);
    const ore = at(s, c - 1.1, 6), oil = at(s, c - .1, 6.5);
    if ([0, 1, 3].includes(k)) blob(ore, 3, 1, 1.3);
    if (k === 4) { blob(oil, 1, 2, 1.4); blob(ore, 1, 2, 1); }
    if (k === 0) blob(at(s, c + .55, 10.5), 1, 2, 1.1);
    if (k === 3) blob(oil, 1, 2, .8);
    if (k === 2) { blob(at(s, c - .5, 10), 3, 1, 1.2); blob(at(s, c + .5, 10), 1, 2, .8); }
    if (k === 1) blob(at(s, c + .3, 11.5), 1, 2, .8);
    if (k === 4) blob(at(s, c + .3, 11), 3, 1, 1.1);
  });
  blob(I(30, 30), 1, 2, 1.6); blob(I(26, 33), 3, 1, 1.4); blob(I(33, 26), 3, 1, 1.4);
  for (let i = 0; i < M; i++) if (S.res[i] && !S.ter[i]) S.res[i] = 0;
  for (const g of GK) S.price[g] = GOODS[g][1];
  for (let a = 0; a < 5; a++) for (const k of ['rel', 'why', 'war', 'pact', 'ally', 'deal', 'sanc', 'truce', 'wstart'])
    S[k].push([0, 1, 2, 3, 4].map(() => k === 'why' ? [] : 0));
  for (let k = 0; k < 5; k++) {
    const L = k ? LEADERS[k - 1] : { name: o.name || 'Falkenmark', leader: 'Du', col: '#1677c8' };
    S.nat.push({
      i: k, name: L.name, leader: L.leader, col: L.col, L: k ? k - 1 : -1, alive: true, bot: k > 0 || !!o.auto, pop: 34, geld: 260,
      s: { holz: 45, stein: 32, nahrung: 40, erz: 6, oel: 6, stahl: 4, gueter: 0, waffen: 6 },
      tax: 2, soc: 1, press: 0, draft: 0, mood: [56, 56, 56, 56], prev: 56, app: 56, imp: [0, 0, 0, 0], why: [[], [], [], []], hist: [56],
      cred: 1, weary: 0, hunger: 0, goods: 0, tradeV: 0, buy: {}, sell: {}, flow: {}, elect: 30, strike: 0, gsanc: 0, plan: null, lost: 0, won: 0, foe: -1, foeT: 0, warn: 0, base: 0, sent: {}, inc: {}, think: k * .7, need: null, exp: .02
    });
    GK.forEach(g => { nat(k).buy[g] = 0; nat(k).sell[g] = 999; nat(k).flow[g] = 0; });
    const b = addB(k, 'hq', starts[k]); b.done = true; b.gar = 18;
    nat(k).hq = b.id;
  }
  /* Landbrücke sichern: Hauptstädte müssen zu Fuß erreichbar sein. */
  for (let k = 1; k < 5; k++) if (!path(starts[0], starts[k], -1, 0)) {
    const n = 60; for (let q = 0; q <= n; q++) around(I(Math.round(X(starts[0]) + (X(starts[k]) - X(starts[0])) * q / n), Math.round(Y(starts[0]) + (Y(starts[k]) - Y(starts[0])) * q / n)), 1, i => { if (!S.ter[i]) S.ter[i] = 4; });
  }
  S.rel[1][2] = S.rel[2][1] = -10; S.rel[3][4] = S.rel[4][3] = -12;
  territory();
  news('Die Welt wartet ab, was aus ' + nat(0).name + ' wird.', 'info', starts[0]);
  return S;
}

/* ---------- Wege ---------- */
const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/* goal: Feld oder Prüffunktion. nOnly >= 0 baut Straßen (nur im eigenen Gebiet). */
function path(from, goal, nOnly, road) {
  const M = N * N, D = new Float64Array(M).fill(1e9), P = new Int32Array(M).fill(-1), H = [[0, from]], done = typeof goal === 'function' ? goal : i => i === goal;
  D[from] = 0;
  const push = e => { let c = H.length; H.push(e); while (c) { const p = (c - 1) >> 1; if (H[p][0] <= H[c][0]) break;[H[p], H[c]] = [H[c], H[p]]; c = p; } };
  const pop = () => { const r = H[0], l = H.pop(); if (H.length) { H[0] = l; let c = 0; for (; ;) { let m = 2 * c + 1; if (m >= H.length) break; if (m + 1 < H.length && H[m + 1][0] < H[m][0]) m++; if (H[m][0] >= H[c][0]) break;[H[m], H[c]] = [H[c], H[m]]; c = m; } } return r; };
  while (H.length) {
    const [d, i] = pop(); if (d > D[i]) continue;
    if (i !== from && done(i)) { const r = [i]; let c = i; while (c !== from) { c = P[c]; r.push(c); } return r.reverse(); }
    if (i !== from && road && S.bAt[i]) continue;
    for (const [a, b] of DIR) {
      const x = X(i) + a, y = Y(i) + b; if (!inside(x, y)) continue;
      const j = I(x, y), t = S.ter[j]; if (!t) continue;
      if (road && !done(j) && (S.own[j] !== nOnly || S.bAt[j] || t === 3)) continue;
      const c = d + (S.road[j] ? .55 : t === 3 ? 2.6 : t === 2 ? 1.5 : 1) + (S.bAt[j] && !road ? 1 : 0);
      if (c < D[j]) { D[j] = c; P[j] = i; push([c, j]); }
    }
  }
  return null;
}

/* ---------- Gebäude ---------- */
function addB(n, type, tile) {
  const b = { id: ++S.id, n, type, tile, done: false, t: 0, ph: 0, gar: 0, path: null, y: 1, age: S.t, hit: 0, off: 0 };
  S.b[b.id] = b; S.bAt[tile] = b.id; S.road[tile] = 0; if (S.ter[tile] === 2) S.ter[tile] = 1;
  return b;
}
function yieldAt(type, i) {
  let c = 0;
  if (type === 'farm') { around(i, 2, j => { if (S.ter[j] === 1 && !S.bAt[j] && !S.road[j]) c++; }); return clamp(c / 11, 0, 1.2); }
  if (type === 'holz') { around(i, 2, j => { if (S.ter[j] === 2) c++; }); return clamp(c / 5, 0, 1.2); }
  if (type === 'stein') { around(i, 2, j => { if (S.ter[j] === 3) c++; }); return clamp(c / 3, 0, 1.2); }
  if (type === 'erz') { around(i, 2, j => { if (S.res[j] === 1) c++; }); return clamp(c / 3, 0, 1.2); }
  if (type === 'oel') { around(i, 2, j => { if (S.res[j] === 2) c++; }); return clamp(c / 2, 0, 1.2); }
  return 1;
}
const EXTRACT = ['farm', 'holz', 'stein', 'erz', 'oel'];
function canPlace(n, type, i) {
  if (!S.ter[i]) return 'Auf Wasser kannst du nicht bauen.';
  if (S.ter[i] === 3) return 'Im Gebirge kannst du nicht bauen. Stell das Gebäude daneben.';
  if (S.own[i] !== n) return 'Das Feld gehört dir nicht. Vorposten erweitern dein Gebiet.';
  if (S.bAt[i]) return 'Hier steht schon ein Gebäude.';
  if (S.road[i]) return 'Hier verläuft eine Straße.';
  if (EXTRACT.includes(type) && yieldAt(type, i) < .3) return { farm: 'Zu wenig freies Grasland ringsum.', holz: 'Zu weit weg vom Wald.', stein: 'Zu weit weg vom Gebirge.', erz: 'Kein Erz in der Nähe.', oel: 'Kein Öl in der Nähe.' }[type];
  if (B[type].r) { let c = 0; around(i, 2.5, j => { if (isMil(bl(S.bAt[j]))) c = 1; }); if (c) return 'Zu nah an einer anderen Stellung.'; }
  return '';
}
const missing = (n, cost) => Object.keys(cost).filter(g => (g === 'geld' ? nat(n).geld : nat(n).s[g]) < cost[g]);
function pay(n, cost, f = 1) { for (const g in cost) { if (g === 'geld') nat(n).geld -= cost[g] * f; else nat(n).s[g] -= cost[g] * f; } }
function canBuild(n, type) {
  if (B[type].cat === 'proj') {
    const o = projOwner(type); if (o >= 0) return 'Bereits von ' + nat(o).name + ' vollendet.';
    if (blds(n).some(b => b.type === type)) return 'Schon im Bau.';
    if (blds(n).some(b => B[b.type].cat === 'proj' && !b.done)) return 'Immer nur ein Großprojekt gleichzeitig.';
  }
  const m = missing(n, B[type].cost);
  return m.length ? 'Es fehlt: ' + m.map(g => g === 'geld' ? 'Geld' : GOODS[g][0]).join(', ') : '';
}
function build(n, type, i) {
  const e = canBuild(n, type) || canPlace(n, type, i); if (e) return e;
  const p = path(i, j => { const b = bl(S.bAt[j]); return b && b.n === n && B[b.type].store && b.done; }, n, 1);
  if (!p) return 'Von hier führt kein Weg zu einem Lager.';
  pay(n, B[type].cost);
  const b = addB(n, type, i); b.path = p; b.y = yieldAt(type, i);
  p.slice(1, -1).forEach(j => { S.road[j] = 1; if (S.ter[j] === 2) S.ter[j] = 1; });
  S.terr++;
  if (B[type].cat === 'proj') { news(nat(n).name + ' beginnt ein Großprojekt: ' + B[type].name + '.', 'proj', i, n); }
  return '';
}
function destroy(b, silent) {
  if (!S.b[b.id]) return;
  S.bAt[b.tile] = 0; delete S.b[b.id]; S.terr++;
  if (B[b.type].store) reroute(b.n);
  if (isMil(b) && !silent) territory();
}
function reroute(n) { for (const b of blds(n)) if (b.type !== 'hq') { b.path = path(b.tile, j => { const c = bl(S.bAt[j]); return c && c !== b && c.n === n && B[c.type].store && c.done; }, n, 1) || path(b.tile, bl(nat(n).hq) ? bl(nat(n).hq).tile : b.tile, -1, 0) || b.path; if (b.ph) { b.ph = 0; b.t = 0; } } }
function demolish(n, id) { const b = bl(id); if (!b || b.n !== n || b.type === 'hq') return; if (isMil(b)) { const g = b.gar; destroy(b); station(n, g, b.tile); } else destroy(b); }

function territory() {
  const mil = Object.values(S.b).filter(b => isMil(b) && b.done), M = N * N, best = new Float32Array(M).fill(-1), nw = new Int8Array(M).fill(-1);
  const keep = new Uint8Array(M);
  for (const b of mil) around(b.tile, B[b.type].r, (j, d) => { if (S.ter[j] && S.own[j] === b.n) { keep[j] = 1; nw[j] = b.n; } });
  for (const b of mil) around(b.tile, B[b.type].r, (j, d) => { if (!S.ter[j] || keep[j]) return; const v = B[b.type].r - d + 1; if (v > best[j]) { best[j] = v; nw[j] = b.n; } });
  /* Ein Feld direkt an einer Stellung gehört immer dieser Stellung. */
  for (const b of mil) around(b.tile, 1.5, j => { if (S.ter[j]) nw[j] = b.n; });
  for (let j = 0; j < M; j++) S.own[j] = nw[j];
  for (const b of Object.values(S.b)) if (!isMil(b) && S.own[b.tile] !== b.n) {
    const o = S.own[b.tile];
    if (o < 0 || B[b.type].cat === 'proj' && !b.done || rnd() < .35) destroy(b, 1); else { const old = b.n; b.n = o; b.ph = 0; b.t = 0; b.moved = 1; if (B[b.type].store) reroute(old); if (B[b.type].cat === 'proj') news(nat(o).name + ' erbeutet ein Großprojekt: ' + B[b.type].name + '.', 'war', b.tile, o); }
  }
  for (const b of Object.values(S.b)) if (b.moved) { delete b.moved; b.path = path(b.tile, j => { const c = bl(S.bAt[j]); return c && c !== b && c.n === b.n && B[c.type].store && c.done; }, b.n, 1) || (bl(nat(b.n).hq) && path(b.tile, bl(nat(b.n).hq).tile, -1, 0)); if (!b.path) destroy(b, 1); }
  S.terr++;
}
const land = n => { let c = 0; for (const o of S.own) if (o === n) c++; return c; };
const landAll = () => { let c = 0; for (const t of S.ter) if (t) c++; return c; };

/* ---------- Kennzahlen ---------- */
const troops = n => { let c = 0; for (const id in S.b) if (S.b[id].n === n) c += S.b[id].gar; for (const id in S.arm) if (S.arm[id].n === n) c += S.arm[id].str; return c; };
const housing = n => blds(n).reduce((a, b) => a + (b.done && B[b.type].house || 0), 0);
const jobs = n => blds(n).reduce((a, b) => a + (b.done && !b.off ? B[b.type].w : 0), 0);
const labour = n => Math.floor(nat(n).pop * .62);
const staff = n => { const j = jobs(n); return j ? Math.min(1, labour(n) / j) : 1; };
const tradeCap = n => 12 + 14 * blds(n).filter(b => b.type === 'markt' && b.done).length;
const atWar = n => S.war[n].some(v => v);
const enemies = n => S.nat.filter(o => S.war[n][o.i] && o.alive).map(o => o.i);
const needOil = n => projOwner('fusion') !== n;
const moralOf = n => .8 + .4 * nat(n).app / 100;
function rel(a, b, d, why) {
  if (a === b || !nat(a).alive || !nat(b).alive) return;
  S.rel[a][b] = clamp(S.rel[a][b] + d, -100, 100);
  if (why) { const w = S.why[a][b], e = w.find(z => z[0] === why); if (e) e[1] += d; else w.push([why, d]); if (w.length > 7) w.sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])).length = 7; }
}
const rel2 = (a, b, d, why) => { rel(a, b, d, why); rel(b, a, d, why); };
/* Stimmungsimpuls: wirkt sofort und klingt ab. g = Gruppenindizes */
function impulse(n, g, d) { for (const k of g) nat(n).mood[k] = clamp(nat(n).mood[k] + d, 0, 100); }
const ALL = [0, 1, 2, 3];

/* ---------- Takt ---------- */
function step() {
  if (S.over && !S.freePlay) return;
  const m0 = month(); S.t += DT;
  const eff = S.nat.map(n => n.alive ? staff(n.i) * (.7 + .5 * n.app / 100) * (n.strike > 0 ? .45 : 1) : 0);
  for (const id in S.b) { const b = S.b[id]; if (b) tickB(b, eff[b.n]); }
  for (const id in S.arm) if (S.arm[id]) tickArmy(S.arm[id]);
  if (typeof aiTick === 'function') for (const n of S.nat) if (n.bot && n.alive) aiTick(n);
  for (const q of S.tele.slice()) if (S.t > q.exp) answer(q.id, -1);
  if (month() !== m0) monthly();
}
function tickB(b, eff) {
  const d = B[b.type], n = nat(b.n);
  if (b.hit > 0) b.hit -= DT;
  if (!b.done) {
    b.t += DT * (d.cat === 'proj' ? .35 + .75 * Math.min(1, eff) : 1);
    if (b.t >= d.bt) {
      if (d.cat === 'proj' && projOwner(b.type) >= 0) { pay(b.n, d.cost, -.5); if (b.n === 0) news('Zu spät: Euer ' + d.name + ' wurde überholt. Die Hälfte des Materials ist gerettet.', 'bad', b.tile, 0); destroy(b); return; }
      b.done = true; b.t = 0;
      if (d.r) territory();
      if (d.store) reroute(b.n);
      if (d.cat === 'proj') finishProject(b);
    }
    return;
  }
  if (!d.t || b.off) return;
  if (b.ph === 0) {                       /* Material holen, arbeiten */
    if (b.t === 0) {
      const inp = d.in || {}, need = Object.keys(inp).filter(g => !(g === 'oel' && !needOil(b.n)));
      b.lack = need.find(g => n.s[g] < inp[g]) || '';
      if (b.lack) return;
      if (b.type === 'kaserne' && (n.pop < 24 || room(b.n) < 2)) { b.lack = n.pop < 24 ? 'Einwohner' : 'Truppenplätze'; return; }
      need.forEach(g => { n.s[g] -= inp[g]; n.flow[g] -= inp[g]; });
    }
    b.t += DT * eff * b.y * (b.type === 'kaserne' && n.draft ? 1.7 : 1);
    if (b.t >= d.t) {
      b.t = 0;
      if (b.type === 'kaserne') { n.pop -= 2; station(b.n, 2, b.tile); n.geld -= 4; } else b.ph = 1;
    }
  } else {                                /* Träger ist unterwegs */
    b.t += DT * 1.7; const len = b.path ? b.path.length - 1 : 1;
    if (b.ph === 1 && b.t >= len) { b.ph = 2; b.t = 0; for (const g in d.out) { n.s[g] += d.out[g]; n.flow[g] += d.out[g]; } }
    else if (b.ph === 2 && b.t >= len) { b.ph = 0; b.t = 0; b.y = yieldAt(b.type, b.tile); }
  }
}
const room = n => blds(n).reduce((a, b) => a + (b.done && isMil(b) ? Math.max(0, B[b.type].cap - b.gar) : 0), 0);
function station(n, k, from) {
  const L = blds(n).filter(b => isMil(b) && b.done).sort((a, b) => dist(a.tile, from) - dist(b.tile, from));
  for (const b of L) { const f = Math.min(k, Math.max(0, B[b.type].cap - b.gar)); b.gar += f; k -= f; if (k <= 0) return; }
  if (L[0]) L[0].gar += k;
}
function finishProject(b) {
  const n = nat(b.n), nm = B[b.type].name;
  news(n.name + ' vollendet ein Großprojekt: ' + nm + '.', 'proj', b.tile, b.n);
  impulse(b.n, ALL, 9);
  for (const o of alive()) if (o.i !== b.n) {
    if (b.type === 'schild') rel(o.i, b.n, -14, 'Schutzschild wirkt bedrohlich');
    if (b.type === 'forum') rel(o.i, b.n, 14, 'Friedenspalast');
    if (projCount(b.n) >= 2) rel(o.i, b.n, -14, 'Wird zu mächtig');
  }
  if (b.type === 'fusion') { S.price.oel *= .5; for (const o of alive()) if (o.i !== b.n && blds(o.i).some(q => q.type === 'oel')) rel(o.i, b.n, -10, 'Ölpreis eingebrochen'); }
  if (projCount(b.n) >= 3) win(b.n, 'Fortschritt', n.name + ' hat drei Großprojekte vollendet und bestimmt, wie die Welt von morgen aussieht.');
}
function win(n, how, text) { if (S.over || S.freePlay) return; S.over = { n, how, text, win: n === 0 }; }

/* ---------- Armeen ---------- */
function sendArmy(n, fromIds, target, share) {
  const T = bl(target); if (!T || !isMil(T)) return 'Ziel nicht gefunden.';
  if (T.n !== n && !S.war[n][T.n]) return 'Ihr seid nicht im Krieg.';
  let sent = 0;
  for (const id of fromIds) {
    const b = bl(id); if (!b || b.n !== n || !b.done || id === target) continue;
    const k = Math.floor(Math.max(0, b.gar - 1) * share); if (k < 1) continue;
    const p = path(b.tile, T.tile, -1, 0); if (!p) continue;
    b.gar -= k; sent += k;
    const a = { id: ++S.id, n, str: k, path: p, pos: 0, tgt: target, home: id, fight: 0 }; S.arm[a.id] = a;
  }
  return sent ? '' : 'Keine Truppen verfügbar. In jeder Stellung bleibt mindestens ein Soldat.';
}
const armTile = a => a.path[Math.min(a.path.length - 1, Math.round(a.pos))];
function casualty(n, k) { const q = nat(n); q.lost += k; q.weary = clamp(q.weary + k * 28 / (q.pop + 40), 0, 100); }
function turnBack(a, home) {
  const L = blds(a.n).filter(b => isMil(b) && b.done).sort((p, q) => dist(p.tile, armTile(a)) - dist(q.tile, armTile(a)));
  const h = bl(home); const b = h && h.n === a.n ? h : L[0]; if (!b) { delete S.arm[a.id]; return; }
  const c = armTile(a); if (c === b.tile) { b.gar += a.str; delete S.arm[a.id]; return; }
  a.path = path(c, b.tile, -1, 0) || [b.tile]; a.pos = 0; a.tgt = b.id; a.fight = 0;
}
function tickArmy(a) {
  a.fight = Math.max(0, a.fight - DT);
  const c = armTile(a);
  for (const id in S.arm) { const o = S.arm[id]; if (o.id > a.id && S.war[a.n][o.n] && dist(armTile(o), c) < 1.3) {
    const la = Math.min(a.str, o.str * .035 * moralOf(o.n) * DT * 4), lo = Math.min(o.str, a.str * .035 * moralOf(a.n) * DT * 4);
    a.str -= la; o.str -= lo; casualty(a.n, la); casualty(o.n, lo); a.fight = o.fight = .6;
    if (o.str < .6) delete S.arm[o.id]; if (a.str < .6) { delete S.arm[a.id]; return; } } }
  const T = bl(a.tgt); if (!T) return turnBack(a);
  if (T.n !== a.n && !S.war[a.n][T.n]) return turnBack(a, a.home);
  const last = a.path.length - 1;
  if (a.pos < last - (T.n === a.n ? 0 : 1)) { if (!a.fight) { const i = armTile(a); a.pos += DT * (S.road[i] ? 1.7 : S.ter[i] === 3 ? .6 : 1.15); } return; }
  if (T.n === a.n) { T.gar += a.str; delete S.arm[a.id]; return; }
  a.fight = .6; T.hit = 1.2;
  if (T.n === 0 && S.t - (T.alarm || -99) > 25) { T.alarm = S.t; news(nat(a.n).name + ' greift euren Standort an: ' + B[T.type].name + '.', 'war', T.tile, a.n); }
  const df = B[T.type].def * (projOwner('schild') === T.n ? 1.35 : 1);
  const la = Math.min(a.str, Math.max(.05, T.gar) * .03 * df * moralOf(T.n) * DT * 4), ld = Math.min(T.gar, a.str * .03 * moralOf(a.n) * DT * 4 + .02);
  a.str -= la; T.gar -= ld; casualty(a.n, la); casualty(T.n, ld);
  if (a.str < .6) { news('Angriff abgewehrt: ' + nat(T.n).name + ' hält gegen ' + nat(a.n).name + '.', a.n === 0 ? 'bad' : 'war', T.tile, T.n); impulse(T.n, [2], 5); impulse(a.n, [2], -4); delete S.arm[a.id]; return; }
  if (T.gar <= .4) capture(a, T);
}
function capture(a, T) {
  const o = T.n, n = a.n;
  T.n = n; T.gar = a.str; T.ph = 0; T.t = T.done ? 0 : T.t; T.done = true; delete S.arm[a.id];
  nat(n).won++; impulse(n, [2], 8); impulse(n, [0], 2); impulse(o, [2], -9); impulse(o, [0, 1, 3], -4);
  S.wstart[n][o] += 1.5;
  if (T.type === 'hq') {
    news(nat(n).name + ' nimmt die Hauptstadt von ' + nat(o).name + ' ein. ' + nat(o).name + ' hört auf zu bestehen.', 'war', T.tile, n);
    T.type = 'festung'; nat(o).alive = false;
    const p = nat(o).pop * .5; nat(n).pop += p; nat(n).geld += Math.max(0, nat(o).geld) * .5;
    for (const id in S.arm) if (S.arm[id].n === o) delete S.arm[id];
    for (const b of blds(o)) { if (isMil(b)) { b.n = n; b.gar = 2; b.done = true; } }
    for (const q of S.nat) { S.war[o][q.i] = S.war[q.i][o] = S.ally[o][q.i] = S.ally[q.i][o] = S.pact[o][q.i] = S.pact[q.i][o] = S.sanc[o][q.i] = S.sanc[q.i][o] = S.deal[o][q.i] = S.deal[q.i][o] = 0; if (q.alive && q.i !== n) rel(q.i, n, -28, 'Hat ' + nat(o).name + ' ausgelöscht'); }
    territory(); for (const b of blds(o)) destroy(b, 1);
    if (o === 0) { S.over = { n, how: 'Eroberung', text: nat(n).name + ' hat deine Hauptstadt eingenommen.', win: false }; return; }
  } else {
    news(nat(n).name + ' erobert von ' + nat(o).name + ': ' + B[T.type].name + '.', o === 0 ? 'bad' : 'war', T.tile, n);
    territory();
  }
  T.path = T.path || [T.tile, T.tile];
  if (land(n) > landAll() * .5) win(n, 'Vorherrschaft', nat(n).name + ' kontrolliert mehr als die Hälfte des Kontinents.');
  if (alive().length === 1) win(n, 'Vorherrschaft', nat(n).name + ' ist der letzte Staat des Kontinents.');
}

/* ---------- Verträge und Krieg ---------- */
function declareWar(a, b, why) {
  if (S.war[a][b] || !nat(a).alive || !nat(b).alive) return;
  const broke = S.pact[a][b] || S.ally[a][b] || S.truce[a][b] > month();
  for (const k of ['pact', 'ally', 'deal']) S[k][a][b] = S[k][b][a] = 0;
  S.war[a][b] = S.war[b][a] = month() + 1; S.wstart[a][b] = S.wstart[b][a] = 0;
  news(nat(a).name + ' erklärt ' + nat(b).name + ' den Krieg' + (why ? ': ' + why : '') + '.', 'war', bl(nat(b).hq).tile, a);
  rel(b, a, -60, 'Kriegserklärung'); rel(a, b, -25, 'Krieg');
  impulse(b, ALL, 7); impulse(b, [2], 9);
  impulse(a, [3], nat(a).foe === b && nat(a).foeT > month() ? -5 : -14); impulse(a, [2], 7); nat(a).aggr = 1;
  for (const o of alive()) if (o.i !== a && o.i !== b) {
    rel(o.i, a, broke ? -26 : S.rel[o.i][b] < -30 ? 4 : -11, broke ? 'Hat einen Vertrag gebrochen' : 'Hat einen Krieg begonnen');
    if (S.ally[o.i][b] && !S.ally[o.i][a]) { if (o.i === 0 && !o.bot) tele(b, 'join', nat(a).name + ' hat uns angegriffen. Wir berufen uns auf unser Bündnis: Steht ihr zu uns?', ['In den Krieg eintreten', 'Neutral bleiben'], a); else if (typeof aiJoins !== 'function' || aiJoins(o, b, a)) declareWar(o.i, a, 'Bündnispflicht gegenüber ' + nat(b).name); else { S.ally[o.i][b] = S.ally[b][o.i] = 0; rel(b, o.i, -35, 'Hat uns im Stich gelassen'); } }
  }
}
function peace(a, b) {
  S.war[a][b] = S.war[b][a] = 0; S.truce[a][b] = S.truce[b][a] = month() + 10;
  rel2(a, b, 22, 'Friedensschluss'); impulse(a, [3, 0], 9); impulse(b, [3, 0], 9);
  news(nat(a).name + ' und ' + nat(b).name + ' schließen Frieden.', 'good', -1, a);
}
function sanction(a, b, on) {
  if (!!S.sanc[a][b] === on) return; S.sanc[a][b] = on ? 1 : 0; S.deal[a][b] = S.deal[b][a] = 0;
  rel(b, a, on ? -18 : 12, on ? 'Sanktionen gegen uns' : 'Sanktionen aufgehoben');
  news(nat(a).name + (on ? ' verhängt Sanktionen gegen ' : ' hebt die Sanktionen auf gegen ') + nat(b).name + '.', on ? 'dipl' : 'good', -1, a);
}
function treaty(kind, a, b) {
  S[kind][a][b] = S[kind][b][a] = 1;
  if (kind === 'ally') S.pact[a][b] = S.pact[b][a] = 1;
  rel2(a, b, { deal: 8, pact: 10, ally: 18 }[kind], { deal: 'Handelsabkommen', pact: 'Nichtangriffspakt', ally: 'Bündnis' }[kind]);
  news(nat(a).name + ' und ' + nat(b).name + ' unterzeichnen: ' + { deal: 'Handelsabkommen', pact: 'Nichtangriffspakt', ally: 'Bündnis' }[kind] + '.', 'good', -1, a);
}
function tele(from, kind, text, opts, arg) {
  if (S.tele.some(q => q.from === from && q.kind === kind)) return;
  S.tele.push({ id: ++S.id, from, kind, text, opts, arg: arg == null ? -1 : arg, exp: S.t + 45 });
}
/* k = gewählte Option, -1 = keine Antwort (zählt als Ablehnung) */
function answer(id, k) {
  const q = S.tele.find(z => z.id === id); if (!q) return; S.tele = S.tele.filter(z => z !== q);
  const f = q.from, yes = k === 0; if (!nat(f).alive) return;
  if (['deal', 'pact', 'ally'].includes(q.kind)) { if (yes && !S.war[0][f]) treaty(q.kind, 0, f); else rel(f, 0, -4, 'Angebot abgelehnt'); }
  if (q.kind === 'peace') { if (yes) { if (S.war[0][f]) peace(0, f); } else rel(f, 0, -5, 'Frieden abgelehnt'); }
  if (q.kind === 'join') { if (yes) declareWar(0, q.arg, 'an der Seite von ' + nat(f).name); else { if (S.ally[0][f]) { S.ally[0][f] = S.ally[f][0] = 0; for (const o of alive()) rel(o.i, 0, o.i === f ? -35 : -8, o.i === f ? 'Hat uns im Stich gelassen' : 'Unzuverlässiger Partner'); } else rel(f, 0, -6, 'Wollte nicht helfen'); } }
  if (q.kind === 'sanc') { if (yes) { sanction(0, q.arg, true); rel(f, 0, 16, 'Gemeinsame Sanktionen'); } else rel(f, 0, -6, 'Wollte nicht mitziehen'); }
  if (q.kind === 'demand') {
    if (yes && nat(0).geld >= q.arg) { nat(0).geld -= q.arg; nat(f).geld += q.arg; impulse(0, [2], -14); rel(f, 0, 14, 'Hat gezahlt'); nat(f).plan = null; news('Ihr zahlt an ' + nat(f).name + '. Die Patrioten toben.', 'bad'); }
    else { rel(f, 0, -12, 'Forderung abgelehnt'); impulse(0, [2], 6); }
  }
  if (q.kind === 'help') { const g = Object.keys(q.arg)[0], v = q.arg[g]; if (yes && nat(0).s[g] >= v) { nat(0).s[g] -= v; nat(f).s[g] += v; rel(f, 0, 20, 'Hilfe in der Not'); impulse(0, [3], 5); } else rel(f, 0, -5, 'Hilfe verweigert'); }
}

/* ---------- Handel: feste Regeln, für alle gleich ---------- */
const openTo = (a, b) => a !== b && nat(a).alive && nat(b).alive && !S.war[a][b] && !S.sanc[a][b] && !S.sanc[b][a];
function trade() {
  const canal = projOwner('kanal'), cap = S.nat.map(n => tradeCap(n.i)), inc = S.nat.map(() => 0);
  for (const n of S.nat) { n.partner = {}; n.tr = {}; }
  const log = (n, g, q) => { nat(n).tr[g] = (nat(n).tr[g] || 0) + q; };
  let vol = 0;
  for (const g of GK) {
    const p = S.price[g], sell = [], buy = []; let sup = 0, dem = 0;
    for (const n of alive()) {
      const s = Math.floor(Math.max(0, n.s[g] - n.sell[g])), b = Math.ceil(Math.max(0, n.buy[g] - n.s[g]));
      if (s > 0) { sell.push([n.i, s]); sup += s; } else if (b > 0) { buy.push([n.i, b]); dem += b; }
    }
    buy.sort((a, b) => nat(b[0]).geld - nat(a[0]).geld);
    for (const e of buy) for (const f of sell.filter(f => openTo(e[0], f[0])).sort((x, y) => S.rel[y[0]][e[0]] - S.rel[x[0]][e[0]])) {
      const u = p * (S.deal[e[0]][f[0]] ? .9 : 1), q = Math.floor(Math.min(e[1], f[1], cap[e[0]], cap[f[0]], Math.max(0, nat(e[0]).geld) / u)); if (q < 1) continue;
      e[1] -= q; f[1] -= q; cap[e[0]] -= q; cap[f[0]] -= q; vol += q;
      nat(e[0]).s[g] += q; nat(f[0]).s[g] -= q; nat(e[0]).geld -= q * u; nat(f[0]).geld += q * u * (S.deal[e[0]][f[0]] ? 1.2 : 1); inc[f[0]] += q * u; inc[e[0]] -= q * u;
      if (canal >= 0) nat(canal).geld += q * u * .1;
      nat(e[0]).partner[f[0]] = (nat(e[0]).partner[f[0]] || 0) + q; nat(f[0]).partner[e[0]] = (nat(f[0]).partner[e[0]] || 0) + q;
      log(e[0], g, q); log(f[0], g, -q);
      rel2(e[0], f[0], .25, 'Handel');
    }
    /* Übersee: teuer im Einkauf, schlecht im Verkauf, bei Weltrats-Sanktionen gesperrt */
    for (const e of buy) { const n = nat(e[0]); if (n.gsanc > month()) continue; const u = p * 1.6, q = Math.floor(Math.min(e[1], cap[e[0]], 6, Math.max(0, n.geld) / u)); if (q > 0) { n.s[g] += q; n.geld -= q * u; inc[e[0]] -= q * u; cap[e[0]] -= q; log(e[0], g, q); } }
    for (const f of sell) { const n = nat(f[0]); if (n.gsanc > month()) continue; const q = Math.floor(Math.min(f[1], cap[f[0]], 8)), u = p * .55; if (q > 0) { n.s[g] -= q; n.geld += q * u; inc[f[0]] += q * u; cap[f[0]] -= q; log(f[0], g, -q); } }
    const base = GOODS[g][1] * (g === 'oel' && projOwner('fusion') >= 0 ? .55 : 1);
    S.price[g] = clamp(p * (1 + clamp((dem - sup) / (dem + sup + 12), -1, 1) * .07) + (base - p) * .04, base * .45, base * 2.6);
  }
  S.nat.forEach((n, i) => { n.tradeV = n.tradeV * .7 + (tradeCap(i) - cap[i]) * .3; n.inc.trade = inc[i]; });
}

/* ---------- Monatswechsel ---------- */
function monthly() {
  const m = month();
  trade();
  const pw = S.nat.map(n => n.alive ? troops(n.i) : 0), avg = pw.reduce((a, b) => a + b, 0) / Math.max(1, alive().length);
  for (const n of alive()) people(n, pw[n.i], avg);
  for (const a of alive()) for (const b of alive()) if (a !== b) {
    S.rel[a.i][b.i] *= .985; for (const w of S.why[a.i][b.i]) w[1] *= .97; S.why[a.i][b.i] = S.why[a.i][b.i].filter(w => Math.abs(w[1]) > .8);
    if (a.i < b.i) { if (S.ally[a.i][b.i]) rel2(a.i, b.i, .8); for (const c of alive()) if (S.war[a.i][c.i] && S.war[b.i][c.i]) rel2(a.i, b.i, 1.5, 'Gemeinsamer Feind'); }
  }
  if (typeof aiMonth === 'function') for (const n of alive()) if (n.bot) aiMonth(n);
  if (m % 12 === 6 && m > 10) council();
  if (S.promise && m >= S.promise.due) { const ok = promiseOk(S.promise); impulse(0, ALL, ok ? 7 : -13); nat(0).cred = clamp(nat(0).cred + (ok ? .25 : -.4), .1, 1); news(ok ? 'Versprechen gehalten: ' + PROMISE[S.promise.k].t + '. Das Volk vertraut euch.' : 'Versprechen gebrochen: ' + PROMISE[S.promise.k].t + '. Das Vertrauen bröckelt.', ok ? 'good' : 'bad'); S.promise = null; }
  if (!nat(0).bot && m > 5 && m % 4 === 1 && !S.ev && !S.council && rnd() < .8) pickEvent();
}
function people(n, power, avg) {
  const i = n.i, m = month();
  /* Versorgung */
  const eat = n.pop * .1 + power * .05; n.inc.eat = eat;
  if (n.s.nahrung >= eat) { n.s.nahrung -= eat; n.hunger = Math.max(0, n.hunger - .34); } else { n.hunger = clamp(n.hunger + .4 * (1 - n.s.nahrung / eat) + .1, 0, 1); n.s.nahrung = 0; }
  n.exp = Math.min(.06, n.exp + (n.goods > .8 ? .0011 : .0003));            /* Gewöhnung: Wohlstand wird erwartet */
  const want = n.pop * n.exp, got = Math.min(want, n.s.gueter); n.s.gueter -= got; n.goods = n.goods * .5 + (want ? got / want : 0) * .5; n.want = want;
  const lab = labour(i), job = jobs(i), emp = Math.min(lab, job), un = lab ? 1 - emp / lab : 0, cap = housing(i); n.un = un;
  const tax = (emp * 2.1 + n.pop * .2) * TAX[n.tax] / 100 + got * 3, up = power * .3 + n.pop * .07 * n.soc + blds(i).length * .15;
  n.geld += tax - up; n.inc.tax = tax; n.inc.up = up;
  if (n.geld < 0) { impulse(i, [0, 1, 2], -4); if (n.geld < -40 && power > 5) { const b = blds(i).filter(b => b.gar > 3).sort((a, b) => b.gar - a.gar)[0]; if (b) { b.gar -= 2; n.pop += 2; } if (i === 0 && m % 3 === 0) news('Die Kasse ist leer. Soldaten desertieren.', 'bad'); } n.geld = Math.max(n.geld, -120); }
  /* Bevölkerung */
  const gr = n.hunger > .3 ? -n.pop * .03 * n.hunger : n.pop < cap ? Math.min(cap - n.pop, .5 + n.pop * .035 * clamp((n.app - 25) / 35, 0, 1.4)) : 0;
  n.pop = Math.max(8, n.pop + gr); n.gr = gr;
  if (n.pop > cap) n.pop = Math.max(cap, n.pop - 1.5);
  /* Kriegsmüdigkeit */
  const wars = enemies(i).length; n.weary = clamp(n.weary + (wars ? .9 * wars * (n.aggr ? 1.2 : .7) : -3.5), 0, 100); if (!wars) n.aggr = 0;
  n.cred = clamp(n.cred + .025, 0, 1); if (n.strike > 0) n.strike--;
  /* Stimmung je Gruppe: Zielwert aus Ursachen, dazu Ansteckung und Schwung */
  const tx = TAX[n.tax], sch = Math.min(1, blds(i).filter(b => b.type === 'schule' && b.done).length * 60 / n.pop), sanc = S.nat.filter(o => o.alive && S.sanc[o.i][i]).length, foe = n.foeT > m;
  const pacts = S.pact[i].reduce((a, b) => a + b, 0), pc = projCount(i), crowd = clamp((n.pop / cap - .93) * 60, 0, 4), rat = clamp(power / Math.max(8, avg), .2, 2);
  const W = [
    [['Versorgung mit Nahrung', n.hunger > .05 ? -34 * n.hunger : 5], ['Arbeitslosigkeit', -Math.max(0, un - .12) * 32], ['Güter im Alltag', n.goods * 15 - (m > 14 ? 6 : 1)], ['Steuern', (25 - tx) * .45], ['Sozialausgaben', n.soc * 3.5 - 2], ['Bürgerzentren', sch * 6], ['Enge Wohnungen', -crowd], ['Kriegsmüdigkeit', -n.weary * .22]],
    [['Steuern', (25 - tx) * .7], ['Handel', clamp(n.tradeV * .45, 0, 12)], ['Sanktionen gegen uns', -sanc * 5 - (n.gsanc > m ? 8 : 0)], ['Leere Kasse', n.geld < 0 ? -9 : 0], ['Großprojekte', pc * 5], ['Streiks', n.strike ? -7 : 0], ['Kriegslage', -wars * 3], ['Kaufkraft', n.goods * 5]],
    [['Stärke der Armee', clamp((rat - .8) * 14, -9, 12)], ['Eroberungen', Math.min(10, n.won * 2.5)], ['Großprojekte', pc * 5], ['Feindbild', foe ? 7 : 0], ['Wehrpflicht', n.draft ? 4 : 0], ['Kriegsmüdigkeit', -n.weary * .1]],
    [['Pressefreiheit', [7, -4, -15][n.press]], ['Bürgerzentren', sch * 9], ['Krieg', wars ? (n.aggr ? -13 : -5) : 3], ['Wehrpflicht', n.draft ? -9 : 0], ['Verträge', Math.min(8, pacts * 3)], ['Sozialausgaben', n.soc * 2 - 1], ['Kriegsmüdigkeit', -n.weary * .2], ['Feindbild', foe ? -5 : 0]]
  ];
  const mean = GROUPS.reduce((a, g, k) => a + g.share * n.mood[k], 0), wave = clamp((mean - n.prev) * .22, -3, 3); n.prev = mean; n.wave = wave;
  for (let k = 0; k < 4; k++) { let t = 51 + (i && n.bot ? 3 : 0); for (const w of W[k]) t += w[1]; n.mood[k] = clamp(n.mood[k] + (t - n.mood[k]) * .16 + (mean - n.mood[k]) * .07 + wave, 0, 100); n.why[k] = W[k].filter(w => Math.abs(w[1]) >= .8).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); }
  n.app = GROUPS.reduce((a, g, k) => a + g.share * n.mood[k], 0); n.hist.push(Math.round(n.app)); if (n.hist.length > 48) n.hist.shift();
  const low = Math.min(n.mood[0], n.mood[1]); if (low < 27 && !n.strike && rnd() < .3) { n.strike = 3; news('Generalstreik in ' + n.name + '. Die Betriebe laufen auf halber Kraft.', i ? 'info' : 'bad', bl(n.hq).tile, i); }
  if (n.app < 22) { n.warn++; if (i === 0 && !n.bot) news('Aufstand droht: Bleibt die Zustimmung so niedrig, wird die Regierung in ' + (5 - n.warn) + ' Monaten gestürzt.', 'bad'); if (n.warn >= 5) fall(n, 'Umsturz'); } else n.warn = 0;
  if (m === n.elect) election(n);
  else if (i === 0 && !n.bot && n.elect - m === 6) news('In sechs Monaten wird gewählt. Umfragen: ' + Math.round(n.app + n.press * 3) + ' %.', 'info');
}
function election(n) {
  const v = clamp(n.app + n.press * 3 + (rnd() - .5) * 4, 1, 99); n.elect = month() + 24; n.lastVote = v;
  if (v >= 50) { news('Wahl in ' + n.name + ': Die Regierung bleibt mit ' + v.toFixed(1).replace('.', ',') + ' % im Amt.', n.i ? 'info' : 'good', -1, n.i); if (n.i === 0) impulse(0, ALL, 3); }
  else fall(n, 'Wahl', v);
}
function fall(n, how, v) {
  n.warn = 0;
  if (n.i === 0 && !n.bot) { S.over = { n: -1, how: how === 'Wahl' ? 'Abgewählt' : 'Gestürzt', text: how === 'Wahl' ? 'Nur ' + v.toFixed(1).replace('.', ',') + ' % haben für dich gestimmt. Deine Zeit im Amt ist vorbei.' : 'Das Volk hat den Regierungssitz gestürmt. Deine Regierung ist Geschichte.', win: false }; return; }
  const l = LATER[Math.floor(rnd() * LATER.length)]; news(how + ' in ' + n.name + ': ' + n.leader + ' verliert die Macht. Neue Führung: ' + l + '.', 'dipl', bl(n.hq).tile, n.i);
  n.leader = l; n.mood = n.mood.map(x => Math.max(x, 57)); n.app = n.prev = 57; n.weary *= .4; n.plan = null; n.tax = 2; n.press = 0; n.elect = month() + 24;
  for (const e of enemies(n.i)) { if (!nat(e).bot) tele(n.i, 'peace', 'Die neue Regierung will das Blutvergießen beenden. Nehmt ihr den Frieden an?', ['Frieden schließen', 'Weiterkämpfen']); else if (rnd() < .6) peace(n.i, e); }
  for (const o of alive()) if (o !== n) { S.rel[o.i][n.i] *= .6; S.rel[n.i][o.i] *= .6; }
}

/* ---------- Regieren: Reden, Versprechen, Kampagnen ---------- */
const PROMISE = {
  haus: { t: 'Wohnraum für alle', d: 'In 10 Monaten mindestens 12 freie Wohnplätze.', ok: () => housing(0) - nat(0).pop >= 12 },
  arbeit: { t: 'Arbeit für alle', d: 'In 10 Monaten höchstens 8 % Arbeitslose.', ok: () => (nat(0).un || 0) <= .08 },
  frieden: { t: 'Frieden', d: 'In 10 Monaten kein Krieg.', ok: () => !atWar(0) },
  gueter: { t: 'Volle Regale', d: 'In 10 Monaten Güterversorgung über 80 %.', ok: () => nat(0).goods >= .8 }
};
const promiseOk = p => PROMISE[p.k].ok();
function promise(k) { if (S.promise) return 'Erst das laufende Versprechen einlösen.'; S.promise = { k, due: month() + 10 }; impulse(0, ALL, Math.round(8 * nat(0).cred)); news('Rede ans Volk: Ihr versprecht „' + PROMISE[k].t + '“.', 'info'); return ''; }
function campaign(n, kind, foe) {
  const q = nat(n); if (!has(n, 'medien')) return 'Dafür brauchst du ein Medienhaus.'; if (q.geld < 60) return 'Eine Kampagne kostet 60 Geld.'; if (q.campT > month()) return 'Die letzte Kampagne läuft noch.';
  q.geld -= 60; q.campT = month() + 4; const lie = q.hunger > .2 || q.app < 38, e = 9 * q.cred * (lie ? .4 : 1) * (1 + .15 * q.press);
  if (kind === 'mut') impulse(n, ALL, e); else { q.foe = foe; q.foeT = month() + 10; impulse(n, [2], e * 1.3); impulse(n, [0], e * .5); impulse(n, [3], -4); q.weary *= .75; rel(foe, n, -14, 'Hetze gegen uns'); }
  q.cred = clamp(q.cred - (lie ? .35 : .2), .1, 1); if (n === 0) news(lie ? 'Die Kampagne verpufft: Die Leute sehen, dass es anders ist.' : 'Die Kampagne wirkt. Aber jede weitere wird weniger geglaubt.', lie ? 'bad' : 'info'); return '';
}
function meddle(n, t) {
  const q = nat(n); if (!has(n, 'medien')) return 'Dafür brauchst du ein Medienhaus.'; if (q.geld < 90) return 'Eine Einflusskampagne kostet 90 Geld.'; if (q.medT > month()) return 'Deine Agenten brauchen noch Zeit.';
  q.geld -= 90; q.medT = month() + 6; const d = 7 + (nat(t).app < 50 ? 4 : 0); impulse(t, ALL, -d * [1, .8, .55][nat(t).press]);
  const caught = rnd() < .38; if (caught) { rel(t, n, -28, 'Einmischung aufgeflogen'); for (const o of alive()) if (o.i !== n && o.i !== t) rel(o.i, n, -7, 'Mischt sich im Ausland ein'); impulse(n, [3], -6); news('Aufgeflogen: ' + nat(n).name + ' hat in ' + nat(t).name + ' Stimmung gemacht.', n ? 'dipl' : 'bad', -1, n); }
  else if (n === 0) news('Eure Einflusskampagne in ' + nat(t).name + ' wirkt. Niemand ahnt etwas.', 'good'); else if (t === 0) news('In sozialen Netzwerken kippt plötzlich die Stimmung gegen euch. Woher das kommt, ist unklar.', 'bad'); return '';
}

/* ---------- Weltrat ---------- */
const votes = n => projOwner('forum') === n ? 2 : 1;
function propText(p) { return p.k === 'sanc' ? 'Sanktionen gegen ' + nat(p.t).name + ' für 12 Monate' : p.k === 'peace' ? 'Waffenstillstand zwischen ' + nat(p.t).name + ' und ' + nat(p.u).name : p.k === 'lead' ? 'Vorsitz des Weltrats für ' + nat(p.t).name : 'Hilfsfonds für ' + nat(p.t).name; }
function council() {
  let p = S.prop; S.prop = null;
  if (p && (!nat(p.t).alive || p.u != null && (!nat(p.u).alive || !S.war[p.t][p.u]))) p = null;
  if (!p) {
    const c = [], A = alive();
    for (const a of A) { const hate = A.filter(o => o !== a && S.rel[o.i][a.i] < -22); if (hate.length >= 2 && a.gsanc <= month()) c.push([hate.length * 2 + (a.aggr ? 2 : 0), { k: 'sanc', t: a.i, by: hate[0].i }]); if (a.hunger > .3) c.push([3, { k: 'aid', t: a.i, by: a.i }]); for (const b of A) if (a.i < b.i && S.war[a.i][b.i] && month() - S.war[a.i][b.i] > 5) c.push([4, { k: 'peace', t: a.i, u: b.i, by: A.find(o => o !== a && o !== b) ? A.find(o => o !== a && o !== b).i : a.i }]); if (a.bot && projOwner('forum') === a.i) c.push([3.5, { k: 'lead', t: a.i, by: a.i }]); }
    if (!c.length) return; p = c.sort((x, y) => y[0] - x[0])[0][1];
  }
  S.council = p; if (nat(0).bot) councilVote(0, 1);
}
/* v: 1 dafür, -1 dagegen, 0 Enthaltung; auto = Bot-Partie */
function councilVote(v, auto) {
  const p = S.council; if (!p) return null; S.council = null; let yes = 0, no = 0; const L = [];
  for (const n of alive()) {
    let w = n.i === 0 && !auto ? v : councilMind(n.i, p); if (w > 0) yes += votes(n.i); else if (w < 0) no += votes(n.i); L.push([n.i, w]);
    if (n.i !== p.t && p.t !== undefined && w && p.k !== 'peace') rel(p.t, n.i, (p.k === 'sanc' ? -10 : 8) * w, 'Stimme im Weltrat');
  }
  const need = p.k === 'lead' ? 2 : 1, ok = yes > no * need && yes >= 2;
  if (ok) {
    if (p.k === 'sanc') { nat(p.t).gsanc = month() + 12; for (const [i, w] of L) if (w > 0 && i !== p.t) { S.sanc[i][p.t] = 1; S.deal[i][p.t] = S.deal[p.t][i] = 0; } impulse(p.t, [1], -8); impulse(p.t, [2], 4); }
    if (p.k === 'peace') peace(p.t, p.u);
    if (p.k === 'aid') { for (const [i, w] of L) if (w > 0 && i !== p.t) { const q = Math.min(12, nat(i).s.nahrung * .2); nat(i).s.nahrung -= q; nat(p.t).s.nahrung += q; } }
    if (p.k === 'lead') win(p.t, 'Diplomatie', nat(p.t).name + ' übernimmt mit Zweidrittelmehrheit den Vorsitz des Weltrats.');
  }
  news('Weltrat: ' + propText(p) + ' ' + (ok ? 'angenommen' : 'abgelehnt') + ' (' + yes + ' zu ' + no + ').', 'dipl', -1, p.t);
  return { p, ok, yes, no, L };
}
function councilMind(i, p) {
  const r = S.rel[i][p.t];
  if (p.k === 'sanc') { if (i === p.t) return -1; const dep = (nat(i).partner && nat(i).partner[p.t] || 0) * 1.3; return S.ally[i][p.t] ? -1 : r + dep < -14 ? 1 : r + dep > 6 ? -1 : 0; }
  if (p.k === 'peace') { if (i === p.t || i === p.u) return nat(i).weary > 18 || troops(i) < troops(i === p.t ? p.u : p.t) * .9 ? 1 : -1; return 1; }
  if (p.k === 'lead') return i === p.t ? 1 : r > 32 || S.ally[i][p.t] ? 1 : r < 14 ? -1 : 0;
  return i === p.t || r > -15 ? 1 : -1;
}

/* ---------- Ereignisse mit Entscheidung (nur Mensch) ---------- */
const w0 = () => alive().filter(n => n.i); const pickN = f => { const L = w0().filter(f || (() => 1)); return L.length ? L[Math.floor(rnd() * L.length)].i : -1; };
const EV = {
  duerre: { c: () => blds(0).filter(b => b.type === 'farm').length > 1, t: 'Dürre', x: () => 'Die Ernte verdorrt auf den Feldern. Schon werden die ersten Vorräte gehortet.', o: [['Vorräte freigeben (−20 Nahrung)', () => { nat(0).s.nahrung = Math.max(0, nat(0).s.nahrung - 20); impulse(0, [0], 4); }], ['Rationieren und erklären', () => { impulse(0, [0], -7); impulse(0, [3], -2); }], ['Teuer im Ausland kaufen (−80 Geld)', () => { nat(0).geld -= 80; nat(0).s.nahrung += 15; impulse(0, [0, 1], 3); }]] },
  leak: { c: () => month() > 12, t: 'Geheime Protokolle', x: () => 'Eine Zeitung will Protokolle aus deinem Kabinett drucken. Darin nennst du Wähler „leicht lenkbar“.', o: [['Druck zulassen und sich entschuldigen', () => { impulse(0, ALL, -4); impulse(0, [3], 12); nat(0).cred = clamp(nat(0).cred + .15, 0, 1); }], ['Bericht verbieten', () => { impulse(0, [3], -14); if (rnd() < .5) { impulse(0, ALL, -7); news('Das Verbot fliegt auf. Jetzt liest es erst recht jeder.', 'bad'); } }], ['Als Fälschung abtun', () => { if (rnd() < .5) { impulse(0, ALL, -9); nat(0).cred *= .6; news('Experten bestätigen: Die Protokolle sind echt.', 'bad'); } else news('Die meisten glauben euch. Vorerst.', 'info'); }]] },
  flucht: { c: () => S.nat.some((n, i) => i && n.alive && atWar(i)), n: () => pickN(n => atWar(n.i)), t: 'Flüchtende an der Grenze', x: n => 'Familien aus ' + nat(n).name + ' bitten um Aufnahme.', o: [['Aufnehmen (+10 Einwohner)', n => { nat(0).pop += 10; impulse(0, [3], 9); impulse(0, [2], -6); rel(n, 0, 10, 'Hat Menschen aufgenommen'); }], ['Nur Hilfsgüter schicken (−12 Nahrung)', n => { nat(0).s.nahrung = Math.max(0, nat(0).s.nahrung - 12); impulse(0, [3], 2); rel(n, 0, 6, 'Hilfsgüter'); }], ['Grenze schließen', n => { impulse(0, [3], -11); impulse(0, [2], 6); rel(n, 0, -8, 'Hat die Grenze geschlossen'); }]] },
  grenze: { c: () => w0().some(n => !S.war[0][n.i]), n: () => w0().filter(n => !S.war[0][n.i]).sort((a, b) => S.rel[a.i][0] - S.rel[b.i][0])[0].i, t: 'Schüsse an der Grenze', x: n => 'Eine Patrouille aus ' + nat(n).name + ' hat auf deine Leute geschossen. Auf den Straßen fordern Tausende eine Antwort.', o: [['Gemeinsam untersuchen', n => { rel(n, 0, 12, 'Besonnen im Grenzstreit'); impulse(0, [2], -8); impulse(0, [3], 5); }], ['Entschuldigung verlangen', n => { impulse(0, [2], 4); if (S.rel[n][0] > -10) { rel(n, 0, -4, 'Grenzstreit'); impulse(0, ALL, 4); news(nat(n).name + ' entschuldigt sich.', 'good'); } else { rel(n, 0, -12, 'Grenzstreit'); news(nat(n).name + ' weist jede Schuld von sich.', 'bad'); } }], ['Vergeltung anordnen', n => { rel(n, 0, -26, 'Vergeltungsschlag'); impulse(0, [2], 11); impulse(0, [3], -9); }]] },
  streik: { c: () => blds(0).filter(b => B[b.type].in).length > 1, t: 'Lohnforderung', x: () => 'Die Belegschaften der Werke verlangen mehr Lohn. Am Montag stehen die Bänder still, wenn nichts passiert.', o: [['Nachgeben (−70 Geld)', () => { nat(0).geld -= 70; impulse(0, [0], 9); impulse(0, [1], -5); }], ['Verhandeln', () => { impulse(0, [0], 1); impulse(0, [1], -1); if (rnd() < .4) { nat(0).strike = 2; news('Die Verhandlungen scheitern. Es wird gestreikt.', 'bad'); } }], ['Hart bleiben', () => { nat(0).strike = 3; impulse(0, [0], -9); impulse(0, [1], 7); }]] },
  geruecht: { c: () => month() > 8, t: 'Ein Gerücht geht um', x: () => 'Angeblich werden Banken und Lager bald leer sein. Das stimmt nicht, aber die Schlangen werden länger.', o: [['Zahlen offenlegen', () => { if (nat(0).geld > 100 && nat(0).s.nahrung > 20) { impulse(0, ALL, 5); nat(0).cred = clamp(nat(0).cred + .1, 0, 1); news('Die Lager sind voll, jeder kann es sehen. Das Gerücht ist tot.', 'good'); } else { impulse(0, ALL, -8); news('Die Zahlen geben dem Gerücht recht. Panik.', 'bad'); } }], ['Ignorieren', () => { if (rnd() < .5) { impulse(0, ALL, -7); news('Aus dem Gerücht wird ein Ansturm.', 'bad'); } }], ['Verbreiter verhaften', () => { impulse(0, [2], 4); impulse(0, [3], -11); }]] },
  gipfel: { c: () => alive().length > 2, n: () => w0().sort((a, b) => S.rel[b.i][0] - S.rel[a.i][0])[0].i, t: 'Einladung zum Gipfel', x: n => nat(n).name + ' lädt zum Wirtschaftsgipfel. Dabei sein kostet, fehlen auch.', o: [['Große Delegation (−60 Geld)', n => { nat(0).geld -= 60; w0().forEach(o => rel(o.i, 0, o.i === n ? 14 : 6, 'Gipfeltreffen')); impulse(0, [1], 5); }], ['Botschafter schicken', n => rel(n, 0, 3, 'Gipfeltreffen')], ['Absagen', n => { rel(n, 0, -9, 'Gipfel abgesagt'); impulse(0, [2], 3); }]] },
  helden: { c: () => nat(0).lost > 15, t: 'Die Toten des Krieges', x: () => 'Angehörige der Gefallenen ziehen schweigend durch die Hauptstadt. Alle sehen auf dich.', o: [['Mitgehen', () => { impulse(0, ALL, 4); nat(0).weary *= .7; }], ['Heldendenkmal bauen (−50 Geld)', () => { nat(0).geld -= 50; impulse(0, [2], 9); impulse(0, [3], -3); nat(0).weary *= .85; }], ['Marsch auflösen', () => { impulse(0, ALL, -8); nat(0).weary = clamp(nat(0).weary + 10, 0, 100); }]] },
  investor: { c: () => nat(0).tradeV > 4, n: () => pickN(n => !S.war[0][n.i]), t: 'Angebot aus dem Ausland', x: n => 'Ein Konzern aus ' + (n > 0 ? nat(n).name : 'Übersee') + ' will Anteile an deinen Werken kaufen.', o: [['Verkaufen (+180 Geld)', () => { nat(0).geld += 180; impulse(0, [2], -9); impulse(0, [0], -3); impulse(0, [1], 5); }], ['Ablehnen', n => { impulse(0, [2], 4); if (n > 0) rel(n, 0, -4, 'Investition abgelehnt'); }]] },
  forscher: { c: () => month() > 16, t: 'Durchbruch im Labor', x: () => 'Junge Forscher haben ein neues Verfahren entwickelt. Andere Staaten bieten viel Geld dafür.', o: [['Mit der Welt teilen', () => { w0().forEach(o => rel(o.i, 0, 9, 'Hat Wissen geteilt')); impulse(0, [3], 6); }], ['Verkaufen (+140 Geld)', () => { nat(0).geld += 140; impulse(0, [1], 4); }], ['Für die Rüstung nutzen (+12 Waffen)', () => { nat(0).s.waffen += 12; impulse(0, [3], -5); w0().forEach(o => rel(o.i, 0, -4, 'Aufrüstung')); }]] }
};
function pickEvent() {
  const m = month(), L = Object.keys(EV).filter(k => (S.evDone[k] || -99) < m - 26 && EV[k].c()); if (!L.length) return;
  const k = L[Math.floor(rnd() * L.length)], n = EV[k].n ? EV[k].n() : -1; if (EV[k].n && n < 0 && k !== 'investor') return;
  S.evDone[k] = m; S.ev = { k, n };
}
function chooseEvent(i) { const e = S.ev; if (!e) return; S.ev = null; EV[e.k].o[i][1](e.n); }
