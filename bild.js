/* Volldampf 1.1.1 – Werkshalle zeichnen */
'use strict';
/* Die Halle richtet sich nach den Bändern: Gänge werden so breit, dass jede Ware ihre eigene Spur hat */
const RAND = 30, SPUR = 13, TAFEL = 104; // TAFEL: von der Unterkante der Maschine bis unter ihre Tafel
let WB = 810, SX = [105, 255, 405, 555, 705], SY = [136];
const orteListe = () => Object.keys(FEST).filter(id => FEST[id].r < 2 + hallenReihen()).concat('lager', 'verkauf', 'schau');
const uR = () => 2 + hallenReihen(), welthoehe = () => SY[SY.length - 1] + 36;
const hoehe = () => document.getElementById('app').offsetHeight || innerHeight;
const mx = o => (SX[Math.floor(o.c)] + SX[Math.ceil(o.c)]) / 2, my = o => SY[o.r], reiheOben = r => SY[r] - 118;

const T = Math.PI * 2;
function ton(hex, f) { // Farbe heller/dunkler
  const n = parseInt(hex.slice(1), 16), g = v => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f)));
  return `rgb(${g(n >> 16)},${g(n >> 8 & 255)},${g(n & 255)})`;
}
const tonSpeicher = {}; const tn = (h, f) => tonSpeicher[h + f] || (tonSpeicher[h + f] = ton(h, f));

/* ---------- Bausteine ---------- */
const kreis = (g, x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, T); g.fill(); };
const re = (g, x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
function kasten(g, x, y, w, h, d, f) { // y = Unterkante vorn
  re(g, x, y - h - d, w, d, tn(f, 1.28));
  re(g, x, y - h, w, h, f);
  re(g, x, y - h, 4, h, tn(f, 1.15)); re(g, x + w - 5, y - h, 5, h, tn(f, 0.7)); re(g, x, y - 5, w, 5, tn(f, 0.6));
  re(g, x, y - h, w, 1.5, tn(f, 1.5));
}
function nieten(g, x, y, w, n, f) { g.fillStyle = f || '#e8c67a'; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(x + w * i / (n - 1), y, 1.5, 0, T); g.fill(); } }
const radPfade = {};
function rad(g, x, y, r, w, f) {
  const z = Math.max(8, Math.round(r * 0.9)), k = r + '_' + z;
  let p = radPfade[k];
  if (!p) {
    p = radPfade[k] = new Path2D();
    for (let i = 0; i < z; i++) { const a = i / z * T, s = T / z; for (const [q, rr] of [[0, .82], [.2, 1], [.5, 1], [.7, .82]]) { const X = Math.cos(a + q * s) * r * rr, Y = Math.sin(a + q * s) * r * rr; i || q ? p.lineTo(X, Y) : p.moveTo(X, Y); } }
    p.closePath();
    if (r > 7) for (let i = 0; i < 5; i++) { const a = i / 5 * T; p.moveTo(Math.cos(a) * r * .47 + r * .17, Math.sin(a) * r * .47); p.arc(Math.cos(a) * r * .47, Math.sin(a) * r * .47, r * .17, 0, T, true); }
  }
  g.save(); g.translate(x + 1.5, y + 2); g.rotate(w); g.fillStyle = '#0007'; g.fill(p); g.restore();
  g.save(); g.translate(x, y); g.rotate(w); g.fillStyle = f; g.fill(p); g.strokeStyle = tn(f, .55); g.lineWidth = 1; g.stroke(p); g.restore();
  kreis(g, x, y, r * .2, tn(f, .5)); kreis(g, x - .5, y - .5, r * .11, tn(f, 1.4));
}
function rohr(g, pkt, b, f) {
  const lin = (w, c, v) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); pkt.forEach((p, i) => i ? g.lineTo(p[0] + v, p[1] + v) : g.moveTo(p[0] + v, p[1] + v)); g.stroke(); };
  g.lineJoin = 'round'; lin(b + 2, tn(f, .4), 0); lin(b, f, 0); lin(b * .3, tn(f, 1.5), -b * .2);
}
function schlot(g, x, y, b, h, f) {
  re(g, x - b / 2, y - h, b, h, f); re(g, x - b / 2, y - h, b * .3, h, tn(f, 1.25)); re(g, x + b * .22, y - h, b * .28, h, tn(f, .65));
  re(g, x - b / 2 - 2, y - h - 4, b + 4, 5, '#c89a45'); re(g, x - b / 2 - 1, y - h * .5, b + 2, 3, '#8d6a2c');
}
function fenster(g, x, y, w, h, an) { re(g, x, y, w, h, an ? '#ffbe5c' : '#2c3036'); g.strokeStyle = '#8f6c30'; g.lineWidth = 1.5; g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke(); }
function uhr(g, x, y, r, w) {
  kreis(g, x, y, r + 2, '#8d6a2c'); kreis(g, x, y, r, '#f0e8d2'); g.strokeStyle = '#a4321f'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(w) * r * .8, y + Math.sin(w) * r * .8); g.stroke();
}

/* ---------- Rauch ---------- */
const rauch = [];
function qualm(x, y, st, hell) {
  if (rauch.length > 170 || Math.random() > .055 * st) return;
  rauch.push({ x, y, r: 3 + Math.random() * 2, t: 0, vx: 3 + Math.random() * 6, h: hell });
}

/* ---------- Maschinen ---------- */
/* a = Animationszeit der Maschine, an = läuft */
function zeichneMaschine(g, m, x, y, a, an) {
  const w = WAREN[m.prod], t = Math.min(6, Math.floor(m.lvl / 6)), F = w.f, brass = '#cfa04c';
  g.fillStyle = '#0006'; g.beginPath(); g.ellipse(x + 4, y + 1, 60, 9, 0, 0, T); g.fill();
  switch (w.b) {
    case 'grube': { // Förderturm
      kasten(g, x - 52, y, 44, 34, 12, '#514a42'); fenster(g, x - 44, y - 26, 12, 14, an);
      if (t > 1) schlot(g, x - 20, y - 44, 9, 26 + t * 3, '#5d4a40'), an && qualm(x - 20, y - 76 - t * 3, 1);
      g.strokeStyle = '#8d6238'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 16, y - 84); g.lineTo(x + 28, y - 84); g.lineTo(x + 50, y - 4); g.stroke();
      g.lineWidth = 2.5; g.strokeStyle = '#a97945'; g.beginPath(); for (let i = 0; i < 4; i++) { const u = i * 20, l = 1 - u / 84; g.moveTo(x + 22 - 26 * l, y - 4 - u); g.lineTo(x + 23 + 23 * (l - .22), y - 24 - u); } g.stroke();
      const s = Math.abs((a * .45) % 2 - 1); g.strokeStyle = '#c9c2b2'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 22, y - 84); g.lineTo(x + 22, y - 68 + s * 46); g.stroke();
      re(g, x + 13, y - 68 + s * 46, 18, 13, '#6a6f78'); re(g, x + 15, y - 71 + s * 46, 14, 5, F);
      rad(g, x + 22, y - 86, 14, a * 1.4, brass);
      g.fillStyle = F; g.beginPath(); g.moveTo(x + 32, y); g.lineTo(x + 45, y - 16); g.lineTo(x + 58, y); g.fill(); break; }
    case 'bagger': { // Dampfbagger
      g.fillStyle = tn(F, .75); g.beginPath(); g.ellipse(x + 26, y - 7, 32, 12, 0, 0, T); g.fill(); g.fillStyle = F; g.beginPath(); g.ellipse(x + 26, y - 10, 24, 8, 0, 0, T); g.fill();
      kasten(g, x - 54, y, 50, 12, 6, '#33363c'); for (let i = 0; i < 4; i++) rad(g, x - 47 + i * 12, y - 6, 6, a, '#7b7f88');
      kasten(g, x - 52, y - 12, 40, 32, 12, '#8a4a2d'); fenster(g, x - 30, y - 36, 13, 14, an); schlot(g, x - 44, y - 54, 9, 24 + t * 3, '#4b4540'); an && qualm(x - 44, y - 84 - t * 3, 1.2);
      const q = Math.sin(a * .9) * .22; g.save(); g.translate(x - 14, y - 34); g.rotate(-.75 + q); re(g, 0, -4, 58, 8, brass); re(g, 0, -4, 58, 2, '#f3d592'); g.translate(56, 0); g.rotate(1.9 - q); re(g, 0, -3, 32, 6, '#b98a3b'); re(g, 26, -9, 16, 17, '#6f747d'); re(g, 29, -11, 11, 4, F); g.restore();
      rad(g, x - 14, y - 34, 11, a, brass); break; }
    case 'saege': {
      kasten(g, x - 54, y, 108, 28, 16, '#6e4a2c'); nieten(g, x - 48, y - 24, 96, 9);
      kasten(g, x - 54, y - 44, 40, 24, 10, '#4d4f55'); fenster(g, x - 42, y - 62, 14, 13, an);
      rad(g, x + 8, y - 44, 20, a * 3, '#c5ccd4'); re(g, x - 14, y - 44, 64, 6, '#8a5a33');
      const s = (a * 14) % 40; re(g, x + 2 + s * .6, y - 53, 28, 9, F); kreis(g, x + 30 + s * .6, y - 48.5, 4.5, tn(F, 1.4));
      if (t > 0) rad(g, x + 40, y - 14, 10, a, brass); if (t > 1) schlot(g, x - 44, y - 78, 9, 20 + t * 3, '#5d4a40'), an && qualm(x - 44, y - 104 - t * 3, 1); break; }
    case 'ofen': {
      const st = '#6d463a'; kasten(g, x - 50, y, 76, 52, 14, st);
      g.strokeStyle = '#4c2f27'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < 6; i++) { g.moveTo(x - 50, y - i * 9); g.lineTo(x + 26, y - i * 9); for (let k = 0; k < 6; k++) { const X = x - 46 + k * 14 + (i % 2) * 7; if (X < x + 26) { g.moveTo(X, y - i * 9); g.lineTo(X, y - i * 9 + 9); } } } g.stroke();
      schlot(g, x - 36, y - 60, 16, 34 + t * 3, '#7a4c3c'); an && qualm(x - 36, y - 100 - t * 3, 2);
      if (t > 2) { schlot(g, x - 12, y - 60, 12, 22 + t * 3, '#7a4c3c'); an && qualm(x - 12, y - 88 - t * 3, 1.3); }
      const fl = an ? .75 + Math.sin(a * 9) * .15 + Math.sin(a * 23) * .1 : .12;
      g.fillStyle = '#1b1210'; g.beginPath(); g.arc(x - 12, y - 18, 17, Math.PI, 0); g.rect(x - 29, y - 18, 34, 14); g.fill();
      g.globalAlpha = fl; g.fillStyle = '#ff7a24'; g.beginPath(); g.arc(x - 12, y - 16, 13, Math.PI, 0); g.rect(x - 25, y - 16, 26, 11); g.fill(); g.fillStyle = '#ffd96a'; g.beginPath(); g.ellipse(x - 12, y - 9, 9, 6, 0, 0, T); g.fill();
      g.fillStyle = '#ff8a3022'; g.beginPath(); g.ellipse(x - 12, y - 2, 46, 18, 0, 0, T); g.fill(); g.globalAlpha = 1;
      kasten(g, x + 24, y, 32, 18, 9, '#4a4d54'); re(g, x + 28, y - 26, 24, 7, an ? F : tn(F, .55)); rad(g, x + 40, y - 42, 12, a, brass); if (t > 0) rad(g, x + 26, y - 56, 8, -a * 1.5, '#b06a35'); break; }
    case 'fraese': {
      kasten(g, x - 54, y, 108, 26, 16, '#3f444c'); nieten(g, x - 48, y - 21, 96, 10);
      kasten(g, x - 52, y - 42, 34, 32, 10, '#5a616b'); uhr(g, x - 35, y - 58, 8, a * 2);
      const s = Math.sin(a * 2) * 10; re(g, x - 18, y - 60, 40 + s, 7, '#b9c0c8'); rad(g, x + 30 + s * .5, y - 52, 18, a * 2.2, F); rad(g, x + 4, y - 36, 11, -a * 3, brass);
      if (an && Math.sin(a * 13) > .2) { g.fillStyle = '#ffe28a'; for (let i = 0; i < 4; i++) g.fillRect(x + 12 + s * .5 + Math.random() * 12, y - 52 + Math.random() * 16, 2, 2); }
      if (t > 0) rad(g, x - 40, y - 13, 9, a, brass); if (t > 1) rad(g, x + 42, y - 13, 9, -a, '#b06a35'); if (t > 2) schlot(g, x - 46, y - 82, 8, 18 + t * 2, '#4b4540'), an && qualm(x - 46, y - 104 - t * 2, 1, 1); break; }
    case 'presse': {
      const s = Math.pow(Math.abs(Math.sin(a * 1.7)), .5) * 20;
      kasten(g, x - 46, y, 92, 24, 16, '#454a53'); re(g, x - 42, y - 94, 12, 62, '#6a7380'); re(g, x + 30, y - 94, 12, 62, '#6a7380'); re(g, x - 42, y - 94, 4, 62, '#8d97a5'); re(g, x + 30, y - 94, 4, 62, '#8d97a5');
      kasten(g, x - 48, y - 86, 96, 18, 8, '#59616d'); nieten(g, x - 42, y - 95, 84, 8);
      re(g, x - 6, y - 86, 12, 20 + 20 - s, '#d3d8de'); kasten(g, x - 26, y - 44 - s + 4, 52, 14, 5, '#8a929d');
      re(g, x - 20, y - 40, 40, 5, an ? F : tn(F, .6)); if (an && s < 4) { re(g, x - 34, y - 41, 68, 2, '#fff1b8'); qualm(x + 30, y - 44, 6, 1); }
      rad(g, x + 40, y - 78, 13, a, brass); if (t > 0) rad(g, x - 40, y - 78, 13, -a, brass); if (t > 1) schlot(g, x - 30, y - 110, 8, 10 + t * 2, '#4b4540'), an && qualm(x - 30, y - 124 - t * 2, 1); break; }
    case 'montage': {
      kasten(g, x - 54, y, 108, 26, 18, '#5b3f2a'); re(g, x - 50, y - 42, 100, 3, '#a77b45'); nieten(g, x - 48, y - 20, 96, 9);
      kasten(g, x - 54, y - 48, 108, 6, 4, '#7a5733'); re(g, x - 50, y - 94, 5, 42, brass); re(g, x + 45, y - 94, 5, 42, brass); re(g, x - 52, y - 98, 104, 6, brass);
      const s = Math.sin(a * 1.1) * 26; re(g, x + s - 6, y - 100, 12, 10, '#8a929d'); re(g, x + s - 1.5, y - 90, 3, 18, '#c9c2b2'); rad(g, x + s, y - 66, 9, a, F);
      rad(g, x - 32, y - 56, 13, a, brass); rad(g, x + 34, y - 56, 11, -a * 1.2, '#b06a35'); uhr(g, x + 34, y - 12, 7, a);
      if (t > 0) rad(g, x - 38, y - 12, 9, -a, brass); if (t > 2) rad(g, x, y - 12, 9, a, F); kreis(g, x, y - 80, 0.1, F); if (t > 1) { kreis(g, x - 47, y - 103, 4, '#ffcf6a'); kreis(g, x + 47, y - 103, 4, '#ffcf6a'); } break; }
    case 'kessel': {
      kasten(g, x - 50, y, 100, 14, 10, '#3f434a'); const c = m.prod === 'kessel' ? '#a5592c' : '#5c6b58';
      g.fillStyle = tn(c, .7); g.beginPath(); g.roundRect(x - 48, y - 70, 92, 52, 24); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(x - 48, y - 72, 88, 44, 20); g.fill(); g.fillStyle = tn(c, 1.4); g.beginPath(); g.roundRect(x - 36, y - 68, 60, 7, 4); g.fill();
      for (const q of [-28, 0, 24]) { re(g, x + q, y - 72, 5, 53, brass); } nieten(g, x - 40, y - 24, 76, 9);
      uhr(g, x - 12, y - 46, 10, -2.4 + (an ? 2 + Math.sin(a * 5) * .3 : 0)); schlot(g, x + 28, y - 70, 12, 24 + t * 3, '#4b4540'); an && qualm(x + 28, y - 100 - t * 3, 2);
      rad(g, x + 46, y - 34, 14, a, brass); if (t > 0) rohr(g, [[x - 44, y - 50], [x - 54, y - 50], [x - 54, y - 6]], 5, '#c9743c'); if (t > 1) rad(g, x + 38, y - 12, 9, -a * 1.5, '#b06a35'); break; }
    default: { // große Werkshalle
      kasten(g, x - 56, y, 112, 58, 0, '#4a4340'); g.fillStyle = '#6b3a2a'; g.beginPath(); g.moveTo(x - 60, y - 56); for (let i = 0; i < 4; i++) { g.lineTo(x - 60 + i * 30, y - 80); g.lineTo(x - 30 + i * 30, y - 56); } g.fill();
      g.fillStyle = an ? '#ffc469' : '#3a3f46'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - 58 + i * 30, y - 59); g.lineTo(x - 58 + i * 30, y - 75); g.lineTo(x - 38 + i * 30, y - 59); g.fill(); }
      re(g, x - 28, y - 42, 56, 42, '#1c1a1a'); re(g, x - 28, y - 42, 56, 4, brass); re(g, x - 24, y - 10, 48, 4, '#6a6f78');
      const im = bildchen(m.prod); g.globalAlpha = an ? 1 : .55; g.drawImage(im, x - 18 + Math.sin(a) * 5, y - 39, 34, 34); g.globalAlpha = 1;
      rad(g, x - 42, y - 34, 13, a, brass); rad(g, x + 42, y - 34, 13, -a, brass); rad(g, x + 44, y - 12, 9, a * 1.5, '#b06a35'); if (t > 0) rad(g, x - 44, y - 12, 9, -a * 1.5, '#b06a35');
      schlot(g, x - 48, y - 76, 12, 24 + t * 3, '#6d463a'); schlot(g, x + 42, y - 76, 12, 18 + t * 3, '#6d463a'); if (an) { qualm(x - 48, y - 106 - t * 3, 2); qualm(x + 42, y - 100 - t * 3, 2); } }
  }
  if (t > 3) { for (const s of [-1, 1]) { re(g, x + s * 58 - 1.5, y - 26, 3, 26, '#8d6a2c'); kreis(g, x + s * 58, y - 29, 9, '#ffcf6a22'); kreis(g, x + s * 58, y - 29, 4, '#ffd98a'); } }
}

/* ---------- Figuren ---------- */
function helfer(g, art, x, y, a, an) {
  const s = an ? Math.sin(a * 6) : 0;
  g.fillStyle = '#0006'; g.beginPath(); g.ellipse(x, y + 1, 10, 3, 0, 0, T); g.fill();
  if (art === 1) { // Aufziehautomat
    re(g, x - 5, y - 7, 3, 7, '#8d6a2c'); re(g, x + 2, y - 7, 3, 7, '#8d6a2c'); g.fillStyle = '#d5a950'; g.beginPath(); g.roundRect(x - 7, y - 20, 14, 14, 4); g.fill(); kreis(g, x, y - 13, 3, '#8d6a2c');
    kreis(g, x, y - 24, 5.5, '#ecca7e'); kreis(g, x - 2, y - 24, 1.3, '#2b1d08'); kreis(g, x + 2, y - 24, 1.3, '#2b1d08');
    g.strokeStyle = '#b98a3b'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 7, y - 17); g.lineTo(x - 14, y - 17 + s * 6); g.stroke();
    g.save(); g.translate(x + 9, y - 13); g.scale(1, Math.cos(a * 2)); g.strokeStyle = '#f3dca2'; g.lineWidth = 2; g.beginPath(); g.moveTo(-2, 0); g.lineTo(2, 0); g.arc(4, -3, 3, 1.5, 7); g.arc(4, 3, 3, -1.5, 4); g.stroke(); g.restore();
  } else if (art === 2) { // Dampfautomat
    re(g, x - 7, y - 9, 5, 9, '#5a4a36'); re(g, x + 2, y - 9, 5, 9, '#5a4a36'); g.fillStyle = '#b9652f'; g.beginPath(); g.roundRect(x - 10, y - 28, 20, 20, 6); g.fill(); re(g, x - 10, y - 20, 20, 2.5, '#e6bd66'); uhr(g, x, y - 14, 3.5, s);
    schlot(g, x + 7, y - 28, 4, 9, '#4b4540'); if (an) qualm(x + 7, y - 41, .7, 1);
    re(g, x - 7, y - 37, 11, 10, '#d8a34f'); kreis(g, x - 4, y - 32, 1.8, '#ffef9e'); kreis(g, x + 1, y - 32, 1.8, '#ffef9e'); g.strokeStyle = '#8c5a30'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 10, y - 24); g.lineTo(x - 18, y - 22 + s * 8); g.stroke();
  } else { // Dampfroboter
    re(g, x - 10, y - 12, 7, 12, '#3f444c'); re(g, x + 3, y - 12, 7, 12, '#3f444c'); g.fillStyle = '#59616d'; g.beginPath(); g.roundRect(x - 14, y - 38, 28, 28, 7); g.fill(); g.strokeStyle = '#e6bd66'; g.lineWidth = 2; g.stroke(); rad(g, x, y - 23, 8, a * 2, '#e6bd66');
    re(g, x - 7, y - 49, 14, 11, '#7b8592'); re(g, x - 5, y - 46, 10, 4, an ? '#ff8a3c' : '#5b3a28'); schlot(g, x - 11, y - 38, 4, 12, '#4b4540'); schlot(g, x + 11, y - 38, 4, 12, '#4b4540'); if (an) { qualm(x - 11, y - 53, .7, 1); qualm(x + 11, y - 53, .7, 1); }
    g.strokeStyle = '#7b8592'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 14, y - 33); g.lineTo(x - 23, y - 26 + s * 10); g.stroke();
  }
}
function mensch(g, x, y, jacke, hut, a, an) {
  const s = an ? Math.sin(a * 7) : Math.sin(a * 1.5) * .1;
  g.fillStyle = '#0006'; g.beginPath(); g.ellipse(x, y + 1, 9, 3, 0, 0, T); g.fill();
  re(g, x - 5, y - 11, 4, 11, '#3a322c'); re(g, x + 1, y - 11, 4, 11, '#3a322c'); g.fillStyle = jacke; g.beginPath(); g.roundRect(x - 7, y - 26, 14, 17, 4); g.fill(); re(g, x - 7, y - 14, 14, 2, '#caa04c');
  kreis(g, x, y - 31, 5.5, '#e2b08a'); g.fillStyle = hut; g.beginPath(); g.arc(x, y - 33, 6, Math.PI, 0); g.fill(); re(g, x - 8, y - 34, 16, 2.5, hut); re(g, x - 5, y - 33, 10, 2, '#caa04c');
  g.strokeStyle = jacke; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 6, y - 22); g.lineTo(x - 14, y - 22 + s * 9); g.stroke();
  if (an) { g.strokeStyle = '#8a929d'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 14, y - 22 + s * 9); g.lineTo(x - 21, y - 30 + s * 12); g.stroke(); }
}

/* ---------- Gebäude ---------- */
function kesselhaus(g, x, y, a) {
  const l = S.kh.lvl, an = S.kh.kohle > 0 && dampf.bedarf > CFG.grundDampf;
  if (!l) { bauplatz(g, x, y, 'Kesselhaus', '+'); return; }
  const n = Math.min(4, 1 + Math.floor(l / 3)); g.fillStyle = '#0006'; g.beginPath(); g.ellipse(x + 4, y + 1, 62, 9, 0, 0, T); g.fill();
  for (let i = 0; i < n; i++) { const X = x - 42 + i * 26; schlot(g, X, y - 62, 15, 46 + (i % 2) * 8, '#7a4c3c'); if (an) qualm(X, y - 114 - (i % 2) * 8, 3); }
  kasten(g, x - 56, y, 112, 56, 10, '#5e3c32'); for (let i = 0; i < 3; i++) { const X = x - 34 + i * 34; kreis(g, X, y - 26, 14, '#2b2422'); kreis(g, X, y - 26, 11, an ? (Math.sin(a * 8 + i * 2) > 0 ? '#ff8a30' : '#f2701c') : '#3a2f2b'); g.strokeStyle = '#cfa04c'; g.lineWidth = 2.5; g.beginPath(); g.arc(X, y - 26, 14, 0, T); g.stroke(); }
  uhr(g, x + 46, y - 48, 9, -2.4 + 4.4 * Math.min(1, dampf.bedarf / Math.max(1, dampf.kap))); nieten(g, x - 50, y - 51, 82, 9);
  if (S.leute.heizer) mensch(g, x + 52, y + 6, '#4a5a6a', '#2c2c30', a, an);
}
function lagerhaus(g, x, y, a) {
  kasten(g, x - 128, y, 256, 60, 0, '#4d4034'); g.fillStyle = '#5a3527'; g.beginPath(); g.moveTo(x - 136, y - 58); g.lineTo(x - 112, y - 92); g.lineTo(x + 112, y - 92); g.lineTo(x + 136, y - 58); g.fill();
  g.strokeStyle = '#7b4a36'; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < 9; i++) { g.moveTo(x - 112 + i * 28, y - 92); g.lineTo(x - 136 + i * 34, y - 58); } g.stroke(); nieten(g, x - 124, y - 54, 248, 19);
  for (const q of [-96, -32, 32]) { re(g, x + q, y - 44, 56, 44, '#1b1a1a'); re(g, x + q, y - 24, 56, 2.5, '#7a5733'); re(g, x + q, y - 46, 56, 3, '#cfa04c'); }
  const v = Object.keys(WAREN).filter(k => S.lager[k] >= 1).sort((p, q) => S.lager[q] - S.lager[p]).slice(0, 12); v.forEach((k, i) => g.drawImage(bildchen(k), x - 96 + Math.floor(i / 4) * 64 + (i % 2) * 28, y - 44 + (i % 4 > 1 ? 21 : 0), 20, 20));
  schild(g, x, y - 74, 'LAGER', 92); rad(g, x - 78, y - 75, 13, a * .4, '#cfa04c'); rad(g, x + 78, y - 75, 13, -a * .4, '#cfa04c');
}
function kontor(g, x, y, a) {
  kasten(g, x - 56, y, 112, 66, 0, '#3f4a46'); g.fillStyle = '#7d3527'; for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#d9c9a2' : '#a4452f'; g.beginPath(); g.moveTo(x - 50 + i * 14.3, y - 48); g.lineTo(x - 36 + i * 14.3, y - 48); g.lineTo(x - 33 + i * 14.3 + (i - 3), y - 34); g.lineTo(x - 53 + i * 14.3 + (i - 3), y - 34); g.fill(); }
  fenster(g, x - 48, y - 32, 38, 22, 1); re(g, x + 8, y - 32, 26, 32, '#2a1f18'); kreis(g, x + 29, y - 16, 1.8, '#e6bd66'); re(g, x - 62, y - 70, 124, 7, '#cfa04c'); schild(g, x, y - 80, 'HANDEL', 92); uhr(g, x, y - 58, 7, a * .1);
  if (S.leute.haendler) mensch(g, x + 46, y + 6, '#6a3f5a', '#26242a', a, 0);
}
function pavillon(g, x, y, a) {
  const f = S.schau.fertig, p = schauFortschritt(); g.fillStyle = '#31555288'; g.beginPath(); g.arc(x, y - 44, 58, Math.PI, 0); g.fill(); g.strokeStyle = '#cfa04c'; g.lineWidth = 3;
  for (const r of [58, 38, 18]) { g.beginPath(); g.ellipse(x, y - 44, r, 58, 0, Math.PI, 0); g.stroke(); } g.beginPath(); g.ellipse(x, y - 70, 52, 6, 0, 0, Math.PI); g.stroke();
  kasten(g, x - 126, y, 252, 46, 0, '#46474d'); re(g, x - 130, y - 50, 260, 6, '#cfa04c'); for (let i = 0; i < 8; i++) { if (i === 3 || i === 4) continue; const X = x - 116 + i * 30.5; g.fillStyle = '#ffc469'; g.beginPath(); g.arc(X + 9, y - 26, 8, Math.PI, 0); g.rect(X + 1, y - 26, 16, 18); g.fill(); }
  re(g, x - 30, y - 38, 60, 38, '#1d1a1c'); re(g, x - 24, y - 7, 48, 5, '#23262b'); re(g, x - 24, y - 7, 48 * p, 5, '#e9bf69'); rad(g, x, y - 23, 14, a * .6, p > 0 ? '#e9bf69' : '#6b6250');
  re(g, x - 1.5, y - 124, 3, 24, '#cfa04c'); g.fillStyle = '#b8452f'; g.beginPath(); g.moveTo(x + 1, y - 124); g.lineTo(x + 24 + Math.sin(a * 2) * 2, y - 118); g.lineTo(x + 1, y - 111); g.fill();
  for (let i = 0; i < Math.min(5, f); i++) { kreis(g, x - 108 + i * 18, y - 60, 6, '#e9bf69'); kreis(g, x - 108 + i * 18, y - 60, 3, '#a4452f'); }
  schild(g, x + 84, y - 62, 'SCHAU', 70); if (S.leute.erfinderin) mensch(g, x + 66, y + 6, '#3f6a62', '#7a4a2c', a, 0);
}
function schild(g, x, y, t, b) { re(g, x - b / 2, y - 11, b, 22, '#1d1f23'); g.strokeStyle = '#cfa04c'; g.lineWidth = 2; g.strokeRect(x - b / 2, y - 11, b, 22); g.fillStyle = '#f1d28f'; g.font = '700 15px Copperplate,Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1); }
function bauplatz(g, x, y, name, zeichen, matt) {
  g.globalAlpha = matt ? .62 : 1; g.strokeStyle = '#a5803f'; g.lineWidth = 2; g.setLineDash([9, 6]); g.strokeRect(x - 52, y - 62, 104, 62); g.setLineDash([]); g.fillStyle = '#0004'; g.fillRect(x - 52, y - 62, 104, 62);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e6bd66'; g.font = '700 30px Georgia,serif'; g.fillText(zeichen, x, y - (name ? 39 : 31)); if (name) { g.font = '600 16px -apple-system,system-ui,sans-serif'; g.fillText(name, x, y - 14); } g.globalAlpha = 1;
}

/* ---------- Bänder ---------- */
const hash = s => { let h = 0; for (const c of s) h = (h * 33 + c.charCodeAt(0)) % 9973; return h; };
let baender = [], bandKey = '', boden = null, bodenKey = '';
/* Verteilt Strecken auf Spuren: was sich überschneidet, liegt nebeneinander */
function spuren(l) {
  const frei = []; l.sort((a, b) => a.lo - b.lo);
  for (const q of l) { let i = frei.findIndex(e => e < q.lo - .02); if (i < 0) i = frei.length; frei[i] = q.hi; q.spur = i; }
  return frei.length;
}
function baenderNeu() {
  const ms = Object.values(S.maschinen), k = ms.map(m => m.id + m.prod + m.auto + m.ziele.map(z => z.zu).join()).join(';') + S.plaetze + S.kh.lvl;
  if (k === bandKey) return; bandKey = k; bodenKey = ''; const unten_ = uR();
  // Eingänge je Ziel nebeneinander
  const rein = {}; for (const m of ms) for (const z of m.ziele) (rein[z.zu] = rein[z.zu] || []).push(m.id);
  const waag = {}, senk = {}, wege = [];
  const strecke = (wo, r, id, a, b) => { const g = wo[r] || (wo[r] = {}), q = g[id] || (g[id] = { lo: 9e9, hi: -9e9 }); q.lo = Math.min(q.lo, a, b); q.hi = Math.max(q.hi, a, b); return q; };
  for (const m of ms) for (const z of m.ziele) {
    const A = ort(m.id), B = ort(z.zu), l = rein[z.zu], i = l.indexOf(m.id), breit = B.r === unten_ ? (B.breit ? 220 : 90) : 88, st = Math.min(B.r === unten_ ? 20 : 17, breit / Math.max(1, l.length - 1));
    const d1 = 46, d2 = B.r === unten_ ? (i - (l.length - 1) / 2) * st : -58 + i * st, g1 = A.r, g2 = B.r === unten_ ? unten_ - 1 : B.r, x1 = A.c + d1 / 150, x2 = B.c + d2 / 150;
    if (g1 === g2) { wege.push({ m, z, A, B, d1, d2, h1: strecke(waag, g1, m.id, x1, x2), g1, g2 }); continue; }
    // senkrechter Gang: möglichst einer, den diese Ware schon nutzt, sonst der leerste
    let best = 0, wert = 1e9; for (let v = 1; v <= 4; v++) { const x = v - .5, w = Math.abs(x - x1) + Math.abs(x - x2) + Object.keys(senk[v] || {}).length * .28 - (senk[v] && senk[v][m.id] ? 1.2 : 0); if (w < wert) { wert = w; best = v; } }
    wege.push({ m, z, A, B, d1, d2, g1, g2, v: best, h1: strecke(waag, g1, m.id, x1, best - .5), s: strecke(senk, best, m.id, g1, g2), h2: strecke(waag, g2, m.id, best - .5, x2) });
  }
  const nw = [], ns = []; for (let r = 0; r < unten_; r++) nw[r] = waag[r] ? spuren(Object.values(waag[r])) : 0; for (let v = 1; v <= 4; v++) ns[v] = senk[v] ? spuren(Object.values(senk[v])) : 0;
  // Maße der Halle
  const altB = WB; SX = [RAND + 75]; for (let c = 1; c < 5; c++) SX[c] = SX[c - 1] + 150 + (ns[c] ? ns[c] * SPUR + 6 : 0); WB = SX[4] + 75 + RAND;
  SY = [136]; for (let r = 1; r <= unten_; r++) SY[r] = SY[r - 1] + TAFEL + Math.max(16, nw[r - 1] * SPUR + 14) + 126 + (r === 2 ? 36 : r === unten_ ? 20 : 0);
  const yS = (r, q) => SY[r] + TAFEL + 7 + (q.spur + .5) * SPUR, xS = (v, q) => SX[v - 1] + 78 + (q.spur + .5) * SPUR;
  baender = wege.map(w => {
    const x1 = mx(w.A) + w.d1, x2 = mx(w.B) + w.d2, ya = my(w.A) + TAFEL - 4, ye = w.B.r === unten_ ? my(w.B) - 60 : my(w.B) + TAFEL - 4, y1 = yS(w.g1, w.h1);
    const p = w.v ? [[x1, ya], [x1, y1], [xS(w.v, w.s), y1], [xS(w.v, w.s), yS(w.g2, w.h2)], [x2, yS(w.g2, w.h2)], [x2, ye]] : [[x1, ya], [x1, y1], [x2, y1], [x2, ye]];
    let l = 0; const seg = []; for (let i = 1; i < p.length; i++) { const d = Math.abs(p[i][0] - p[i - 1][0]) + Math.abs(p[i][1] - p[i - 1][1]); seg.push([p[i - 1][0], p[i - 1][1], Math.sign(p[i][0] - p[i - 1][0]), Math.sign(p[i][1] - p[i - 1][1]), l, l + d]); l += d; }
    return { m: w.m, z: w.z, p, seg, l, f: WAREN[w.m.prod].f };
  });
  // Ausschnitt mitziehen, wenn die Halle breiter wird
  if (kam.fertig) { if (Math.abs(kam.z - innerWidth / altB) < .02) kam.z = innerWidth / WB; groesse(); }
}
const hebtHervor = b => b.m.id === gewaehlt || b.z.zu === gewaehlt;
function bodenZeichnen(px) {
  const wahl = gewaehlt && baender.some(hebtHervor) ? gewaehlt : '', k = bandKey + px + wahl; if (k === bodenKey) return; bodenKey = k; boden = boden || document.createElement('canvas'); boden.width = WB * px; boden.height = welthoehe() * px; const g = boden.getContext('2d'); g.scale(px, px);
  const hallenOben = SY[2] - 128, hallenUnten = SY[uR()] - 136;
  const WH = welthoehe(), reihen = hallenReihen(); re(g, 0, 0, WB, WH, '#24272a'); // Hof
  let s = 7; const z = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [a, b] of [[0, hallenOben], [hallenUnten, WH]]) for (let y = a; y < b; y += 13) for (let x = -(y % 26 ? 9 : 0); x < WB; x += 18) { const q = 33 + z() * 13; g.fillStyle = `rgb(${q + 4},${q + 5},${q + 7})`; g.beginPath(); g.roundRect(x + 1, y + 1, 16, 11, 3); g.fill(); }
  // Halle: Eisenplatten
  re(g, 8, hallenOben, WB - 16, hallenUnten - hallenOben, '#2b2d31'); for (let y = hallenOben; y < hallenUnten; y += 50) for (let x = 8; x < WB - 8; x += 50) { const q = 40 + z() * 9; g.fillStyle = `rgb(${q + 5},${q + 3},${q})`; const w = Math.min(49, WB - 9 - x), h = Math.min(49, hallenUnten - y - 1); g.fillRect(x, y, w, h); g.fillStyle = '#1b1c1f'; for (const [i, j] of [[4, 4], [w - 5, 4], [4, h - 5], [w - 5, h - 5]]) g.fillRect(x + i, y + j, 2, 2); }
  for (let r = 2; r < reihen + 2; r++) { const y = SY[r] + TAFEL, e = r === reihen + 1 ? hallenUnten : SY[r + 1] - 126; re(g, 8, y, WB - 16, e - y, '#0003'); } // Gänge
  // Rückwand mit Fenstern
  re(g, 8, hallenOben - 26, WB - 16, 30, '#5b3a30'); re(g, 8, hallenOben - 28, WB - 16, 5, '#cfa04c'); re(g, 8, hallenOben + 2, WB - 16, 4, '#1a1513'); for (let x = 26; x < WB - 40; x += 48) { g.fillStyle = '#ffb95444'; g.beginPath(); g.arc(x + 12, hallenOben - 11, 9, Math.PI, 0); g.rect(x + 3, hallenOben - 11, 18, 10); g.fill(); g.strokeStyle = '#8d6a2c'; g.lineWidth = 1.5; g.stroke(); }
  for (const x of [8, WB - 16]) re(g, x, hallenOben - 20, 8, hallenUnten - hallenOben + 20, '#6b4a34'); re(g, 8, hallenUnten - 4, WB - 16, 5, '#cfa04c');
  // Dampfrohre vom Kesselhaus
  if (S.kh.lvl) { const X = WB - 20, y0 = my(FEST.kh) - 20; let tief = 0; for (let r = 2; r < uR(); r++) if (Object.values(S.maschinen).some(m => m.auto && ort(m.id).r === r)) tief = r; if (tief) { rohr(g, [[mx(FEST.kh) + 50, y0], [X, y0], [X, reiheOben(tief) + 12]], 8, '#b9652f'); for (let r = 2; r <= tief; r++) { const l = Object.values(S.maschinen).filter(m => m.auto && ort(m.id).r === r); if (!l.length) continue; const y = reiheOben(r) + 12, xl = Math.min(...l.map(m => mx(ort(m.id)))); rohr(g, [[X, y], [xl + 40, y]], 6, '#b9652f'); for (const m of l) { const q = mx(ort(m.id)) + 40; rohr(g, [[q, y], [q, y + 80]], 5, '#c9743c'); kreis(g, q, y, 5, '#e6bd66'); } } } }
  // Bänder: Rand in der Farbe der Ware; ist eine Maschine gewählt, treten die anderen zurück
  g.lineJoin = 'round'; const linie = b => { g.beginPath(); b.p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); };
  for (const vorn of wahl ? [0, 1] : [1]) {
    const l = wahl ? baender.filter(b => +hebtHervor(b) === vorn) : baender; g.globalAlpha = vorn ? 1 : .28;
    if (wahl && vorn) { g.lineWidth = 19; g.strokeStyle = '#fff3c855'; l.forEach(linie); }
    for (const [w, c] of [[12.5, '#0b0c0e'], [10.5, ''], [7.5, '#1c1e22']]) for (const b of l) { g.lineWidth = w; g.strokeStyle = c || b.f; linie(b); }
    g.lineWidth = 1.7; for (const b of l) { g.strokeStyle = tn(b.f, 1.25); g.beginPath(); for (const [x, y, dx, dy, s0, e] of b.seg) for (let q = 18; q < e - s0 - 6; q += 40) { const X = x + dx * q, Y = y + dy * q; g.moveTo(X - dx * 2.5 - dy * 2.6, Y - dy * 2.5 - dx * 2.6); g.lineTo(X + dx * 2, Y + dy * 2); g.lineTo(X - dx * 2.5 + dy * 2.6, Y - dy * 2.5 + dx * 2.6); } g.stroke(); }
  }
  g.globalAlpha = 1;
}

/* ---------- Tafeln: was an der Maschine liegt ---------- */
const kz = n => n < 1000 ? String(Math.floor(n)) : n < 1e6 ? (n < 1e4 ? (n / 1e3).toFixed(1).replace('.', ',') : Math.floor(n / 1e3)) + 'k' : (n / 1e6).toFixed(1).replace('.', ',') + 'M';
function schrift(g, t, x, y, gr, f, al = 'center') { g.font = `700 ${gr}px -apple-system,system-ui,sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = f; g.fillText(t, x, y); }
/* Schrift verkleinern, bis sie passt */
function passend(g, t, x, y, gr, f, b, al) { g.font = `700 ${gr}px -apple-system,system-ui,sans-serif`; const w = g.measureText(t).width; schrift(g, t, x, y, w > b ? gr * b / w : gr, f, al); }
const ZIELNAME = { lager: 'Lager', verkauf: 'Handel', kh: 'Kesselhaus' };
/* Jede Maschine hat dieselbe Tafel mit drei Zeilen: was drin ist, wie es läuft, wohin es geht */
function tafel(g, m, x, y, hand) {
  const ks = Object.keys(m.ein), w = W(m.prod), bed = bedienTempo(m) > 0, b = 142, X = x - b / 2, Y = y + 14, hoch = 90;
  re(g, X, Y, b, hoch, '#15171b'); const n = ks.length, zb = b / Math.max(1, n);
  // Zeile 1: Bestand
  if (!n) { g.drawImage(bildchen(m.prod), X + 4, Y + 4, 23, 23); passend(g, w.n, X + 32, Y + 16, 17, '#f3ead6', b - 36, 'left'); }
  ks.forEach((k, i) => {
    const v = Math.floor(m.ein[k]), cap = puffer(m) * w.e[k], zx = X + zb * i, leer = v < w.e[k], f = leer ? '#ff8b75' : '#f3ead6';
    if (n < 3) { g.drawImage(bildchen(k), zx + 4, Y + 3, 23, 23); passend(g, cap < 100 ? `${v}/${cap}` : kz(v), zx + 29, Y + 15, n === 1 ? 19 : 17, f, zb - 31, 'left'); }
    else { g.drawImage(bildchen(k), zx + zb / 2 - 8, Y + 1, 16, 16); passend(g, kz(v), zx + zb / 2, Y + 22, 13, f, zb - 2); }
    re(g, zx + 4, Y + 29, zb - 8, 3, '#000'); re(g, zx + 4, Y + 29, (zb - 8) * Math.min(1, v / cap), 3, leer ? '#e2614a' : '#86bd70');
  });
  // Zeile 2: Fortschritt und Zustand
  const z = Y + 33, p = hand ? S.handProg : bed && m.kann ? Math.min(1, m.prog) : 0; let t, f = '#c9c2b2';
  if (hand) { t = 'von Hand'; f = '#f1d28f'; } else if (!bed) t = 'kein Automat';
  else if (m.st === 'fehlt') { t = fehltText(m.was); f = '#ff8b75'; } else if (m.st === 'voll') { t = 'Ausgang voll'; f = '#ff8b75'; } else if (m.st === 'dampf') { t = 'wenig Dampf'; f = '#f0a63c'; }
  else { t = kz(vollRate(m) * m.ausl * 60) + ' pro Min.'; f = '#9fd98a'; }
  if (p) re(g, X, z, b * p, 21, '#7a5a24aa'); passend(g, t, x, z + 11, 16, f, b - 8);
  // Zeile 3: wohin die Ware geht
  const q = Y + 54, zl = m.ziele; re(g, X, q, b, 36, tn(w.f, .3)); re(g, X, q, b, 2, w.f);
  if (zl.length < 2) {
    const d = zl[0], ziel = d ? d.zu : 'lager', un = d ? unterwegs(d) : 0;
    schrift(g, '→', X + 9, q + 19, 17, tn(w.f, 1.5)); g.drawImage(zielbild(ziel), X + 18, q + 7, 24, 24);
    passend(g, ZIELNAME[ziel] || W(S.maschinen[ziel].prod).n, X + 46, q + 12, 14, '#f3ead6', b - 49, 'left');
    const s = !d ? (bed || m.aus > 0 ? 'wird getragen' : 'kein Band') : un ? `${kz(un)} unterwegs` : bandGrund(m, d); passend(g, s, X + 46, q + 27, 14, d && !un ? '#ff9d86' : '#d8d1c0', b - 49, 'left');
  } else {
    schrift(g, '→', X + 7, q + 19, 14, tn(w.f, 1.5)); const zw = (b - 15) / zl.length;
    zl.forEach((d, i) => { const zx = X + 14 + zw * (i + .5), un = unterwegs(d), gr = Math.min(20, zw - 1); g.drawImage(zielbild(d.zu), zx - gr / 2, q + 3, gr, gr); passend(g, kz(un), zx, q + 29, 13, un ? '#f3ead6' : '#ff9d86', zw - 1); });
  }
  g.strokeStyle = '#6a5227'; g.lineWidth = 1.5; g.strokeRect(X, Y, b, hoch);
}
/* Bild für das Ziel eines Bandes: die Ware der Maschine oder das Gebäude */
const zielSpeicher = {};
function zielbild(z) {
  if (S.maschinen[z]) return bildchen(S.maschinen[z].prod); if (zielSpeicher[z]) return zielSpeicher[z];
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.scale(3, 3);
  if (z === 'lager') { g.fillStyle = '#a4553d'; g.beginPath(); g.moveTo(1, 14); g.lineTo(16, 3); g.lineTo(31, 14); g.fill(); re(g, 4, 14, 24, 15, '#8a6c4c'); re(g, 10, 18, 12, 11, '#1b1a1a'); re(g, 10, 23, 12, 1.5, '#cfa04c'); }
  else if (z === 'verkauf') { kreis(g, 16, 16, 13, '#8d6a2c'); kreis(g, 16, 16, 11.5, '#e9bf69'); g.fillStyle = '#5b3f10'; g.font = '700 17px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('T', 16, 17); }
  else { g.fillStyle = '#ff7a24'; g.beginPath(); g.moveTo(16, 2); g.quadraticCurveTo(30, 17, 23, 26); g.quadraticCurveTo(16, 33, 9, 26); g.quadraticCurveTo(3, 18, 11, 12); g.quadraticCurveTo(14, 9, 16, 2); g.fill(); g.fillStyle = '#ffd96a'; g.beginPath(); g.ellipse(16, 23, 5, 6, 0, 0, T); g.fill(); }
  return zielSpeicher[z] = c;
}

/* ---------- Kamera und Bild ---------- */
const kam = { x: 0, y: 0, z: 1, min: .3 }; let leinwand, G, DPR = 1, uhrzeit = 0, wahlZiele = null, gewaehlt = null; const lauf = {};
const oben = () => document.getElementById('kopf').offsetHeight + (document.getElementById('ziel').firstChild ? 56 : 6), unten = () => 110 + (S.hand.length ? 56 : 0);
function groesse() {
  baenderNeu();
  DPR = Math.min(2.5, window.devicePixelRatio || 1); leinwand.width = innerWidth * DPR; leinwand.style.height = hoehe() + 'px'; leinwand.height = hoehe() * DPR;
  kam.min = Math.min(innerWidth / WB, (hoehe() - oben() - 60) / welthoehe()); if (kam.z < kam.min || !kam.fertig) { kam.fertig = 1; kam.z = Math.min(1.1, innerWidth / WB); kam.x = (WB - innerWidth / kam.z) / 2; kam.oben = true; } klemme();
}
function klemme() {
  if (kam.oben) kam.y = -oben() / kam.z; // bleibt am oberen Rand, bis man selbst schiebt
  kam.z = Math.max(kam.min, Math.min(2.6, kam.z)); const w = innerWidth / kam.z, h = hoehe() / kam.z, o = oben() / kam.z, u = (unten() + (document.getElementById('blatt').hidden ? 0 : hoehe() * .55)) / kam.z;
  kam.x = w >= WB ? (WB - w) / 2 : Math.max(0, Math.min(WB - w, kam.x)); kam.y = Math.max(-o, Math.min(Math.max(-o, welthoehe() - h + u), kam.y));
}
function zeigeOrt(id) { baenderNeu(); kam.oben = false; const o = ort(id); if (!o) return; const h = hoehe(); kam.y = my(o) + 116 - h * .38 / kam.z; kam.x = mx(o) - innerWidth / kam.z / 2; klemme(); }
function trefferBei(sx, sy) { baenderNeu(); const x = kam.x + sx / kam.z, y = kam.y + sy / kam.z; for (const id of orteListe()) { const o = ort(id), X = mx(o), Y = my(o); if (Math.abs(x - X) < (o.breit ? 148 : 75) && y > Y - 124 && y < Y + 106) return id; } return null; }

function zeichne(dt) {
  uhrzeit += dt; baenderNeu(); if (kam.oben) klemme(); const g = G, px = Math.min(1.8, Math.max(.6, Math.ceil(kam.z * DPR * 2.5) / 2.5)); bodenZeichnen(px);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#16181b'; g.fillRect(0, 0, leinwand.width, leinwand.height); const k = kam.z * DPR; g.setTransform(k, 0, 0, k, -kam.x * k, -kam.y * k); g.drawImage(boden, 0, 0, WB, welthoehe());
  const y0 = kam.y - 20, y1 = kam.y + hoehe() / kam.z + 20;
  // Echte Ware auf den Bändern: jedes Bild ist ein Stück oder ein Bündel
  let anzahl = 0; for (const b of baender) anzahl += b.z.weg.length; const viele = anzahl > 350;
  const wahl = gewaehlt && baender.some(hebtHervor);
  for (const b of baender) { g.globalAlpha = wahl && !hebtHervor(b) ? .3 : 1; const im = bildchen(b.m.prod); let si = 0; for (const [n, t, T0] of b.z.weg) {
    const s0 = Math.max(0, Math.min(b.l, b.l * (1 - (t - Math.min(rest, t)) / T0))); while (si > 0 && b.seg[si][4] > s0) si--; while (si < b.seg.length - 1 && b.seg[si][5] < s0) si++;
    const q = b.seg[si], X = q[0] + q[2] * (s0 - q[4]), Y = q[1] + q[3] * (s0 - q[4]); if (Y < y0 || Y > y1) continue;
    if (viele) { g.fillStyle = b.f; g.fillRect(X - 5, Y - 5, 10, 10); } else { if (n > 1) re(g, X - 8, Y - 8, 16, 16, '#5b3f2a'); g.drawImage(im, X - 8, Y - 8, 16, 16); } } }
  g.globalAlpha = 1;
  const hand = S.hand[0] && S.handLaeuft ? S.hand[0].id : null;
  const naechste = 'p' + S.plaetze;
  for (const id of orteListe()) {
    const o = ort(id), x = mx(o), y = my(o); if (y + 110 < y0 || y - 130 > y1) continue; const m = S.maschinen[id];
    if (id === 'kh') kesselhaus(g, x, y, uhrzeit); else if (id === 'lager') lagerhaus(g, x, y, uhrzeit); else if (id === 'verkauf') kontor(g, x, y, uhrzeit); else if (id === 'schau') pavillon(g, x, y, uhrzeit);
    else if (m) {
      const an = m.st === 'an' || m.st === 'dampf' || hand === id; lauf[id] = (lauf[id] || hash(id) % 7) + (an ? dt * (m.st === 'dampf' ? .5 : 1) * Math.min(3, 1 + m.lvl * .04) : 0); zeichneMaschine(g, m, x, y, lauf[id], an);
      const fertig = m.aus >= 1 ? kz(m.aus) + ' fertig' : '', sb = fertig ? 40 + fertig.length * 8.6 : 32; re(g, x - 70, y - 120, sb, 32, '#1b1d21f0'); g.strokeStyle = '#8d6a2c'; g.lineWidth = 1.5; g.strokeRect(x - 70, y - 120, sb, 32); g.drawImage(bildchen(m.prod), x - 67, y - 117, 26, 26); if (fertig) schrift(g, fertig, x - 38, y - 103, 15.5, '#f1d28f', 'left');
      if (m.lvl) { re(g, x - 70, y - 86, 32, 15, '#1b1d21e8'); g.fillStyle = '#f1d28f'; g.font = '700 13px -apple-system,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.lvl, x - 54, y - 78); }
      if (m.auto) helfer(g, m.auto, x + 46, y + 8, lauf[id], an); if (hand === id) mensch(g, x - 34, y + 9, '#8a5a33', '#4a3a2a', uhrzeit, 1); if (S.mechanikAn === id && S.leute.mechanik) mensch(g, x + 20, y + 10, '#9a3f3a', '#c9743c', uhrzeit, an);
      if (m.auto || S.mechanikAn === id) { const f = { an: '#86d068', dampf: '#f0a63c', fehlt: '#e2614a', voll: '#e2614a' }[m.st]; if (f) { kreis(g, x + 60, y - 108, 9, '#17191c'); kreis(g, x + 60, y - 108, 6, f); if (m.st === 'fehlt') g.drawImage(bildchen(m.was), x + 34, y - 118, 20, 20); } }
      tafel(g, m, x, y, hand === id);
    } else if (id[0] === 'f') { const w = WAREN[id.slice(2)]; bauplatz(g, x, y, w.n, '+', S.geld < kBau(id.slice(2))); }
    else { const nr = +id.slice(1); if (nr < S.plaetze) bauplatz(g, x, y, 'frei', '+'); else if (id === naechste) bauplatz(g, x, y, kurz(kPlatz()) + ' T', '🔒', S.geld < kPlatz()); else bauplatz(g, x, y, '', '', 1); }
    if (gewaehlt === id || (wahlZiele && wahlZiele.includes(id))) { const b = o.breit ? 272 : 140; g.strokeStyle = wahlZiele ? (Math.sin(uhrzeit * 6) > 0 ? '#fff0c0' : '#e6bd66') : '#f1d28f'; g.lineWidth = wahlZiele ? 5 : 3; g.beginPath(); g.roundRect(x - b / 2, y - 126, b, o.breit || id === 'verkauf' ? 142 : 236, 10); g.stroke(); }
    if (id === 'kh' && S.kh.lvl) { re(g, x - 71, y + 14, 142, 26, '#15171bf0'); g.strokeStyle = '#6a5227'; g.lineWidth = 1.5; g.strokeRect(x - 71, y + 14, 142, 26); g.drawImage(bildchen('kohle'), x - 67, y + 15, 23, 23); schrift(g, `${kz(S.kh.kohle)}/${kz(khMax())}`, x - 40, y + 27.5, 18, S.kh.kohle > 0 ? '#f3ead6' : '#ff8b75', 'left'); }
  }
  for (let i = rauch.length - 1; i >= 0; i--) { const p = rauch[i]; p.t += dt; p.y -= dt * 17; p.x += p.vx * dt; if (p.t > 2.6) { rauch.splice(i, 1); continue; } g.globalAlpha = (1 - p.t / 2.6) * .3; g.fillStyle = p.h ? '#e8e8ea' : '#b5b0aa'; g.beginPath(); g.arc(p.x, p.y, p.r + p.t * 5, 0, T); g.fill(); } g.globalAlpha = 1;
}

/* ---------- Bilder der Waren ---------- */
const bildSpeicher = {};
function bildchen(k) {
  if (bildSpeicher[k]) return bildSpeicher[k]; const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.scale(3, 3); const f = WAREN[k].f, d = tn(f, .6), h = tn(f, 1.4); g.lineJoin = 'round';
  const poly = (p, F) => { g.fillStyle = F; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); };
  const barren = (x, y) => { poly([[x + 3, y], [x + 13, y], [x + 16, y + 8], [x, y + 8]], f); poly([[x + 3, y], [x + 13, y], [x + 14, y + 3], [x + 2, y + 3]], h); };
  switch (k) {
    case 'holz': for (const [x, y] of [[4, 17], [15, 17], [9.5, 8]]) { kreis(g, x + 6, y + 6, 6, d); kreis(g, x + 6, y + 6, 4.6, h); g.strokeStyle = f; g.lineWidth = 1; g.beginPath(); g.arc(x + 6, y + 6, 2.4, 0, T); g.stroke(); } break;
    case 'bretter': for (const [x, y] of [[3, 20], [5, 13], [3, 6]]) { re(g, x, y, 24, 6, f); re(g, x, y, 24, 1.6, h); re(g, x, y + 5, 24, 1.4, d); } break;
    case 'sand': case 'lehm': poly([[2, 27], [11, 11], [16, 8], [21, 12], [30, 27]], f); poly([[11, 11], [16, 8], [14, 20], [2, 27]], h); poly([[21, 12], [30, 27], [20, 27]], d); break;
    case 'kautschuk': poly([[7, 10], [25, 10], [23, 28], [9, 28]], '#8a929d'); re(g, 6, 8, 20, 4, '#c5ccd4'); g.fillStyle = '#eee8d8'; g.beginPath(); g.ellipse(16, 9, 8, 3, 0, 0, T); g.fill(); g.strokeStyle = f; g.lineWidth = 2; g.beginPath(); g.arc(16, 9, 9, Math.PI, 0); g.stroke(); re(g, 8, 17, 16, 5, f); break;
    case 'kupfererz': case 'zinkerz': case 'eisenerz': case 'kohle': case 'kalk': poly([[3, 26], [5, 16], [12, 12], [18, 17], [18, 27]], f); poly([[5, 16], [12, 12], [11, 20]], h); poly([[15, 27], [16, 18], [23, 13], [29, 19], [29, 27]], d); poly([[16, 18], [23, 13], [23, 21]], f); poly([[9, 14], [13, 5], [21, 7], [22, 14], [16, 17]], f); poly([[13, 5], [21, 7], [15, 11]], h); break;
    case 'kupfer': case 'zink': case 'messing': case 'stahl': case 'eisen': barren(8, 6); barren(1, 17); barren(15, 17); break;
    case 'ziegel': for (const [x, y] of [[2, 21], [16, 21], [9, 14], [2, 7], [16, 7]]) { re(g, x, y, 13, 6, f); re(g, x, y, 13, 1.5, h); } break;
    case 'glas': g.globalAlpha = .85; re(g, 6, 4, 20, 24, f); g.globalAlpha = 1; poly([[9, 24], [21, 7], [24, 7], [12, 24]], '#ffffff99'); g.strokeStyle = h; g.lineWidth = 2; g.strokeRect(6, 4, 20, 24); break;
    case 'gummi': g.strokeStyle = '#17191c'; g.lineWidth = 8; g.beginPath(); g.arc(16, 16, 9, 0, T); g.stroke(); g.strokeStyle = f; g.lineWidth = 6; g.stroke(); g.strokeStyle = h; g.lineWidth = 1.5; g.beginPath(); g.arc(16, 16, 10.5, 3.3, 5); g.stroke(); break;
    case 'zahnrad': rad(g, 13, 14, 11, 0, f); rad(g, 24, 24, 7, .2, '#b06a35'); break;
    case 'rohr': rohr(g, [[5, 27], [5, 11], [19, 11]], 7, f); rohr(g, [[12, 27], [12, 20], [28, 20]], 6, f); re(g, 18, 6, 4, 10, d); break;
    case 'blech': g.save(); g.translate(16, 16); g.rotate(-.18); for (let i = 2; i >= 0; i--) { re(g, -13 + i, -8 + i * 3, 25, 14, i ? d : f); } re(g, -13, -8, 25, 2, h); nieten(g, -10, -4, 19, 5, '#e8eef4'); nieten(g, -10, 3, 19, 5, '#e8eef4'); g.restore(); break;
    case 'feuerung': re(g, 4, 7, 24, 21, '#7d4838'); re(g, 3, 5, 26, 4, '#a9634c'); g.fillStyle = '#20120e'; g.beginPath(); g.arc(16, 18, 8, Math.PI, 0); g.rect(8, 18, 16, 8); g.fill(); poly([[10, 26], [11, 19], [14, 22], [16, 14], [19, 21], [22, 19], [22, 26]], '#ff8a30'); poly([[13, 26], [16, 19], [19, 26]], '#ffdf7a'); break;
    case 'ventil': re(g, 3, 17, 26, 8, f); re(g, 3, 15, 4, 12, h); re(g, 25, 15, 4, 12, h); re(g, 14, 9, 4, 9, d); g.strokeStyle = '#c4452f'; g.lineWidth = 3; g.beginPath(); g.ellipse(16, 8, 9, 4, 0, 0, T); g.stroke(); break;
    case 'kolben': re(g, 8, 4, 16, 12, f); re(g, 8, 4, 4, 12, h); re(g, 8, 7, 16, 1.5, d); re(g, 8, 11, 16, 1.5, d); re(g, 14, 16, 4, 9, d); kreis(g, 16, 26, 4.5, f); kreis(g, 16, 26, 2, '#23262b'); break;
    case 'uhrwerk': kreis(g, 16, 17, 12, '#8d6a2c'); kreis(g, 16, 17, 10, '#2a2320'); rad(g, 13, 14, 6.5, 0, f); rad(g, 20, 21, 5.5, .3, '#c9743c'); re(g, 14, 2, 4, 4, f); break;
    case 'manometer': uhr(g, 16, 14, 10, -.8); g.strokeStyle = '#3a332a'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { const a = -3.6 + i * .7; g.beginPath(); g.moveTo(16 + Math.cos(a) * 7, 14 + Math.sin(a) * 7); g.lineTo(16 + Math.cos(a) * 9, 14 + Math.sin(a) * 9); g.stroke(); } re(g, 13, 25, 6, 5, '#d0a552'); break;
    case 'kessel': g.fillStyle = f; g.beginPath(); g.roundRect(3, 9, 26, 15, 7); g.fill(); g.fillStyle = h; g.beginPath(); g.roundRect(7, 11, 18, 3, 1.5); g.fill(); re(g, 9, 9, 2, 15, '#e6bd66'); re(g, 21, 9, 2, 15, '#e6bd66'); re(g, 14, 3, 4, 7, '#6a6f78'); re(g, 7, 24, 4, 4, '#4a4d54'); re(g, 21, 24, 4, 4, '#4a4d54'); break;
    case 'aufzieh': g.save(); g.translate(15, 29); helfer(g, 1, 0, 0, 0, 0); g.restore(); break;
    case 'dampfautomat': g.save(); g.translate(17, 30); g.scale(.7, .7); helfer(g, 2, 0, 0, 0, 0); g.restore(); break;
    case 'roboter': g.save(); g.translate(17, 30); g.scale(.56, .56); helfer(g, 3, 0, 0, 0, 0); g.restore(); break;
    case 'dampfmaschine': re(g, 2, 24, 28, 4, '#4a4d54'); re(g, 4, 13, 9, 11, f); re(g, 4, 13, 3, 11, h); re(g, 12, 17, 9, 3, '#e8eef4'); rad(g, 22, 15, 9, .1, '#d0a552'); re(g, 6, 5, 4, 8, '#6a6f78'); break;
    case 'lokomotive': re(g, 3, 9, 9, 14, f); re(g, 5, 11, 5, 5, '#ffd98a'); re(g, 2, 7, 11, 2.5, '#d0a552'); g.fillStyle = tn(f, .75); g.beginPath(); g.roundRect(11, 13, 17, 10, 4); g.fill(); re(g, 22, 6, 4, 8, '#33363c'); re(g, 21, 5, 6, 2, '#d0a552'); kreis(g, 16, 12.5, 2.2, '#d0a552'); for (const [x, r] of [[8, 4], [17, 4], [25, 3]]) { kreis(g, x, 25.5, r, '#d0a552'); kreis(g, x, 25.5, r - 1.6, '#23262b'); } poly([[27, 23], [31, 28], [26, 28]], '#8a929d'); break;
  }
  return bildSpeicher[k] = c;
}
const bildUrls = {}; const ico = (k, kl = '') => `<img class="ico ${kl}" alt="" src="${bildUrls[k] || (bildUrls[k] = bildchen(k).toDataURL())}">`;
