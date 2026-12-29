/* Volldampf 1.1.1 – Bedienung */
'use strict';
const VERSION = '1.1.1', SP = 'volldampf_stand', SC = 'volldampf_verwaltung';
const $ = id => document.getElementById(id);
const nf = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }), nf1 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }), nf2 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
function kurz(x) {
  if (x < 1e5) return nf.format(Math.floor(x));
  if (x < 1e6) return nf.format(x / 1e3) + ' Tsd.';
  for (const [g, n] of [[1e18, 'Trill.'], [1e15, 'Brd.'], [1e12, 'Bio.'], [1e9, 'Mrd.'], [1e6, 'Mio.']]) if (x >= g) return (x / g < 100 ? nf2 : nf).format(x / g) + ' ' + n;
}
const klein = x => x < 10 ? nf2.format(x) : x < 1000 ? nf1.format(x) : kurz(x);
const dauer = s => { const h = Math.floor(s / 3600), m = Math.round(s % 3600 / 60); return h >= 48 ? `${Math.floor(h / 24)} Tage` : h ? `${h} Std. ${m} Min.` : s < 60 ? `${Math.round(s)} Sek.` : `${m} Min.`; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const btn = (a, x, t, an = true, kl = '', grund = 'Das geht gerade nicht') => `<button class="knopf ${kl}${an ? '' : ' aus'}" data-a="${a}" data-x="${x}" ${an ? '' : `aria-disabled="true" data-g="${grund}"`}>${t}</button>`;
const kauf = (a, x, preis, vor = '') => btn(a, x, `${vor}${kurz(preis)} T`, S.geld >= preis, '', `Dir fehlen noch ${kurz(Math.ceil(preis - S.geld))} Taler`);
const bal = (p, kl = '') => `<div class="balken ${kl}"><i style="width:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%"></i></div>`;

let leisteAuf = false, leisteZeit = 0;
let tab = null, auswahl = null, verbindeVon = null, kaufMenge = 1, kette = null, druck = false, letzteAktion = 0, verwAuf = '';
const eingabeAktiv = () => { const e = document.activeElement; return e && (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA') && $('blatt').contains(e); };

melde = (t, art) => { const d = document.createElement('div'); d.textContent = t; if (art) d.className = art; const b = $('meldungen'); while (b.children.length > 2) b.firstChild.remove(); b.append(d); setTimeout(() => d.remove(), 2900); };
function fenster_(html) { $('fenster').innerHTML = `<div role="dialog">${html}</div>`; $('fenster').hidden = false; }
let jaTun = null;
function frage(titel, text, ja, tun) { jaTun = tun; fenster_(`<h2>${titel}</h2><p>${text}</p><div class="reihe">${btn('fzu', '', 'Abbrechen', true, 'neben')}${btn('fja', '', ja, true, 'rot')}</div>`); }

/* ---------- Kopf, Leiste ---------- */
const SVGS = {
  lager: '<path d="M3 10 12 4l9 6v10H3zM7 20v-7h10v7M7 16h10"/>', ketten: '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="12" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8.7 7.3 6.6 3.4M8.7 16.7l6.6-3.4"/>',
  auftraege: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', ausbau: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"/>',
  schau: '<path d="M4 20h16M5 20v-6a7 7 0 0 1 14 0v6M12 7V3l5 1.5L12 6M12 7v13M8.5 9v11M15.5 9v11"/>', mehr: '<path d="M4 7h16M4 12h16M4 17h16"/>'
};
const TABS = [['lager', 'Lager'], ['ketten', 'Ketten'], ['auftraege', 'Aufträge'], ['ausbau', 'Ausbau'], ['schau', 'Schau'], ['mehr', 'Mehr']];
const setz = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
function kopf() {
  if (druck) return;
  const v = dampf.kap ? dampf.bedarf / dampf.kap : 0, w = -120 + 240 * Math.min(1.1, v);
  setz($('kopf'), `<div class="oben"><div class="geld"><b>${kurz(S.geld)} Taler</b><small>${einnahme.proMin > .5 ? '+' + kurz(einnahme.proMin) + ' pro Min. über Bänder' : 'Verkauf von Hand'}</small></div>
  <button class="dampf ${v > 1.001 ? 'knapp' : ''}" data-a="ort" data-x="kh" aria-label="Dampf"><span><b>${kurz(dampf.bedarf)} / ${kurz(dampf.kap)}</b><small>${v > 1.001 ? 'zu wenig Dampf' : 'Dampf'}</small></span>
  <svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="#8d6a2c"/><circle cx="22" cy="22" r="17" fill="#efe6cf"/><path d="M34.500 29.200A14.500 14.500 0 0 0 34.500 14.800" stroke="#c4452f" stroke-width="3.500" fill="none"/><path d="M9.500 29.200A14.500 14.500 0 0 1 9.500 14.800" stroke="#6f9d58" stroke-width="3.500" fill="none"/><path d="M22 24V8" stroke="#2a211a" stroke-width="2.200" stroke-linecap="round" transform="rotate(${Math.round(w)} 22 22)"/><circle cx="22" cy="22" r="3.200" fill="#8d6a2c"/></svg></button></div><div class="lagerzeile" id="lagerzeile"></div>`);
  lagerzeile();
  const punkt = { auftraege: S.auftraege.some(a => S.lager[a.ware] >= a.n), schau: !S.schau.auto && Object.keys(exponat().w).some(k => S.lager[k] >= 1 && (S.schau.drin[k] || 0) < schauBedarf(k)) && S.gesamt.zahnrad > 200 };
  setz($('leiste'), TABS.map(([k, n]) => `<button data-a="tab" data-x="${k}" class="${tab === k ? 'an' : ''}"><svg viewBox="0 0 24 24">${SVGS[k]}</svg>${n}${punkt[k] ? '<i></i>' : ''}</button>`).join(''));
  arbeitsliste();
  $('griff').querySelector('i').hidden = !punkt.auftraege && !punkt.schau;
  const h = $('kopf').offsetHeight; if (kopf.h !== h) { kopf.h = h; $('app').style.setProperty('--oben', h + 'px'); }
}
/* Alle Waren mit Menge, immer sichtbar */
function lagerzeile() {
  const el = $('lagerzeile'); if (!el) return; const max = lagerMax();
  const l = Object.keys(WAREN).filter(k => S.gesamt[k] > 0 || S.lager[k] > 0).sort((a, b) => W(b).s - W(a).s), x = el.scrollLeft;
  const h = l.length ? l.map(k => `<button data-a="tab" data-x="lager" aria-label="${W(k).n}">${ico(k, 's')}<b class="${S.lager[k] >= max ? 'warnt' : S.lager[k] ? '' : 'leer'}">${kurz(S.lager[k])}</b></button>`).join('') : '<span>Lager: noch leer</span>';
  if (el._h !== h) { setz(el, h); el.scrollLeft = x; }
}
/* Die Leiste ist weg, solange sie nicht gebraucht wird */
function leiste(auf) { leisteAuf = auf; leisteZeit = Date.now(); document.body.classList.toggle('zu', !auf); klemme(); }

/* ---------- Arbeitsliste: was von Hand läuft und was danach kommt ---------- */
function arbeitsliste() {
  const el = $('arbeit'), l = S.hand.filter(h => S.maschinen[h.id]), da = l.length > 0;
  if (el.hidden === da) { el.hidden = !da; document.body.classList.toggle('arbeitet', da); klemme(); }
  if (!da) { el._h = ''; return; }
  if (!druck) {
    const x = el.querySelector('.folge'), s = x ? x.scrollLeft : 0, alt = el._h;
    setz(el, `<div class="folge">${l.map((h, i) => { const n = W(S.maschinen[h.id].prod).n; return `${i ? '<span class="dann">→</span>' : ''}<div class="auftrag ${i ? '' : 'jetzt'}">${ico(S.maschinen[h.id].prod, 's')}<span>${i && l.length > 2 ? '' : n + ' '}<b>${h.n}×</b></span><button data-a="handweg" data-x="${h.k}" aria-label="${n} aus der Liste entfernen">✕</button>${i ? '' : '<div class="balken"><i></i></div>'}</div>`; }).join('')}</div><small>${handZahl()} von ${handMax()}</small>`);
    if (alt !== el._h) el.querySelector('.folge').scrollLeft = s;
  }
  const b = el.querySelector('.balken i'); if (b) b.style.width = Math.round(S.handProg * 100) + '%';
}
function handStand(id) {
  const t = S.hand.map((h, i) => h.id !== id ? '' : i ? `an ${i + 1}. Stelle, ${h.n} vorgemerkt` : `läuft, noch ${h.n}`).filter(Boolean);
  return `<p class="stand"><b class="${t.length ? 'gut' : ''}">${t.join(' · ') || 'nichts vorgemerkt'}</b><br>Arbeitsliste: ${handZahl()} von ${handMax()}</p>`;
}

/* ---------- Ziele am Anfang ---------- */
const hat = p => Object.values(S.maschinen).some(m => m.prod === p), hatAuto = p => Object.values(S.maschinen).some(m => m.prod === p && m.auto), band = (a, b) => Object.values(S.maschinen).some(m => m.prod === a && m.ziele.some(z => b === z.zu || (S.maschinen[z.zu] && S.maschinen[z.zu].prod === b)));
const ZIELE = [
  ['Tippe auf die Kupfergrube und baue von Hand Kupfererz ab.', () => S.gesamt.kupfererz >= 5],
  ['Verkaufe Erz unter „Lager“ und baue auf einem freien Platz einen Kupferofen.', () => hat('kupfer')],
  ['Baue die Zinkgrube und danach einen Zinkofen.', () => hat('zink')],
  ['Stelle Kupfer und Zink her, dann baue eine Messinggießerei.', () => hat('messing')],
  ['Aus Messing werden Zahnräder: Baue eine Zahnradfräse.', () => hat('zahnrad')],
  ['Baue Sägewerk und Automatenwerkstatt.', () => hat('aufzieh')],
  ['Fertige von Hand deinen ersten Aufziehautomaten.', () => S.gesamt.aufzieh >= 1],
  ['Tippe auf eine Maschine und stelle den Automaten dort ein.', () => Object.values(S.maschinen).some(m => m.auto)],
  ['Leg ein Band von der Kupfergrube zum Kupferofen. Damit geht es viel schneller als getragen.', () => band('kupfererz', 'kupfer')],
  ['Automatisiere die ganze Kette von den Gruben bis zu den Zahnrädern, mit Band zum Handel.', () => ['kupfererz', 'zinkerz', 'kupfer', 'zink', 'messing', 'zahnrad'].every(hatAuto) && band('messing', 'zahnrad') && band('zahnrad', 'verkauf')],
  ['Lass auch die Aufziehautomaten allein bauen und ins Lager laufen.', () => hatAuto('aufzieh') && band('aufzieh', 'lager')],
  ['Baue das Kesselhaus und verbinde die Kohlezeche damit.', () => S.kh.lvl > 0 && band('kohle', 'kh')],
  ['Liefere alles für die Astronomische Uhr zur Weltausstellung.', () => S.schau.fertig >= 1],
  ['Baue deinen ersten Dampfautomaten.', () => S.gesamt.dampfautomat >= 1],
  ['Baue deine erste Lokomotive.', () => S.gesamt.lokomotive >= 1]
];
function zielZeile() {
  while (S.ziel < ZIELE.length && ZIELE[S.ziel][1]()) { S.ziel++; if (S.ziel > 1 && S.ziel <= ZIELE.length) melde('Ziel geschafft!'); }
  const z = ZIELE[S.ziel]; setz($('ziel'), z && !verbindeVon && !auswahl && !S.zielAus ? `<button data-a="zielaus"><b>Ziel</b>${z[0]}</button>` : '');
}

/* ---------- Blätter ---------- */
const ZIER = '<svg class="zier" viewBox="0 0 230 30" fill="none" stroke="#d0a552" stroke-width="2"><path d="M100 16C84 16 82 5 70 5c-8 0-9 10-2 10 5 0 5-6 1-6M68 15C50 17 48 7 36 8c-8 1-7 10 0 9 4 0 4-5 1-5M36 17 4 16M130 16c16 0 18-11 30-11 8 0 9 10 2 10-5 0-5-6-1-6M162 15c18 2 20-8 32-7 8 1 7 10 0 9-4 0-4-5-1-5M194 17l32-1"/><circle cx="115" cy="15" r="11" fill="#2d3137"/><circle cx="115" cy="15" r="11" stroke-width="5" stroke-dasharray="4.320 4.320"/><circle cx="115" cy="15" r="4" fill="#c9743c"/></svg>';
function blatt() {
  const auf = tab || auswahl; $('blatt').hidden = !auf; gewaehlt = auswahl; if (!auf) return;
  if (druck || eingabeAktiv()) return;
  const [t, u, h] = auswahl ? blattOrt() : BLATT[tab]();
  setz($('blattkopf'), `${ZIER}<h2>${t}${u ? `<small>${u}</small>` : ''}</h2><button class="schliess" data-a="zu" aria-label="Schließen">✕</button>`); setz($('blattinhalt'), h);
}
function oeffne(t, o) { tab = t; auswahl = o; druck = false; if (document.activeElement) document.activeElement.blur(); $('blattinhalt').scrollTop = 0; leiste(!!t); blatt(); if (o) { zeigeOrt(o); } else klemme(); kopf(); }
const mengeWahl = () => `<div class="wahl" style="margin-bottom:8px">${[1, 10, 'max'].map(n => `<button data-a="menge" data-x="${n}" class="${kaufMenge === n ? 'an' : ''}">${n === 'max' ? 'Maximal' : n + '×'}</button>`).join('')}</div>`;
/* Preis für mehrere Stufen auf einmal */
function stapel(m, feld, fn, max) { const alt = m[feld]; let n = 0, s = 0; const ziel = kaufMenge === 'max' ? 200 : kaufMenge; while (n < ziel && m[feld] < max) { const k = fn(m); if (kaufMenge === 'max' && n && s + k > S.geld) break; s += k; n++; m[feld]++; } m[feld] = alt; return { n, s }; }

const STAT = m => ({ an: ['läuft', 'gut'], dampf: ['läuft langsamer, zu wenig Dampf', 'warnt'], fehlt: ['steht: ' + (m.was ? fehltText(m.was) : ''), 'schlecht'], voll: ['steht: Ausgang voll', 'schlecht'], hand: ['wartet auf Handarbeit', ''] }[m.st]);
const ortName = z => z === 'verkauf' ? 'Handel (verkaufen)' : z === 'lager' ? 'Lager' : z === 'kh' ? 'Kesselhaus' : W(S.maschinen[z].prod).m;

function blattOrt() {
  const id = auswahl, m = S.maschinen[id];
  if (id === 'kh') return blattKessel();
  if (!m) return blattBau(id);
  const w = W(m.prod), an = bedienTempo(m) > 0, st = STAT(m), e = w.e || {};
  let h = '';
  // Produktion
  h += `<div class="karte"><h3>Produktion</h3><div>${Object.keys(e).map(k => `${e[k]} ${ico(k, 's')} ${W(k).n}`).join(' + ')}${Object.keys(e).length ? ' → ' : ''}${nf2.format(menge(m))} ${ico(m.prod, 's')} ${w.n}</div>
  <p>${an ? `${klein(vollRate(m) * 60)} pro Min. bei voller Fahrt · Auslastung ${Math.round(m.ausl * 100)} % · Dampf ${klein(dampfBedarf(m))}` : `von Hand ${klein(zeitBasis(m.prod) / maschTempo(m) / handTempo())} Sek. je Durchgang`}</p>`;
  const komm = k => Object.values(S.maschinen).reduce((a, o) => a + (o.prod === k ? o.ziele.filter(z => z.zu === id).reduce((b, z) => b + unterwegs(z), 0) : 0), 0);
  for (const k in e) h += `<div class="zeile">${ico(k, 's')}<div class="mitte">${W(k).n}: <b>${kurz(m.ein[k])}</b> von ${kurz(puffer(m) * e[k])}<small>${kurz(komm(k))} unterwegs · ${kurz(S.lager[k])} im Lager</small>${bal(m.ein[k] / (puffer(m) * e[k]))}</div></div>`;
  h += `<div class="zeile">${ico(m.prod, 's')}<div class="mitte">${w.n}: <b>${kurz(m.aus)}</b> fertig<small>${m.ziele.length ? 'geht aufs Band' : 'wird ins Lager getragen'} · ${kurz(S.lager[m.prod])} im Lager</small>${bal(m.aus / ausMax(m), m.aus >= ausMax(m) ? 'warn' : '')}</div></div>`;
  if (Object.keys(e).length) h += `<div class="zeile"><div class="mitte">Aus dem Lager holen<small>Der Automat holt sich Fehlendes selbst, auch ohne Band</small></div><div class="wahl schmal"><button data-a="holen" data-x="${id}|0" class="${m.holen === false ? 'an' : ''}">Nein</button><button data-a="holen" data-x="${id}|1" class="${m.holen === false ? '' : 'an'}">Ja</button></div></div>`;
  h += '</div>';
  // Handarbeit
  const inArbeit = k => S.hand.some(q => S.maschinen[q.id] && S.maschinen[q.id].prod === k); // was schon in Arbeit ist, zählt als vorhanden
  const f = fehltZurArbeit(m).filter(k => !inArbeit(k)), warum = f.length ? esFehlt(f) : '';
  const handKarte = `<div class="karte"><h3>Handarbeit</h3>${handStand(id)}<div class="reihe">${[1, 5, 10].map(n => btn('hand', id + '|' + n, n + '×', !f.length, '', warum)).join('')}${btn('hand', id + '|999', 'Voll', !f.length, '', warum)}</div></div>`;
  h = an ? h + handKarte : handKarte + h; // ohne Automat steht Handarbeit ganz oben
  // Bedienung
  h += `<div class="karte"><h3>Bedienung</h3>` + HELFER.map((x, i) => {
    if (i && !S.gesamt[x.ware] && i > 1) return ''; const akt = m.auto === i;
    return `<div class="zeile">${i ? ico(x.ware) : ''}<div class="mitte">${i ? x.n : 'Niemand'}<small>${i ? `${x.v}× Tempo · ${kurz(S.lager[x.ware])} im Lager` : 'nur Handarbeit'}</small></div>${akt ? '<b class="gut">eingesetzt</b>' : btn('helfer', id + '|' + i, i ? 'Einsetzen' : 'Abziehen', !i || S.lager[x.ware] >= 1, i ? '' : 'neben', `Kein ${x.n} im Lager. Stell zuerst einen her`)}</div>`; }).join('');
  if (S.leute.mechanik) h += `<div class="zeile"><div class="mitte">Frieda, Mechanikerin<small>+${50 + 25 * S.leute.mechanik} % Tempo</small></div>${btn('frieda', id, S.mechanikAn === id ? 'Abziehen' : 'Herschicken', true, S.mechanikAn === id ? 'neben' : '')}</div>`;
  h += '</div>';
  // Bänder
  h += `<div class="karte"><h3>Förderbänder</h3>` + (m.ziele.length ? m.ziele.map(z => `<div class="zeile"><div class="mitte">→ ${ortName(z.zu)}<small class="${z.weg.length ? '' : 'warnt'}">${z.weg.length ? `${kurz(unterwegs(z))} unterwegs · ${klein(z.fluss * 60)} pro Min.` : 'steht still: ' + bandGrund(m, z)}</small></div>${btn('trenne', id + '|' + z.zu, 'Entfernen', true, 'neben')}</div>`).join('') : '<p>Noch kein Band. Die Ware wird langsam ins Lager getragen.</p>') +
    `<div class="reihe" style="margin-top:8px">${zieleFuer(m).length ? kauf('verbinde', id, kBand(), 'Band legen · ') : ''}</div><p style="margin-top:8px">${m.prod === 'kohle' ? 'Das Kesselhaus wird zuerst versorgt. ' : ''}Handel bekommt nur, was sonst niemand braucht. Ein Band schafft ${klein(bandRate() * 60)} Stück pro Min., Tragen nur ${klein(tragRate() * 60)}.</p></div>`;
  // Ausbau
  const a = stapel(m, 'lvl', kTempo, 999), b = stapel(m, 'yld', kAusbeute, YLD_MAX), neu = { ...m, lvl: m.lvl + a.n };
  h += `<div class="karte"><h3>Ausbau</h3>${mengeWahl()}<div class="zeile"><div class="mitte">Tempo, Stufe ${m.lvl}<small>${nf2.format(stufenTempo(m.lvl))}× → ${nf2.format(stufenTempo(neu.lvl))}× · alle 10 Stufen Sprung</small></div>${kauf('tempo', id, a.s, `+${a.n} · `)}</div>
  <div class="zeile"><div class="mitte">Ausbeute, Stufe ${m.yld}<small>+${m.yld * 5} % Ware ${m.yld < YLD_MAX ? '→ +' + (m.yld + b.n) * 5 + ' %' : '(höchste Stufe)'}</small></div>${m.yld < YLD_MAX ? kauf('ausbeute', id, b.s, `+${b.n} · `) : ''}</div></div>`;
  h += `<div class="karte"><h3>Vorrang beim Dampf</h3><div class="wahl">${[['0', 'Niedrig'], ['1', 'Normal'], ['2', 'Hoch']].map(([p, n]) => `<button data-a="prio" data-x="${id}|${p}" class="${m.prio === +p ? 'an' : ''}">${n}</button>`).join('')}</div></div>`;
  if (id[0] === 'p') h += btn('abriss', id, `Abreißen (+${kurz(Math.floor(kBau(m.prod) / 2))} T)`, true, 'rot');
  return [w.m, `<span class="${st[1]}">${st[0]}</span>`, h];
}
function blattBau(id) {
  if (id[0] === 'f') { const p = id.slice(2), w = W(p); return [w.m, 'Rohstoff', `<div class="karte"><h3>${w.n}</h3><div class="zeile">${ico(p)}<div class="mitte">Gebraucht für<small>${PRODUKTE.filter(k => W(k).e[p]).map(k => W(k).n).join(', ')}${p === 'kohle' ? ', Kesselhaus' : ''}</small></div></div><div class="reihe">${kauf('baue', id + '|' + p, kBau(p), 'Bauen · ')}</div></div>`]; }
  const nr = +id.slice(1);
  if (nr >= S.plaetze) return ['Platz freischalten', `${S.plaetze} von 25 Plätzen frei`, `<div class="karte"><p>Der nächste Platz in der Halle.</p><div class="reihe">${kauf('platz', '', kPlatz(), 'Freischalten · ')}</div></div>`];
  let h = ''; const fremd = [];
  for (const s of [1, 2, 3, 4]) {
    const l = PRODUKTE.filter(k => W(k).s === s && bekannt(k)); PRODUKTE.filter(k => W(k).s === s && !bekannt(k)).forEach(k => fremd.push(k)); if (!l.length) continue;
    h += `<div class="karte"><h3>${['', 'Grundstoffe', 'Halbzeuge', 'Bauteile', 'Großgeräte'][s]}</h3>` + l.map(k => `<div class="zeile">${ico(k)}<div class="mitte">${W(k).m}<small>${Object.keys(W(k).e).map(q => W(k).e[q] + ' ' + W(q).n).join(' + ')} → ${W(k).a} ${W(k).n}${hat(k) ? ' · schon gebaut' : ''}</small></div>${kauf('baue', id + '|' + k, kBau(k))}</div>`).join('') + '</div>';
  }
  if (fremd.length) { const k = fremd[0]; h += `<div class="karte"><h3>Noch unbekannt: ${fremd.length}</h3><p>Neue Maschinen erscheinen, sobald du alle Zutaten einmal hergestellt hast. Als Nächstes: ${W(k).m} (braucht ${Object.keys(W(k).e).map(q => W(q).n).join(', ')}).</p></div>`; }
  return ['Maschine bauen', `Platz ${nr + 1}`, h];
}
function blattKessel() {
  const l = S.kh.lvl; const neu = khDampf(l + 1) * (1 + .06 * S.leute.heizer);
  return ['Kesselhaus', l ? `Stufe ${l} · ${S.kh.kohle > 0 ? '<span class="gut">Feuer brennt</span>' : '<span class="schlecht">keine Kohle</span>'}` : 'noch nicht gebaut',
    `<div class="karte"><h3>Dampf</h3><p>Ohne Kohle gibt es ${kurz(CFG.grundDampf)} Dampf umsonst.${l ? ` Mit Feuer kommen ${kurz(khKap())} dazu.` : ''} Bei zu wenig Dampf laufen Maschinen langsamer, aber nie unter ${CFG.mindestTempo} %.</p>
    <div class="zeile"><div class="mitte">Bedarf ${kurz(dampf.bedarf)} von ${kurz(dampf.kap)}${bal(dampf.bedarf / Math.max(1, dampf.kap), dampf.bedarf > dampf.kap ? 'warn' : 'gut')}</div></div>
    ${l ? `<div class="zeile">${ico('kohle')}<div class="mitte">Kohle ${kurz(S.kh.kohle)} von ${kurz(khMax())}${bal(S.kh.kohle / khMax())}</div></div>` : ''}</div>
    <div class="karte"><h3>${l ? 'Ausbauen' : 'Bauen'}</h3><div class="zeile"><div class="mitte">Stufe ${l + 1}<small>${kurz(neu)} Dampf aus Kohle</small></div>${kauf('kessel', '', kKessel())}</div></div>
    ${l && !band('kohle', 'kh') ? '<p class="klein">Kohle wird langsam aus dem Lager geholt. Ein Band von der Kohlezeche ist viel schneller.</p>' : ''}`];
}
const pfeil = k => { const w = welle(k); return w > .35 ? '<span class="gut">▲</span>' : w < -.35 ? '<span class="schlecht">▼</span>' : '<span>●</span>'; };
const TIPP = { tempo: m => `${W(m.prod).m} ist am Limit. Tempo ausbauen oder besseren Automaten einsetzen.`, voll: m => `${W(m.prod).m} wird die Ware nicht los. Band fehlt oder Lager ist voll.`, dampf: m => `${W(m.prod).m} bekommt zu wenig Dampf. Kesselhaus ausbauen oder Vorrang ändern.`, hand: m => `${W(m.prod).m} hat keinen Automaten.`, keinband: (m, g) => `${W(m.prod).m} bekommt ${W(g.was).n} nur getragen. Leg ein Band von: ${W(g.was).m}.`, keinemaschine: (m, g) => `${W(m.prod).m} braucht ${W(g.was).n}. Dafür fehlt noch eine Maschine: ${W(g.was).m}.`, band: m => `Das Band ab ${W(m.prod).m} ist überlastet. Bandantrieb ausbauen.` };

const BLATT = {
  lager() {
    const l = Object.keys(WAREN).filter(k => S.gesamt[k] > 0 || S.lager[k] > 0).sort((a, b) => W(b).s - W(a).s), max = lagerMax();
    return ['Lager', `${kurz(max)} Platz je Ware · Preise schwanken um ±${CFG.preisSchwankung} %`, l.length ? `<div class="karte">${l.map(k => `<div class="zeile">${ico(k)}<div class="mitte">${W(k).n} <b>${kurz(S.lager[k])}</b><small>${pfeil(k)} ${klein(preis(k))} T je Stück</small>${bal(S.lager[k] / max, S.lager[k] >= max ? 'warn' : '')}</div>${btn('verkaufe', k + '|h', '½', S.lager[k] >= 2, 'neben', 'Dafür ist zu wenig da')}${btn('verkaufe', k + '|a', 'Alles', S.lager[k] >= 1, '', 'Davon ist nichts im Lager')}</div>`).join('')}</div>` : '<div class="karte"><p>Noch leer. Tippe in der Halle auf die Kupfergrube und fang an.</p></div>'];
  },
  ketten() {
    const l = PRODUKTE.filter(hat).sort((a, b) => W(b).s - W(a).s || W(b).p - W(a).p); if (!l.length) return ['Ketten', '', '<div class="karte"><p>Hier siehst du später, wo es in deiner Produktion hakt. Baue zuerst eine Maschine in der Halle.</p></div>'];
    if (!l.includes(kette)) kette = l[0]; const ms = Object.values(S.maschinen), end = ms.find(m => m.prod === kette), g = engpass(end.id), gm = g && S.maschinen[g.id];
    const alle = new Set(); (function r(k) { alle.add(k); for (const q in W(k).e || {}) r(q); })(kette);
    let h = `<div class="chips">${l.map(k => `<button data-a="kette" data-x="${k}" class="${k === kette ? 'an' : ''}">${ico(k, 's')} ${W(k).n}</button>`).join('')}</div>`;
    if (gm) h += `<div class="karte eng"><h3>Hier hakt es</h3><p>${TIPP[g.art](gm, g)}</p><div class="reihe">${btn('ort', g.id, 'Zur Maschine')}</div></div>`;
    for (const s of [4, 3, 2, 1, 0]) { const q = [...alle].filter(k => W(k).s === s); if (!q.length) continue;
      h += `<div class="karte"><h3>${['Rohstoffe', 'Grundstoffe', 'Halbzeuge', 'Bauteile', 'Großgeräte'][s]}</h3>${q.map(k => { const mm = ms.filter(m => m.prod === k); if (!mm.length) return `<div class="zeile">${ico(k)}<div class="mitte">${W(k).n}<small class="schlecht">keine Maschine</small></div></div>`; return mm.map(m => { const st = STAT(m); return `<button class="zeile" style="width:100%;text-align:left" data-a="ort" data-x="${m.id}">${ico(k)}<div class="mitte">${W(k).m}<small class="${st[1]}">${st[0]}</small>${bal(m.ausl, m.ausl > .93 ? 'warn' : 'gut')}</div><div class="r">${bedienTempo(m) ? klein(vollRate(m) * m.ausl * 60) : '0'}<small>pro Min.</small></div></button>`; }).join(''); }).join('')}</div>`; }
    return ['Ketten', 'Voller Balken = Maschine ist ausgelastet', h];
  },
  auftraege() {
    return ['Aufträge', `${S.auftraegeFertig} erledigt · Ablehnen kostet nichts`, S.auftraege.map(a => { const w = a.n * preis(a.ware); return `<div class="karte"><h3>${a.kunde}</h3><div class="zeile">${ico(a.ware)}<div class="mitte">${kurz(a.n)} ${W(a.ware).n}<small>${kurz(Math.min(a.n, S.lager[a.ware]))} von ${kurz(a.n)} im Lager</small>${bal(S.lager[a.ware] / a.n, 'gut')}</div><div class="r"><b>${kurz(a.lohn)} T</b><small>statt ${kurz(w)} T</small></div></div><div class="reihe">${btn('abweg', a.id, 'Ablehnen', true, 'neben')}${btn('abliefern', a.id, 'Liefern', S.lager[a.ware] >= a.n, '', `Es fehlen noch ${kurz(a.n - S.lager[a.ware])} ${W(a.ware).n}`)}</div></div>`; }).join('') + (S.auftraege.length < 3 ? `<div class="karte"><p>${Object.values(S.gesamt).some((n, i) => W(Object.keys(S.gesamt)[i]).s && n >= 5) ? `Nächster Auftrag in etwa ${dauer(Math.max(1, S.auftragZeit))}` : 'Aufträge kommen, sobald du die ersten Waren herstellst.'}</p></div>` : '')];
  },
  ausbau() {
    let h = '<div class="karte"><h3>Werk</h3>' + Object.keys(AUSBAU).map(k => { const a = AUSBAU[k], l = S.ausbau[k]; const akt = { hand: `+${l * 20} %`, merk: `${handMax()} Handgriffe`, lager: `${kurz(lagerMax())} Platz`, band: `${klein(bandRate() * 60)} pro Min.`, spar: `−${l * 4} % Dampf` }[k]; return `<div class="zeile"><div class="mitte">${a.n}, Stufe ${l}<small>${a.t} Jetzt: ${akt}</small></div>${l < a.max ? kauf('werk', k, kAusbau(k)) : '<b class="gut">fertig</b>'}</div>`; }).join('') + '</div>';
    const n = CFG.nacht[S.nacht + 1];
    h += `<div class="karte"><h3>Nachtschicht</h3><p>Ist das Spiel zu, läuft dein Werk mit <b class="gut">${nachtProzent()} %</b> Tempo weiter.</p>${n ? `<div class="zeile"><div class="mitte">Nächste Stufe: ${n.p} %<small>${kurz(kosten(n.geld))} T${n.ware ? ` + <span class="${S.lager[n.ware] < n.n ? 'schlecht' : 'gut'}">${n.n} ${W(n.ware).n} (${kurz(S.lager[n.ware])} da)</span>` : ''}</small></div>${btn('nacht', '', 'Ausbauen', S.geld >= kosten(n.geld) && (!n.ware || S.lager[n.ware] >= n.n), '', S.geld < kosten(n.geld) ? `Dir fehlen noch ${kurz(Math.ceil(kosten(n.geld) - S.geld))} Taler` : 'Dir fehlen noch Automaten')}</div>` : '<p class="gut">Volles Tempo erreicht.</p>'}</div>`;
    h += '<div class="karte"><h3>Deine Leute</h3>' + Object.keys(LEUTE).map(k => { const p = LEUTE[k], l = S.leute[k]; return `<div class="zeile"><div class="mitte">${p.n}, ${p.r}${l ? ` · Stufe ${l}` : ''}<small>${l ? 'Jetzt: ' + p.t(l) : p.t(1)}</small></div>${l < LEUTE_MAX ? kauf('leute', k, kLeute(k), l ? 'Schulen<br>' : 'Einstellen<br>') : '<b class="gut">meisterhaft</b>'}</div>`; }).join('') + '</div>';
    return ['Ausbau', 'Maschinen baust du aus, indem du sie antippst', h];
  },
  schau() {
    const e = exponat(); let h = `<div class="karte"><h3>${e.n}</h3><p>${e.t}</p>${Object.keys(e.w).map(k => { const d = S.schau.drin[k] || 0, b = schauBedarf(k); return `<div class="zeile">${ico(k)}<div class="mitte">${W(k).n}<small>${kurz(d)} von ${kurz(b)} geliefert · ${kurz(S.lager[k])} im Lager</small>${bal(d / b, d >= b ? 'gut' : '')}</div></div>`; }).join('')}
    <div class="reihe" style="margin-top:8px">${btn('schauliefern', '', 'Aus dem Lager liefern', Object.keys(e.w).some(k => S.lager[k] >= 1 && (S.schau.drin[k] || 0) < schauBedarf(k)), '', 'Nichts Passendes im Lager')}</div></div>
    <div class="karte"><h3>Von selbst liefern</h3><p>Alles Passende geht direkt aus dem Lager zur Ausstellung, auch nachts. Achtung: Automaten und Teile, die du selbst brauchst, sind dann auch weg.</p><div class="wahl"><button data-a="schauauto" data-x="0" class="${S.schau.auto ? '' : 'an'}">Aus</button><button data-a="schauauto" data-x="1" class="${S.schau.auto ? 'an' : ''}">An</button></div></div>
    <div class="karte"><h3>Exponate</h3>${EXPONATE.map((x, i) => `<div class="zeile"><div class="mitte ${i < S.schau.nr ? 'gut' : i === S.schau.nr ? '' : 'klein'}">${i + 1}. ${x.n}</div>${i < S.schau.nr ? '<b class="gut">✓</b>' : i === S.schau.nr ? Math.floor(schauFortschritt() * 100) + ' %' : ''}</div>`).join('')}<p>Jedes fertige Exponat bringt dauerhaft +${RUHM_JE} % Tempo und Preise. Bisher: +${S.schau.fertig * RUHM_JE} %.</p></div>`;
    return ['Weltausstellung', S.schau.runde ? `${S.schau.runde + 1}. Ausstellung, viermal so groß` : 'Dein großes Ziel', h];
  },
  mehr() {
    const teil = (k, t, inh) => `<div class="karte"><button data-a="vauf" data-x="${k}" style="width:100%;text-align:left;min-height:48px"><h3 style="margin:0">${verwAuf === k ? '▾' : '▸'} ${t}</h3></button>${verwAuf === k ? `<div style="margin-top:8px">${inh()}</div>` : ''}</div>`;
    const feld = (k, n, s = 'any') => `<label class="feld"><span>${n}</span><input type="number" inputmode="decimal" step="${s}" data-c="${k}" value="${CFG[k]}"></label>`;
    let h = teil('hilfe', 'So geht’s', () => '<p>Tippe auf Gruben und Maschinen, um von Hand zu arbeiten. Du nimmst zuerst, was an der Maschine liegt, dann aus dem Lager.</p><p>Maschinen mit Automat arbeiten allein. Fehlendes holen sie sich aus dem Lager, Fertiges wird ins Lager getragen.</p><p>Tragen ist langsam. Schneller geht es mit einem Band: Maschine antippen, „Band legen“, dann das Ziel antippen.</p><p>Unter jeder Maschine steht, was dort liegt, zum Beispiel 12/20. Die unterste Zeile zeigt, wohin die Ware geht und wie viel unterwegs ist. Tippst du eine Maschine an, leuchten ihre Bänder auf.</p><p>Unter „Ketten“ steht immer, welche Maschine gerade bremst.</p>');
    h += teil('stat', 'Zahlen', () => `<p>Gespielt: ${dauer(S.spielzeit)}<br>Verdient: ${kurz(S.verdient)} T<br>Begonnen: ${new Date(S.start).toLocaleDateString('de-DE')}</p>${Object.keys(WAREN).filter(k => S.gesamt[k]).map(k => `<div class="zeile">${ico(k, 's')}<div class="mitte">${W(k).n}</div><div class="r">${kurz(S.gesamt[k])}</div></div>`).join('')}`);
    h += teil('stand', 'Spielstand sichern und laden', () => `<div class="reihe">${btn('sichern', '', 'Als Datei sichern')}${btn('ladedatei', '', 'Datei laden', true, 'neben')}</div><p style="margin-top:10px">Oder als Text:</p><textarea id="standtext" placeholder="Spielstand hier einfügen"></textarea><div class="reihe" style="margin-top:8px">${btn('kopiere', '', 'Text kopieren', true, 'neben')}${btn('ladetext', '', 'Text laden', true, 'neben')}</div><div class="reihe" style="margin-top:14px">${btn('neu', '', 'Neu anfangen', true, 'rot')}</div>`);
    h += '<p class="klein" style="margin:14px 4px 8px">Verwaltung</p>';
    h += teil('werte', 'Tempo, Dampf, Handel', () => feld('tempo', 'Tempo (1 = normal)') + feld('preisFaktor', 'Verkaufspreise (1 = normal)') + feld('kostenFaktor', 'Kosten (1 = normal)') + feld('preisSchwankung', 'Preisschwankung in %') + feld('grundDampf', 'Dampf ohne Kohle') + feld('dampfFaktor', 'Dampfverbrauch (1 = normal)') + feld('mindestTempo', 'Mindesttempo bei Dampfmangel in %') + feld('kohleVerbrauch', 'Kohle je Dampf und Sekunde') + feld('handMax', 'Handgriffe am Anfang') + feld('handJeStufe', 'Handgriffe je Stufe Merkzettel') + feld('tragAnteil', 'Tragen: Prozent vom Bandtempo') + feld('leisteSekunden', 'Leiste klappt weg nach … Sekunden') + feld('auftragBonus', 'Auftragsbonus in %') + feld('auftragMinuten', 'Minuten bis zum nächsten Auftrag') + feld('ausstellungFaktor', 'Mengen Weltausstellung (1 = normal)'));
    h += teil('nacht', 'Offline und Nachtschicht', () => feld('offlineMaxStunden', 'Höchstens so viele Stunden') + feld('offlineAbSekunden', 'Pausen bis … Sekunden zählen voll') + '<div class="doppel klein"><span>Stufe: Prozent</span><span>Taler</span><span>Automaten</span></div>' + CFG.nacht.map((n, i) => `<div class="doppel"><input type="number" aria-label="Prozent Stufe ${i}" data-n="${i}|p" value="${n.p}">${i ? `<input type="number" aria-label="Taler Stufe ${i}" data-n="${i}|geld" value="${n.geld}">${n.ware ? `<input type="number" aria-label="${W(n.ware).n} Stufe ${i}" data-n="${i}|n" value="${n.n}">` : '<span></span>'}` : '<span></span><span></span>'}</div>`).join(''));
    h += teil('waren', 'Warenpreise und Zeiten', () => '<div class="doppel klein"><span>Ware</span><span>Preis</span><span>Sekunden</span></div>' + Object.keys(WAREN).map(k => `<div class="doppel"><span>${W(k).n}</span><input type="number" aria-label="Preis ${W(k).n}" data-w="${k}|p" value="${preisBasis(k)}"><input type="number" aria-label="Sekunden ${W(k).n}" data-w="${k}|z" value="${zeitBasis(k)}"></div>`).join(''));
    h += teil('admin', 'Zurücksetzen und Testen', () => `<div class="reihe">${btn('cfgreset', '', 'Standardwerte', true, 'neben')}${btn('geld', '', 'Geld verdoppeln', true, 'neben')}</div>`);
    return ['Mehr', `Volldampf ${VERSION}`, h];
  }
};

/* ---------- Aktionen ---------- */
const AKTION = {
  tab(x) { tab === x && !auswahl ? oeffne(null, null) : oeffne(x, null); },
  zu() { oeffne(null, null); },
  griff() { leiste(!leisteAuf); },
  zielaus() { frage('Ziele ausblenden?', 'Die Zeile mit dem nächsten Ziel verschwindet dann.', 'Ausblenden', () => { S.zielAus = 1; }); },
  ort(x) { oeffne(null, x); },
  menge(x) { kaufMenge = x === 'max' ? 'max' : +x; },
  kette(x) { kette = x; },
  holen(x) { const [id, j] = x.split('|'); S.maschinen[id].holen = j === '1'; },
  handweg(k) { handWeg(+k); },
  hand(x) { const [id, n] = x.split('|'); if (!handVormerken(id, +n)) melde(`Höchstens ${handMax()} Handgriffe. Mehr gibt es unter Ausbau: Merkzettel`, 'warn'); },
  helfer(x) { const [id, s] = x.split('|'); if (setzeHelfer(id, +s) && +s) melde(`${HELFER[s].n} arbeitet jetzt hier`); },
  frieda(id) { S.mechanikAn = S.mechanikAn === id ? null : id; },
  prio(x) { const [id, p] = x.split('|'); S.maschinen[id].prio = +p; },
  tempo(id) { const m = S.maschinen[id], a = stapel(m, 'lvl', kTempo, 999); if (zahle(a.s)) m.lvl += a.n; },
  ausbeute(id) { const m = S.maschinen[id], a = stapel(m, 'yld', kAusbeute, YLD_MAX); if (zahle(a.s)) m.yld += a.n; },
  verbinde(id) { verbindeVon = id; wahlZiele = zieleFuer(S.maschinen[id]); tab = auswahl = null; leiste(false); blatt(); $('hinweis').hidden = false; $('hinweis').innerHTML = `<span><b>${W(S.maschinen[id].prod).n}</b> wohin? Tippe ein leuchtendes Ziel an.</span>${btn('verbaus', '', 'Abbrechen', true, 'neben')}`; klemme(); if (kam.z > innerWidth / WB) { kam.z = innerWidth / WB; klemme(); } },
  verbaus() { verbindeVon = null; wahlZiele = null; $('hinweis').hidden = true; },
  trenne(x) { const [a, b] = x.split('|'); trenne(a, b); },
  baue(x) { const [id, p] = x.split('|'); if (baue(p, id)) melde(`${W(p).m} steht`); },
  platz() { if (S.plaetze < 25 && zahle(kPlatz())) { S.plaetze++; melde('Neuer Platz frei'); oeffne(null, 'p' + (S.plaetze - 1)); } },
  abriss(id) { frage('Maschine abreißen?', `${W(S.maschinen[id].prod).m} samt Ausbau und Bändern verschwindet. Automat und Waren kommen ins Lager.`, 'Abreißen', () => { abreissen(id); oeffne(null, null); }); },
  kessel() { if (zahle(kKessel())) { S.kh.lvl++; if (S.kh.lvl === 1) melde('Das Kesselhaus steht. Jetzt braucht es Kohle.'); } },
  verkaufe(x) { const [k, a] = x.split('|'), n = a === 'h' ? Math.floor(S.lager[k] / 2) : Math.floor(S.lager[k]), g = n * preis(k); S.lager[k] -= n; verdiene(g); melde(`${kurz(n)} ${W(k).n} verkauft: +${kurz(g)} T`); },
  abliefern(id) { const a = S.auftraege.find(q => q.id === +id); if (auftragLiefern(+id)) melde(`${a.kunde} zahlt ${kurz(a.lohn)} T`); },
  abweg(id) { auftragWeg(+id); },
  werk(k) { if (zahle(kAusbau(k))) S.ausbau[k]++; },
  leute(k) { if (zahle(kLeute(k))) { S.leute[k]++; if (S.leute[k] === 1) melde(`${LEUTE[k].n} gehört jetzt dazu`); } },
  nacht() { if (kaufeNacht()) melde(`Nachtschicht: ${nachtProzent()} % Tempo`); },
  schauliefern() { melde(`${kurz(abliefern())} Teile geliefert`); },
  schauauto(x) { S.schau.auto = x === '1'; },
  vauf(x) { verwAuf = verwAuf === x ? '' : x; },
  fzu() { $('fenster').hidden = true; jaTun = null; }, fja() { const t = jaTun; $('fenster').hidden = true; jaTun = null; t && t(); },
  sichern() {
    const t = JSON.stringify(S), n = `Volldampf-${new Date().toISOString().slice(0, 10)}.json`, f = new File([t], n, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => {});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  },
  ladedatei() { $('datei').click(); },
  kopiere() { const t = JSON.stringify(S); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => melde('Kopiert'), () => { $('standtext').value = t; $('standtext').select(); melde('Text markiert, bitte kopieren'); }); },
  ladetext() { ladeStand($('standtext').value); },
  neu() { frage('Neu anfangen?', 'Dein ganzes Werk wird gelöscht. Sichere vorher den Spielstand, wenn du ihn behalten willst.', 'Löschen', () => { neuesSpiel(); oeffne(null, null); sichere(); willkommen(); }); },
  cfgreset() { frage('Standardwerte?', 'Alle Werte der Verwaltung werden zurückgesetzt. Dein Spielstand bleibt.', 'Zurücksetzen', () => { CFG = JSON.parse(JSON.stringify(STANDARD)); CFG.waren = {}; localStorage.removeItem(SC); melde('Standardwerte gesetzt'); }); },
  geld() { S.geld = Math.max(100, S.geld * 2); }
};
function ladeStand(t) { let d; try { d = JSON.parse(t); if (!d.maschinen || !d.lager || typeof d.geld !== 'number') throw 0; } catch (e) { melde('Das ist kein Volldampf-Spielstand', 'warn'); return; } frage('Spielstand laden?', 'Der jetzige Stand wird ersetzt.', 'Laden', () => { laden(d); S.zuletzt = Date.now(); letzte = performance.now(); oeffne(null, null); sichere(); melde('Spielstand geladen'); }); }

/* Tippen: Berührungen werden selbst ausgewertet, damit ein wackelnder oder knapp danebenliegender Finger trotzdem trifft */
const TOLERANZ = 16, NUR_KLICK = ['sichern', 'ladedatei', 'kopiere']; // diese brauchen auf dem iPhone einen echten Klick
let tippStart = null, sperre = 0, gescrollt = 0, freigabe = 0;
function ausloesen(b) {
  druck = false; if (b.classList.contains('aus')) { melde(b.dataset.g, 'warn'); return; }
  if ($('leiste').contains(b)) leisteZeit = Date.now();
  AKTION[b.dataset.a](b.dataset.x || ''); kopf(); blatt();
}
function knopfBei(x, y) {
  const el = document.elementFromPoint(x, y); if (!el) return null; const b = el.closest('[data-a]'); if (b) return b;
  if (el === leinwand || el.closest('input,textarea,label')) return null;
  let best = null, d = 14; const r0 = el.closest('#fenster,#blatt,#arbeit,#kopf,#leiste,#hinweis'); if (!r0) return null;
  for (const k of r0.querySelectorAll('[data-a]')) { const r = k.getBoundingClientRect(), q = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (q < d) { d = q; best = k; } }
  return best;
}
document.addEventListener('scroll', () => { gescrollt = performance.now(); }, true);
document.addEventListener('pointerdown', e => {
  if (e.target === leinwand) return; clearTimeout(freigabe); druck = true; if (e.pointerType === 'mouse' || !e.isPrimary) return;
  if (performance.now() - gescrollt < 90) { tippStart = null; return; } // der Finger hält nur das Rollen an
  const b = knopfBei(e.clientX, e.clientY); tippStart = b && { b, x: e.clientX, y: e.clientY, id: e.pointerId }; if (b) b.classList.add('gedrueckt');
});
const loslassen = () => { if (tippStart) tippStart.b.classList.remove('gedrueckt'); tippStart = null; clearTimeout(freigabe); freigabe = setTimeout(() => { druck = false; }, 120); };
document.addEventListener('pointermove', e => { if (tippStart && e.pointerId === tippStart.id && Math.hypot(e.clientX - tippStart.x, e.clientY - tippStart.y) > TOLERANZ) { if (tippStart.b.id === 'griff' && tippStart.y - e.clientY > TOLERANZ) { leiste(true); sperre = performance.now() + 450; } loslassen(); } });
document.addEventListener('pointercancel', loslassen);
document.addEventListener('pointerup', e => {
  const t = tippStart; loslassen(); if (!t || t.id !== e.pointerId || NUR_KLICK.includes(t.b.dataset.a) || !t.b.isConnected) return;
  sperre = performance.now() + 450; ausloesen(t.b);
});
document.addEventListener('click', e => { if (performance.now() < sperre) { if (!e.target.closest('input,textarea,label')) e.preventDefault(); return; } const b = e.target.closest('[data-a]') || (e.detail ? knopfBei(e.clientX, e.clientY) : null); if (b) ausloesen(b); });
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset; if (t.id === 'datei') { const f = t.files[0]; t.value = ''; if (f) f.text().then(ladeStand); return; }
  if (!d.c && !d.n && !d.w) return; const v = parseFloat(String(t.value).replace(',', '.'));
  const mind = d.c === 'tempo' || d.c === 'kostenFaktor' || d.c === 'ausstellungFaktor' || (d.w && d.w.endsWith('|z')) ? 0.01 : d.c === 'handMax' || d.c === 'auftragMinuten' ? 1 : 0;
  if (!isFinite(v) || v < mind) { melde('Bitte eine gültige Zahl eintragen', 'warn'); $('blattinhalt')._h = ''; t.blur(); return; }
  if (d.c) CFG[d.c] = v; else if (d.n) { const [i, k] = d.n.split('|'); CFG.nacht[i][k] = v; } else { const [k, q] = d.w.split('|'); (CFG.waren[k] = CFG.waren[k] || {})[q] = v; }
  try { CFG.stand = 101; localStorage.setItem(SC, JSON.stringify(CFG)); } catch (x) {} melde('Gespeichert');
});

/* ---------- Karte bedienen ---------- */
const finger = new Map(); let bewegt = 0, abstand = 0, von = [0, 0];
function kartenBedienung() {
  const c = leinwand;
  c.addEventListener('pointerdown', e => { try { c.setPointerCapture(e.pointerId); } catch (x) {} finger.set(e.pointerId, [e.clientX, e.clientY]); if (finger.size === 1) { bewegt = 0; von = [e.clientX, e.clientY]; } else { bewegt = 99; const [a, b] = [...finger.values()]; abstand = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  c.addEventListener('pointermove', e => {
    const f = finger.get(e.pointerId); if (!f) return; const dx = e.clientX - f[0], dy = e.clientY - f[1];
    if (finger.size === 1) { bewegt = Math.max(bewegt, Math.hypot(e.clientX - von[0], e.clientY - von[1])); if (bewegt > 14) { kam.oben = false; kam.x -= dx / kam.z; kam.y -= dy / kam.z; } finger.set(e.pointerId, [e.clientX, e.clientY]); }
    else { finger.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...finger.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]), X = (a[0] + b[0]) / 2, Y = (a[1] + b[1]) / 2; zoom(n / (abstand || n), X, Y); abstand = n; kam.x -= dx / 2 / kam.z; kam.y -= dy / 2 / kam.z; }
    klemme();
  });
  const ende = e => { const war = finger.delete(e.pointerId); if (war && e.type === 'pointerup' && finger.size === 0 && bewegt <= 14) tippe(...von); };
  c.addEventListener('pointerup', ende); c.addEventListener('pointercancel', ende);
  c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); klemme(); }, { passive: false });
}
function zoom(f, X, Y) { kam.oben = false; const z = Math.max(kam.min, Math.min(2.6, kam.z * f)), wx = kam.x + X / kam.z, wy = kam.y + Y / kam.z; kam.z = z; kam.x = wx - X / z; kam.y = wy - Y / z; }
function tippe(x, y) {
  sperre = performance.now() + 450; // sonst trifft derselbe Tipp noch den Knopf, der hier gerade erscheint
  const id = trefferBei(x, y);
  if (verbindeVon) { if (id && wahlZiele.includes(id)) { const v = verbindeVon; if (verbinde(v, id)) melde(`Band liegt: ${W(S.maschinen[v].prod).n} → ${ortName(id)}`); else melde('Dafür reicht das Geld nicht', 'warn'); AKTION.verbaus(); oeffne(null, v); } else melde('Dieses Ziel passt nicht. Tippe ein leuchtendes an.', 'warn'); return; }
  if (!id) { oeffne(null, null); return; }
  if (id === 'lager' || id === 'verkauf') return oeffne('lager', null); if (id === 'schau') return oeffne('schau', null);
  if (id[0] === 'p' && !S.maschinen[id] && +id.slice(1) > S.plaetze) return melde('Schalte zuerst den Platz davor frei');
  oeffne(null, id);
}

/* ---------- Ablauf ---------- */
function sichere() { S.zuletzt = Date.now(); try { localStorage.setItem(SP, JSON.stringify(S)); } catch (e) {} }
function willkommen() { fenster_(`<h2>Volldampf</h2><p>Eine leere Halle, zwei Gruben und deine zwei Hände. Mach daraus eine Fabrik, die von allein läuft, und bring eine Riesenlokomotive zur Weltausstellung.</p><p>Fang mit der Kupfergrube an. Oben steht immer dein nächstes Ziel.</p><div class="reihe">${btn('fzu', '', 'Ärmel hochkrempeln')}</div>`); }
function bericht(b) {
  const w = Object.keys(b.waren).filter(k => b.waren[k] > 0).sort((a, c) => W(c).s - W(a).s || W(c).p - W(a).p).slice(0, 8), st = Object.entries(b.stand).filter(([id, q]) => S.maschinen[id] && q.t > b.eff * .3).sort((a, c) => c[1].t - a[1].t).slice(0, 4);
  if (!w.length && !b.geld && !st.length) return;
  fenster_(`<h2>Die Nachtschicht meldet</h2><p>Du warst ${dauer(b.dauer)} weg${b.dauer > b.gerechnet + 60 ? ` (gerechnet: ${dauer(b.gerechnet)})` : ''}. Das Werk lief mit ${b.prozent} % Tempo.</p>${b.geld ? `<div class="karte"><h3>Verdient</h3><b style="font-size:20px">+${kurz(b.geld)} T</b></div>` : ''}${w.length ? `<div class="karte"><h3>Hergestellt</h3>${w.map(k => `<div class="zeile">${ico(k, 's')}<div class="mitte">${W(k).n}</div><div class="r">${kurz(b.waren[k])}</div></div>`).join('')}</div>` : ''}${st.length ? `<div class="karte eng"><h3>Stand länger still</h3>${st.map(([id, q]) => `<div class="zeile"><div class="mitte">${W(S.maschinen[id].prod).m}<small>${q.st === 'fehlt' ? fehltText(q.was) : 'Ausgang voll'}</small></div><div class="r">${Math.round(q.t / b.eff * 100)} %</div></div>`).join('')}</div>` : ''}<div class="reihe">${btn('fzu', '', 'An die Arbeit')}</div>`);
}
function aufholen(sek) { if (sek <= 0) return; if (sek <= CFG.offlineAbSekunden) { for (let r = sek; r > 0; r -= 1) tick(Math.min(1, r)); } else bericht(offline(sek)); sichere(); }

let letzte = 0, wand = Date.now(), rest = 0, uiZeit = 0, sichZeit = 0, bildZeit = 0;
function runde(t) {
  requestAnimationFrame(runde); const jetzt = Date.now(), echt = (jetzt - wand) / 1000; if (t - bildZeit < 30) return;
  const bdt = Math.min(.1, (t - bildZeit) / 1000); bildZeit = t; wand = jetzt;
  if (echt > 3) aufholen(echt); else if (echt > 0) { rest += echt; while (rest >= .1) { tick(.1); rest -= .1; } }
  zeichne(bdt); uiZeit += bdt; sichZeit += bdt;
  if (uiZeit > .3) { uiZeit = 0; kopf(); if (!druck) zielZeile(); blatt(); if (leisteAuf && !tab && !druck && Date.now() - leisteZeit > CFG.leisteSekunden * 1000) leiste(false); }
  if (S.schau.neu && $('fenster').hidden) { const n = S.schau.neu; delete S.schau.neu; fenster_(`<h2>${esc(n)} ist fertig!</h2><p>Die Besucher stehen Schlange. Dein Werk hat ab jetzt dauerhaft +${S.schau.fertig * RUHM_JE} % Tempo und Preise.</p>${S.schau.nr === 0 ? '<p><b>Die Weltausstellung ist geschafft!</b> Die nächste wird viermal so groß, und dein Werk läuft weiter.</p>' : `<p>Als Nächstes: ${exponat().n}.</p>`}<div class="reihe">${btn('fzu', '', 'Volldampf voraus')}</div>`); }
  if (sichZeit > 5) { sichZeit = 0; sichere(); }
}
/* Vom Home-Bildschirm gestartet meldet iOS eine um die Statusleiste zu kleine Höhe. Dann zählt der ganze Bildschirm. */
function passeHoehe() {
  const app = navigator.standalone === true, hoch = innerHeight > innerWidth, h = app && hoch ? Math.max(innerHeight, screen.height) : innerHeight;
  document.documentElement.classList.toggle('vollbild', app); $('app').style.height = h + 'px'; scrollTo(0, 0); groesse();
}
function start() {
  try { const c = JSON.parse(localStorage.getItem(SC)); if (c) { CFG = Object.assign(JSON.parse(JSON.stringify(STANDARD)), c); CFG.waren = CFG.waren || {}; if (!c.stand) { if (CFG.handMax === 10) CFG.handMax = 20; } } } catch (e) {}
  leinwand = $('welt'); G = leinwand.getContext('2d'); let da = null;
  try { da = localStorage.getItem(SP); if (da) laden(da); } catch (e) { try { localStorage.setItem(SP + '_defekt', da); } catch (x) {} da = null; }
  if (!da) neuesSpiel();
  leiste(false); kopf(); passeHoehe(); kartenBedienung(); addEventListener('resize', passeHoehe); addEventListener('orientationchange', () => setTimeout(passeHoehe, 300)); setTimeout(passeHoehe, 600); addEventListener('scroll', () => { if (scrollY) scrollTo(0, 0); }); $('app').addEventListener('scroll', () => { $('app').scrollTop = 0; });
  const s = (Date.now() - S.zuletzt) / 1000; wand = Date.now(); if (!da) willkommen(); else if (s > 3) aufholen(s);
  addEventListener('pagehide', sichere); document.addEventListener('visibilitychange', () => { if (document.hidden) sichere(); });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  requestAnimationFrame(runde);
}
start();
