/* Volldampf 1.1 – Spiellogik (ohne Anzeige) */
'use strict';
if (typeof module !== 'undefined') Object.assign(globalThis, require('./daten.js'));

let CFG = JSON.parse(JSON.stringify(STANDARD));
CFG.waren = {}; // Änderungen aus der Verwaltung: {ware:{p,z}}
let S = null;
let jetztRuhig = false; // true während der Offline-Rechnung
let melde = () => {};

const W = k => WAREN[k];
const preisBasis = k => (CFG.waren[k] && CFG.waren[k].p) || W(k).p;
const zeitBasis = k => (CFG.waren[k] && CFG.waren[k].z) || W(k).z;

function neuesSpiel() {
  const lager = {}, gesamt = {};
  for (const k in WAREN) { lager[k] = 0; gesamt[k] = 0; }
  S = {
    v: 1, geld: 0, verdient: 0, lager, gesamt, maschinen: {}, plaetze: 6,
    kh: { lvl: 0, kohle: 0 }, ausbau: { hand: 0, merk: 0, lager: 0, band: 0, spar: 0 }, nacht: 0,
    leute: { haendler: 0, mechanik: 0, heizer: 0, erfinderin: 0 }, mechanikAn: null,
    hand: [], handProg: 0, handLaeuft: false,
    auftraege: [], auftragZeit: 60, auftraegeFertig: 0,
    schau: { runde: 0, nr: 0, drin: {}, auto: false, fertig: 0 },
    start: Date.now(), zuletzt: Date.now(), spielzeit: 0, ziel: 0, id: 1
  };
  baue('holz', 'f_holz', true);
  baue('kupfererz', 'f_kupfererz', true);
  return S;
}

/* ---------- Werte ---------- */
const ruhm = () => 1 + S.schau.fertig * RUHM_JE / 100;
const kosten = x => Math.ceil(x * CFG.kostenFaktor);
const rabatt = () => 1 - 0.03 * S.leute.erfinderin;
const lagerMax = () => Math.floor(60 * Math.pow(1.5, S.ausbau.lager));
const bandRate = () => 1 * Math.pow(1.4, S.ausbau.band) * CFG.tempo;
const tragRate = () => bandRate() * CFG.tragAnteil / 100;
const handMax = () => CFG.handMax + CFG.handJeStufe * S.ausbau.merk;
const handTempo = () => 1 + 0.2 * S.ausbau.hand;

function welle(k, t) {
  if (jetztRuhig) return 0;
  let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) % 997;
  const m = (t || Date.now()) / 60000;
  return (Math.sin(m / 7 + h) + Math.sin(m / 17 + h * 2.3)) / 2;
}
const preis = (k, t) => preisBasis(k) * CFG.preisFaktor * (1 + CFG.preisSchwankung / 100 * welle(k, t)) * (1 + 0.04 * S.leute.haendler) * ruhm();

const stufenTempo = l => (1 + 0.25 * l) * Math.pow(1.5, Math.floor(l / 10));
/* Tempo der Maschine ohne Bedienung */
const maschTempo = m => stufenTempo(m.lvl) * CFG.tempo * ruhm();
function bedienTempo(m) {
  let v = HELFER[m.auto].v;
  if (S.mechanikAn === m.id && S.leute.mechanik) v = Math.max(v, 1) * (1.5 + 0.25 * S.leute.mechanik);
  return v;
}
const ausbeute = m => 1 + 0.05 * m.yld;
const menge = m => (W(m.prod).a || 1) * ausbeute(m);
/* Stück pro Sekunde bei voller Fahrt */
const vollRate = m => bedienTempo(m) * maschTempo(m) / zeitBasis(m.prod) * menge(m);
function dampfBedarf(m) {
  const b = [1, 1, 2, 4, 9][W(m.prod).s], h = Math.max(1, HELFER[m.auto].d);
  return b * h * Math.pow(stufenTempo(m.lvl), 0.7) * CFG.dampfFaktor * (1 - 0.04 * S.ausbau.spar);
}
const khDampf = l => l ? 25 * l * Math.pow(1.22, l - 1) : 0;
const khKap = () => khDampf(S.kh.lvl) * (1 + 0.06 * S.leute.heizer);
const khMax = () => 60 + 60 * S.kh.lvl * Math.pow(1.2, S.kh.lvl);
const puffer = m => Math.max(10, Math.ceil(bedienTempo(m) * maschTempo(m) / zeitBasis(m.prod) * 30)); // in Durchgängen
const ausMax = m => Math.ceil(puffer(m) * menge(m));

/* ---------- Kosten ---------- */
const kBau = p => kosten(W(p).k);
const kTempo = m => kosten(Math.max(20, W(m.prod).k * 0.5) * Math.pow(1.45, m.lvl) * rabatt());
const kAusbeute = m => kosten(Math.max(60, W(m.prod).k * 1.5) * Math.pow(1.7, m.yld) * rabatt());
const kAusbau = a => kosten(AUSBAU[a].k * Math.pow(AUSBAU[a].w, S.ausbau[a]) * rabatt());
const kKessel = () => kosten(1200 * Math.pow(2.05, S.kh.lvl) * (S.kh.lvl ? rabatt() : 1));
const kPlatz = () => kosten(PLATZ_KOSTEN[S.plaetze] || 0);
const anzahlBaender = () => Object.values(S.maschinen).reduce((a, m) => a + m.ziele.length, 0);
const kBand = () => kosten(40 * Math.pow(1.13, anzahlBaender()));
const kLeute = l => kosten(LEUTE[l].k * Math.pow(3.2, S.leute[l]));
const YLD_MAX = 20;

function zahle(x) { if (S.geld < x) return false; S.geld -= x; return true; }
function verdiene(x) { S.geld += x; S.verdient += x; }
const einnahme = { summe: 0, zeit: 0, proMin: 0 };

/* ---------- Orte in der Halle ---------- */
/* Die Halle wächst mit: nur so viele Reihen, wie Plätze offen sind */
const hallenReihen = () => Math.min(5, Math.ceil((S.plaetze + 1) / 5));
const FEST = {}; ROH.length && ['holz', 'kupfererz', 'zinkerz', 'kohle', 'lehm', 'sand', 'eisenerz', 'kalk', 'kautschuk'].forEach((k, i) => { FEST['f_' + k] = { c: i % 5, r: Math.floor(i / 5) }; });
FEST.kh = { c: 4, r: 1 };
for (let i = 0; i < 25; i++) FEST['p' + i] = { c: i % 5, r: 2 + Math.floor(i / 5) };
function ort(id) {
  if (FEST[id]) return FEST[id];
  const r = 2 + hallenReihen();
  return id === 'lager' ? { c: 0.5, r, breit: 2 } : id === 'verkauf' ? { c: 2, r } : { c: 3.5, r, breit: 2 };
}
/* Sekunden, die Ware auf dem Band unterwegs ist */
const laufzeit = (a, b) => { const A = ort(a), B = ort(b); return (Math.abs(A.c - B.c) * 150 + Math.abs(A.r - B.r) * 236 + 150) / 85; };
const unterwegs = z => z.weg.reduce((a, q) => a + q[0], 0);

/* ---------- Bauen ---------- */
const bekannt = p => W(p).s === 0 || Object.keys(W(p).e).every(k => S.gesamt[k] > 0);
const freiePlaetze = () => { const r = []; for (let i = 0; i < S.plaetze; i++) if (!S.maschinen['p' + i]) r.push('p' + i); return r; };

function baue(p, id, gratis) {
  if (S.maschinen[id]) return false;
  if (!gratis && !zahle(kBau(p))) return false;
  const e = {}; for (const k in W(p).e || {}) e[k] = 0;
  S.maschinen[id] = { id, prod: p, lvl: 0, yld: 0, auto: 0, ein: e, aus: 0, rest: 0, prog: 0, prio: 1, ziele: [], st: 'hand', ausl: 0, tr: {}, holen: true };
  return true;
}
function insLager(k, n) { S.lager[k] += n; }
function abreissen(id) {
  const m = S.maschinen[id]; if (!m || id[0] === 'f') return false;
  for (const k in m.ein) insLager(k, m.ein[k]);
  insLager(m.prod, m.aus);
  if (m.auto) insLager(HELFER[m.auto].ware, 1);
  S.geld += Math.floor(kBau(m.prod) / 2);
  if (S.mechanikAn === id) S.mechanikAn = null;
  handLeeren(id);
  for (const z of m.ziele) insLager(m.prod, unterwegs(z));
  delete S.maschinen[id];
  for (const o of Object.values(S.maschinen)) o.ziele = o.ziele.filter(z => { if (z.zu === id) insLager(o.prod, unterwegs(z)); return z.zu !== id; });
  return true;
}
function setzeHelfer(id, stufe) {
  const m = S.maschinen[id];
  if (stufe === m.auto) return false;
  if (stufe && S.lager[HELFER[stufe].ware] < 1) return false;
  if (stufe) S.lager[HELFER[stufe].ware]--;
  if (m.auto) insLager(HELFER[m.auto].ware, 1);
  m.auto = stufe; m.prog = 0;
  return true;
}
function zieleFuer(m) {
  const r = [];
  for (const o of Object.values(S.maschinen)) if (o.id !== m.id && W(o.prod).e && W(o.prod).e[m.prod]) r.push(o.id);
  if (m.prod === 'kohle' && S.kh.lvl) r.push('kh');
  r.push('lager', 'verkauf');
  return r.filter(z => !m.ziele.some(q => q.zu === z));
}
function verbinde(von, zu) {
  const m = S.maschinen[von];
  if (!m || !zieleFuer(m).includes(zu) || !zahle(kBand())) return false;
  m.ziele.push({ zu, acc: 0, fluss: 0, weg: [], pause: 0 });
  const rang = z => z.zu === 'verkauf' ? 2 : z.zu === 'lager' ? 1 : z.zu === 'kh' ? -1 : 0;
  m.ziele.sort((a, b) => rang(a) - rang(b));
  return true;
}
function trenne(von, zu) {
  const m = S.maschinen[von], n = m.ziele.length;
  m.ziele = m.ziele.filter(z => { if (z.zu === zu) insLager(m.prod, unterwegs(z)); return z.zu !== zu; });
  if (m.ziele.length < n) S.geld += Math.floor(kBand() / 2);
}

/* ---------- Handarbeit ---------- */
function handVormerken(id, n) {
  const frei = handMax() - S.hand.reduce((a, h) => a + h.n, 0);
  n = Math.min(n, frei); if (n <= 0) return 0;
  const l = S.hand[S.hand.length - 1];
  if (l && l.id === id) l.n += n; else S.hand.push({ id, n, k: S.id++ });
  return n;
}
function handLeeren(id) {
  if (S.hand[0] && S.handLaeuft && (!id || S.hand[0].id === id)) {
    const m = S.maschinen[S.hand[0].id];
    if (m) for (const k in W(m.prod).e || {}) insLager(k, W(m.prod).e[k]);
    S.handLaeuft = false; S.handProg = 0;
  }
  S.hand = id ? S.hand.filter(h => h.id !== id) : [];
}
/* Einen einzelnen Eintrag der Arbeitsliste entfernen */
function handWeg(k) {
  const i = S.hand.findIndex(h => h.k === k); if (i < 0) return;
  if (i === 0 && S.handLaeuft) {
    const m = S.maschinen[S.hand[0].id];
    if (m) for (const q in W(m.prod).e || {}) insLager(q, W(m.prod).e[q]);
    S.handLaeuft = false; S.handProg = 0;
  }
  S.hand.splice(i, 1);
}
const handZahl = () => S.hand.reduce((a, h) => a + h.n, 0);
/* Handarbeit nimmt zuerst, was an der Maschine liegt, dann aus dem Lager */
const vorrat = (m, k) => m.ein[k] + S.lager[k];
const fehltZurArbeit = m => Object.keys(m.ein).filter(k => vorrat(m, k) < W(m.prod).e[k]);
function handTick(dt) {
  let rest = dt, schutz = 50;
  while (S.hand.length && rest > 0 && schutz--) {
    const h = S.hand[0], m = S.maschinen[h.id];
    if (!m) { S.hand.shift(); S.handLaeuft = false; continue; }
    const w = W(m.prod);
    if (!S.handLaeuft) {
      const f = fehltZurArbeit(m);
      if (f.length) { melde(`${w.m}: ${esFehlt(f)}`, 'warn'); S.hand.shift(); continue; }
      if (S.lager[m.prod] >= lagerMax() && !(m.ziele.length && m.aus < ausMax(m))) { melde(`Lager voll: ${w.n}`, 'warn'); S.hand.shift(); continue; }
      for (const k in m.ein) { const n = Math.min(m.ein[k], w.e[k]); m.ein[k] -= n; S.lager[k] -= w.e[k] - n; }
      S.handLaeuft = true; S.handProg = 0;
    }
    const v = maschTempo(m) * handTempo() / zeitBasis(m.prod), noetig = (1 - S.handProg) / v;
    if (noetig > rest) { S.handProg += rest * v; rest = 0; break; }
    rest -= noetig;
    m.rest += menge(m); const n = Math.floor(m.rest + 1e-9); m.rest -= n;
    if (m.ziele.length && m.aus < ausMax(m)) m.aus += n; else insLager(m.prod, n); // mit Band geht es weiter, sonst direkt ins Lager
    S.gesamt[m.prod] += n;
    S.handLaeuft = false; S.handProg = 0; h.n--;
    if (h.n <= 0) S.hand.shift();
  }
}
/* ---------- Simulation ---------- */
const dampf = { bedarf: 0, kap: 0, faktor: [1, 1, 1] };
/* Träger schaffen je Ware nur eine kleine Menge pro Sekunde */
function tragen(m, was, menge, hoechstens) {
  if (!m.tr) m.tr = {};
  if (hoechstens <= 0) return 0;
  const a = Math.min((m.tr[was] || 0) + menge, Math.max(1, menge)), n = Math.min(Math.floor(a + 1e-9), hoechstens);
  m.tr[was] = a - n; return n;
}

function tick(dt, bericht) {
  const ms = Object.values(S.maschinen);
  S.spielzeit += dt;
  // Dampf verteilen
  const b = [0, 0, 0];
  for (const m of ms) {
    m.kann = 0;
    if (!bedienTempo(m)) { m.st = 'hand'; continue; }
    const e = W(m.prod).e; let fehlt = null;
    for (const k in e || {}) if (m.ein[k] < e[k]) { fehlt = k; break; }
    if (fehlt) { m.st = 'fehlt'; m.was = fehlt; }
    else if (m.aus >= ausMax(m)) m.st = 'voll';
    else { m.st = 'an'; m.kann = 1; b[m.prio] += dampfBedarf(m); }
  }
  const kap = CFG.grundDampf + (S.kh.kohle > 0 ? khKap() : 0);
  let frei = kap;
  for (const p of [2, 1, 0]) {
    dampf.faktor[p] = b[p] ? Math.max(CFG.mindestTempo / 100, Math.min(1, frei / b[p])) : 1;
    frei = Math.max(0, frei - b[p]);
  }
  dampf.bedarf = b[0] + b[1] + b[2]; dampf.kap = kap;
  const zusatz = Math.min(dampf.bedarf, kap) - CFG.grundDampf;
  if (zusatz > 0 && S.kh.kohle > 0) S.kh.kohle = Math.max(0, S.kh.kohle - zusatz * CFG.kohleVerbrauch * (1 - 0.05 * S.leute.heizer) * dt);

  // Produzieren
  for (const m of ms) {
    let lief = 0;
    if (m.kann) {
      const w = W(m.prod), f = dampf.faktor[m.prio], v = bedienTempo(m) * maschTempo(m) * f / zeitBasis(m.prod);
      m.prog += v * dt; lief = f;
      if (f < 0.98) m.st = 'dampf';
      let n = Math.floor(m.prog + 1e-9);
      if (n > 0) {
        let g = Math.ceil((ausMax(m) - m.aus) / menge(m));
        for (const k in w.e || {}) g = Math.min(g, Math.floor(m.ein[k] / w.e[k]));
        if (g < n) { lief *= Math.max(0, g) / n; m.prog = 0; n = Math.max(0, g); } else m.prog -= n;
        for (const k in w.e || {}) m.ein[k] -= n * w.e[k];
        m.rest += n * menge(m); const s = Math.floor(m.rest + 1e-9); m.rest -= s;
        m.aus += s; S.gesamt[m.prod] += s;
        if (bericht) bericht.waren[m.prod] = (bericht.waren[m.prod] || 0) + s;
      }
    }
    const a = Math.min(1, dt / 20); m.ausl += (lief - m.ausl) * a;
    if (bericht && bedienTempo(m) && !lief) { const q = bericht.stand[m.id] || (bericht.stand[m.id] = { t: 0 }); q.t += dt; q.st = m.st; q.was = m.was; }
  }

  // Was unterwegs ist, kommt voran und kommt an
  const rate = bandRate(), max = lagerMax(), trage = tragRate() * dt, kommt = {};
  for (const m of ms) for (const q of m.ziele) {
    let an = 0;
    for (const w of q.weg) w[1] -= dt;
    while (q.weg.length && q.weg[0][1] <= 0) an += q.weg.shift()[0];
    if (an) {
      if (q.zu === 'verkauf') { const g = an * preis(m.prod); verdiene(g); if (bericht) bericht.geld += g; else einnahme.summe += g; }
      else if (q.zu === 'lager') insLager(m.prod, an);
      else if (q.zu === 'kh') S.kh.kohle += an;
      else S.maschinen[q.zu].ein[m.prod] += an;
    }
    q.fluss += (an / dt - q.fluss) * Math.min(1, dt / 15);
    if (q.zu !== 'verkauf' && q.weg.length) { const k = q.zu + '|' + m.prod; kommt[k] = (kommt[k] || 0) + unterwegs(q); }
  }
  const platzBei = (zu, p) => {
    const k = kommt[zu + '|' + p] || 0;
    if (zu === 'verkauf') return 1e15;
    if (zu === 'lager') return Math.floor(max - S.lager[p] - k);
    if (zu === 'kh') return Math.floor(khMax() - S.kh.kohle - k);
    const o = S.maschinen[zu]; return puffer(o) * W(o.prod).e[p] - o.ein[p] - k;
  };
  // Neues auf die Bänder: Kesselhaus zuerst, dann reihum Maschinen und Lager, zuletzt der Handel
  for (const m of ms) {
    const z = m.ziele, l = z.length; let nm = 0, voll = true;
    for (const q of z) { q.acc = Math.min(q.acc + rate * dt, Math.max(1, rate * Math.max(1, dt))); q.pause -= dt; if (q.zu !== 'verkauf') nm++; }
    const kh = l && z[0].zu === 'kh' ? 1 : 0, reihum = nm - kh;
    for (let i = 0; i < l; i++) {
      const x = i < kh || i >= nm ? i : kh + (i - kh + (m.rr || 0)) % reihum, q = z[x], platz = platzBei(q.zu, m.prod);
      if (platz > 0) voll = false;
      if (m.aus <= 0 || platz <= 0 || q.pause > 0) continue;
      let n = Math.min(m.aus, platz, Math.floor(q.acc));
      if (i >= kh && i < nm - 1) n = Math.min(n, Math.ceil(m.aus / (nm - i)));
      if (i >= nm && nm && z.slice(0, nm).some(b => b.pause > 0 && platzBei(b.zu, m.prod) > 0)) continue; // Handel wartet, bis alle anderen versorgt sind
      if (n <= 0) continue;
      const t = laufzeit(m.id, q.zu);
      m.aus -= n; q.acc -= n; q.weg.push([n, t, t]); q.pause = 0.7;
      const k = q.zu + '|' + m.prod; kommt[k] = (kommt[k] || 0) + n;
      if (i >= kh && i < nm) m.rr = (x - kh + 1) % reihum;
    }
    // Ohne freies Band trägt jemand die Ware ins Lager
    if (voll && m.aus > 0) { const n = tragen(m, 'aus', trage, Math.min(m.aus, platzBei('lager', m.prod))); m.aus -= n; insLager(m.prod, n); }
  }
  // Fehlendes aus dem Lager holen
  if (S.kh.lvl && S.lager.kohle >= 1) { const n = tragen(S.kh, 'ein', trage, Math.min(Math.floor(S.lager.kohle), platzBei('kh', 'kohle'))); S.lager.kohle -= n; S.kh.kohle += n; }
  for (const m of ms) if (bedienTempo(m) && m.holen !== false) for (const k in m.ein) {
    const n = tragen(m, k, trage, Math.min(Math.floor(S.lager[k]), platzBei(m.id, k))); S.lager[k] -= n; m.ein[k] += n;
  }

  if (S.schau.auto) abliefern();
  if (!bericht) { handTick(dt); }
  // Aufträge
  if (S.auftraege.length < 3) {
    S.auftragZeit -= dt;
    if (S.auftragZeit <= 0) { neuerAuftrag(); S.auftragZeit = CFG.auftragMinuten * 60; }
  }
  if (!bericht) {
    einnahme.zeit += dt;
    if (einnahme.zeit >= 5) { const r = einnahme.summe / einnahme.zeit * 60; einnahme.proMin += (r - einnahme.proMin) * 0.2; einnahme.summe = 0; einnahme.zeit = 0; }
  }
}

/* ---------- Aufträge ---------- */
const KUNDEN = ['Stadtwerke', 'Reederei Harms', 'Eisenbahngesellschaft', 'Zirkus Fontanelli', 'Gräfin von Rauch', 'Sternwarte', 'Hafenamt', 'Theater am Ring', 'Professor Zwirbel', 'Luftschiffwerft', 'Königliche Münze', 'Grandhotel Atlas'];
function neuerAuftrag() {
  const da = Object.keys(WAREN).filter(k => W(k).s > 0 && S.gesamt[k] >= 5 && Object.values(S.maschinen).some(m => m.prod === k) && !S.auftraege.some(a => a.ware === k));
  if (!da.length) return;
  da.sort((a, b) => preisBasis(b) - preisBasis(a));
  const ware = da[Math.floor(Math.pow(Math.random(), 1.4) * da.length)];
  const r = Object.values(S.maschinen).filter(m => m.prod === ware).reduce((a, m) => a + vollRate(m) * m.ausl, 0);
  let n = Math.round(Math.max(4, r * 60 * (4 + Math.random() * 8)));
  n = Math.min(n, Math.floor(lagerMax() * 0.8));
  if (n > 50) n = Math.round(n / 10) * 10;
  const lohn = Math.ceil(n * preisBasis(ware) * CFG.preisFaktor * (1 + 0.04 * S.leute.haendler) * ruhm() * (1 + CFG.auftragBonus / 100 * (0.7 + Math.random() * 0.6)));
  S.auftraege.push({ id: S.id++, ware, n, lohn, kunde: KUNDEN[Math.floor(Math.random() * KUNDEN.length)] });
}
function auftragLiefern(id) {
  const a = S.auftraege.find(x => x.id === id); if (!a || S.lager[a.ware] < a.n) return false;
  S.lager[a.ware] -= a.n; verdiene(a.lohn); S.auftraegeFertig++;
  S.auftraege = S.auftraege.filter(x => x !== a); return true;
}
const auftragWeg = id => { S.auftraege = S.auftraege.filter(x => x.id !== id); };

/* ---------- Weltausstellung ---------- */
const exponat = () => EXPONATE[S.schau.nr];
const schauBedarf = k => Math.ceil(exponat().w[k] * CFG.ausstellungFaktor * Math.pow(4, S.schau.runde));
function abliefern() {
  let ges = 0, fertig = true;
  for (const k in exponat().w) {
    const n = Math.min(Math.floor(S.lager[k]), schauBedarf(k) - (S.schau.drin[k] || 0));
    if (n > 0) { S.lager[k] -= n; S.schau.drin[k] = (S.schau.drin[k] || 0) + n; ges += n; }
    if ((S.schau.drin[k] || 0) < schauBedarf(k)) fertig = false;
  }
  if (fertig) {
    const e = exponat(); S.schau.fertig++; S.schau.drin = {}; S.schau.nr++;
    if (S.schau.nr >= EXPONATE.length) { S.schau.nr = 0; S.schau.runde++; }
    S.schau.neu = e.n;
  }
  return ges;
}
function schauFortschritt() {
  let a = 0, n = 0; for (const k in exponat().w) { a += Math.min(1, (S.schau.drin[k] || 0) / schauBedarf(k)); n++; }
  return a / n;
}

/* ---------- Nachtschicht / Offline ---------- */
const nachtProzent = () => CFG.nacht[Math.min(S.nacht, CFG.nacht.length - 1)].p;
function kaufeNacht() {
  const s = CFG.nacht[S.nacht + 1]; if (!s) return false;
  if (s.ware && S.lager[s.ware] < s.n) return false;
  if (!zahle(kosten(s.geld))) return false;
  if (s.ware) S.lager[s.ware] -= s.n;
  S.nacht++; return true;
}
function offline(sek) {
  const t = Math.min(sek, CFG.offlineMaxStunden * 3600), eff = t * nachtProzent() / 100;
  const b = { dauer: sek, gerechnet: t, prozent: nachtProzent(), geld: 0, waren: {}, stand: {}, eff };
  jetztRuhig = true;
  const sp = S.spielzeit;
  let r = eff; while (r > 0) { const d = Math.min(1, r); tick(d, b); r -= d; }
  S.spielzeit = sp; jetztRuhig = false;
  return b;
}

/* Warum auf einem Band nichts läuft */
const MEHRZAHL = ['bretter', 'ziegel', 'gummi', 'zahnrad', 'rohr', 'feuerung', 'aufzieh', 'ventil', 'kolben', 'uhrwerk', 'manometer', 'kessel', 'dampfautomat', 'dampfmaschine', 'roboter', 'lokomotive'];
const fehltText = k => `${W(k).n} ${MEHRZAHL.includes(k) ? 'fehlen' : 'fehlt'}`;
const esFehlt = l => `Es ${l.length > 1 || MEHRZAHL.includes(l[0]) ? 'fehlen' : 'fehlt'} ${l.map(k => W(k).n).join(' und ')}`;
function bandGrund(m, z) {
  if (z.weg.length) return '';
  if (m.aus > 0) return z.zu === 'verkauf' ? 'wird woanders gebraucht' : 'Ziel ist voll';
  if (!bedienTempo(m)) return 'kein Automat';
  if (m.st === 'fehlt') return fehltText(m.was);
  return z.zu === 'verkauf' && m.ziele.length > 1 ? 'nichts übrig' : 'wartet auf Ware';
}

/* ---------- Engpass suchen ---------- */
/* Geht von einer Maschine rückwärts, bis die eigentliche Ursache gefunden ist. */
function engpass(id, tiefe = 0) {
  const m = S.maschinen[id]; if (!m) return null;
  if (!bedienTempo(m)) return { id, art: 'hand' };
  if (tiefe > 12) return { id, art: 'tempo' };
  if (m.st === 'voll') return { id, art: 'voll' };
  if (m.st === 'dampf') return { id, art: 'dampf' };
  const e = W(m.prod).e || {};
  const knapp = Object.keys(e).filter(k => m.ein[k] < Math.max(e[k], puffer(m) * e[k] * 0.15)).sort((a, b) => m.ein[a] / e[a] - m.ein[b] / e[b]);
  if (m.ausl > 0.93 || !knapp.length) return { id, art: 'tempo' };
  const k = knapp[0], quellen = Object.values(S.maschinen).filter(o => o.prod === k && o.ziele.some(z => z.zu === id));
  if (!quellen.length) { const da = Object.values(S.maschinen).find(o => o.prod === k); return { id, art: da ? 'keinband' : 'keinemaschine', was: k, von: da && da.id }; }
  const q = quellen[0], band = q.ziele.find(z => z.zu === id);
  if (band.fluss > bandRate() * 0.9 && q.aus > 2) return { id: q.id, art: 'band', zu: id };
  if (q.ausl > 0.93) return { id: q.id, art: 'tempo' };
  return engpass(q.id, tiefe + 1);
}

/* ---------- Sichern ---------- */
function laden(roh) {
  const d = typeof roh === 'string' ? JSON.parse(roh) : roh;
  if (!d || !d.maschinen || !d.lager || typeof d.geld !== 'number') throw new Error('Kein Volldampf-Spielstand');
  neuesSpiel(); const n = S;
  const ausbau = Object.assign({}, n.ausbau, d.ausbau); // neue Ausbauten in alten Spielständen ergänzen
  S = Object.assign(n, d); S.ausbau = ausbau;
  for (const k in WAREN) { S.lager[k] = S.lager[k] || 0; S.gesamt[k] = S.gesamt[k] || 0; }
  for (const m of Object.values(S.maschinen)) { m.tr = m.tr || {}; if (m.holen === undefined) m.holen = true; for (const z of m.ziele) { z.weg = z.weg || []; z.pause = z.pause || 0; } }
  S.hand.forEach(h => { if (!h.k) h.k = S.id++; });
  return S;
}
if (typeof module !== 'undefined') Object.assign(module.exports, { hole: () => S, CFG, neuesSpiel, tick, baue, kBau, kTempo, kAusbeute, kAusbau, kKessel, kPlatz, kBand, kLeute, zahle, handVormerken, unterwegs, setzeHelfer, verbinde, zieleFuer, engpass, abliefern, exponat, schauBedarf, offline, kaufeNacht, lagerMax, bandRate, preis, verdiene, bedienTempo, vollRate, freiePlaetze, bekannt, dampf, auftragLiefern, einnahme, fehltZurArbeit, khMax, nachtProzent, laden, schauFortschritt, dampfBedarf, handLeeren, abreissen });
