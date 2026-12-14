/* Mainfilm Inventar. Kein Build, kein Framework.
   Seit Stufe 1 (26.11.2026) liegt der Stand in einer gemeinsamen Datenbank (js/cloud.js, Firebase).
   Die App hält ihn als S im Speicher; jede Änderung an S wird beim Sichern mit dem letzten bekannten Stand
   verglichen und nur das Geänderte geschrieben (sync). Fremde Änderungen kommen über empfang() herein.
   Ohne Firebase-Konfiguration läuft dieselbe App gegen einen Gerätespeicher (lokal), der mehrere Tabs wie
   mehrere Geräte verbindet; so lässt sich alles ohne Datenbank prüfen. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const ortZeit = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const heute = () => ortZeit(new Date());
const isoTag = ms => ortZeit(new Date(ms)); // Kalendertag eines Zeitstempels in Ortszeit, nicht UTC
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
const MON = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
const tag = d => { if (!d) return ''; const x = new Date(String(d).length > 10 ? d : d + 'T12:00'); return x.getDate() + '. ' + MON[x.getMonth()] + (x.getFullYear() !== new Date().getFullYear() ? ' ' + x.getFullYear() : ''); };
const vibr = n => { try { navigator.vibrate && navigator.vibrate(n || 12); } catch (e) {} };

const KAT = {
  Camera: 'Kamera', Lens: 'Objektive', Audio: 'Ton', Light: 'Licht', 'Light Support': 'Grip',
  'Camera Support': 'Kamera-Support', Monitor: 'Monitor', Filter: 'Filter', Power: 'Strom', Accessory: 'Zubehör'
};
const ST = { da: ['Im Lager', 'ok'], unterwegs: ['Unterwegs', 'rent'], defekt: ['Defekt', 'warn'], fehlt: ['Fehlt', 'bad'], neu: ['Ungeprüft', 'gap'] };
const I = (p, f) => `<svg viewBox="0 0 24 24" fill="${f || 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  Camera: I('<rect x="2.5" y="7" width="15" height="11" rx="1.5"/><path d="M17.5 11l4-2.5v8l-4-2.5"/><circle cx="8" cy="12.5" r="2.5"/>'),
  Lens: I('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="2"/>'),
  Audio: I('<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7"/>'),
  Light: I('<path d="M6 4h9l4 4v6l-4 4H6z"/><path d="M6 8H3M6 14H3M10 18v3"/>'),
  'Light Support': I('<path d="M12 3v12M12 15l-6 6M12 15l6 6M12 15v6M8 5h8"/>'),
  'Camera Support': I('<rect x="8" y="3" width="8" height="4" rx="1"/><path d="M12 7v6M12 13l-6 8M12 13l6 8M12 13v8"/>'),
  Monitor: I('<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M9 20h6M12 17v3"/>'),
  Filter: I('<circle cx="12" cy="12" r="9"/><path d="M5.6 18.4L18.4 5.6M9 20.5L20.5 9M3.5 15L15 3.5"/>'),
  Power: I('<rect x="3" y="8" width="16" height="9" rx="1.5"/><path d="M21 11v3M7 11v3M10.5 11v3"/>'),
  Accessory: I('<path d="M3.5 8l8.5-4.5L20.5 8v8L12 20.5 3.5 16z"/><path d="M3.5 8L12 12.5 20.5 8M12 12.5v8"/>'),
  heute: I('<path d="M4 11l8-7 8 7v8.5a.5.5 0 01-.5.5H15v-6H9v6H4.5a.5.5 0 01-.5-.5z"/>'),
  bestand: I('<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>'),
  planung: I('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M7 14h4M7 17h7"/>'),
  projekte: I('<path d="M3 7.5V18a1 1 0 001 1h16a1 1 0 001-1V9a1 1 0 00-1-1h-8L10 5.5H4a1 1 0 00-1 1z"/>'),
  mehr: I('<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  lupe: I('<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>'),
  hak: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  scan: I('<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M4 12h16"/>'),
  euro: I('<path d="M17.5 6.5A6.5 6.5 0 007 12a6.5 6.5 0 0010.5 5.5M4 10.5h9M4 13.5h9"/>'),
  koffer: I('<rect x="3" y="7" width="18" height="13" rx="1.5"/><path d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18"/>'),
  raus: I('<path d="M4 12h12M11 6l6 6-6 6M20 4v16"/>'),
  rein: I('<path d="M20 12H8M13 6l-6 6 6 6M4 4v16"/>'),
  warn: I('<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.2v.3"/>'),
  frage: I('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.7-1.5 1.2-1.5 2.5M12 17v.3"/>'),
  neu: I('<path d="M3.5 8l8.5-4.5L20.5 8v8L12 20.5 3.5 16z"/><path d="M12 9v6M9 12h6"/>'),
  regal: I('<path d="M4 3v18M20 3v18M4 8h16M4 14h16M4 20h16"/><path d="M8 11.5l1.5 1.5L12 10"/>'),
  foto: I('<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.5"/>'),
  schild: I('<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="M9.5 12.5l1.8 1.8L15 10.5"/>'),
};

/* ---------- Speicher: gemeinsamer Stand ----------
   S hält alle Sammlungen. ARR sind Listen mit id im Eintrag, MAP sind Zuordnungen id -> Eintrag.
   BASE merkt sich je Eintrag den zuletzt mit der Datenbank abgeglichenen Stand (als stabiler Text). */
const SAMML = {
  items: { k: 'items', map: 1 }, werte: { k: 'werte', map: 1, admin: 1 }, out: { k: 'out' }, mel: { k: 'mel' },
  ev: { k: 'ev', anhaengen: 1 }, bed: { k: 'bed' }, miet: { k: 'miet' }, mietkat: { k: 'mk' }, sets: { k: 'sets' }, team: { k: 'team', nurLesen: 1 }
};
const leer = () => ({ items: {}, werte: {}, out: [], mel: [], ev: [], bed: [], miet: [], mk: [], sets: [], team: [], inv: { start: '' }, me: '', mail: '', rolle: '' });
let S = leer();
let DB = null, BEREIT = false;
const BASE = {}; for (const c in SAMML) BASE[c] = new Map();
let BASE_INV = '{"start":""}'; // wie leer(): ohne Antwort der Datenbank nie das echte Startdatum überschreiben
const stab = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((r, x) => (r[x] = v[x], r), {}) : v);
const eintraege = c => { const v = S[SAMML[c].k]; return SAMML[c].map ? Object.entries(v) : v.map(r => [r.id, r]); };
const istAdmin = () => S.rolle === 'admin';
const LOESCH = { loesch: 1 };
function save() {
  if (!DB || !BEREIT) return;
  const ops = [];
  for (const [c, def] of Object.entries(SAMML)) {
    if (def.nurLesen || (def.admin && !istAdmin())) continue;
    const base = BASE[c], da = new Set();
    for (const [id, r] of eintraege(c)) {
      if (!id || !r) continue; da.add(id);
      const s = stab(r), b = base.get(id); if (b === s) continue;
      if (b === undefined) ops.push({ c, id, typ: 'set', data: JSON.parse(s) });
      else if (!def.anhaengen) { // Verlauf nur anhängen: ein Update lehnen die Regeln ab, und der ganze Stapel ginge verloren
        const alt = JSON.parse(b), f = {};
        for (const key of new Set([...Object.keys(alt), ...Object.keys(r)])) if (stab(alt[key]) !== stab(r[key])) f[key] = r[key] === undefined ? LOESCH : r[key];
        ops.push({ c, id, typ: 'upd', data: f });
      }
      base.set(id, s);
    }
    if (!def.anhaengen) for (const id of [...base.keys()]) if (!da.has(id)) { ops.push({ c, id, typ: 'del' }); base.delete(id); }
  }
  const inv = stab(S.inv); if (inv !== BASE_INV) { ops.push({ c: 'meta', id: 'inv', typ: 'set', data: JSON.parse(inv) }); BASE_INV = inv; }
  if (ops.length) DB.schreiben(ops);
}
// Änderungen aus der Datenbank (andere Geräte, erster Abgleich). Eigene Echos erkennt der Textvergleich mit BASE.
let ZEICHNEN_T = 0;
function empfang(c, aend) {
  let neu = false;
  if (c === 'meta') { for (const a of aend) if (a.id === 'inv' && a.typ !== 'del') { const s = stab(a.data); if (s !== BASE_INV) { BASE_INV = s; S.inv = JSON.parse(s); neu = true; } } }
  else {
    const def = SAMML[c]; if (!def) return;
    const base = BASE[c], ziel = S[def.k];
    for (const a of aend) {
      const s = a.typ === 'del' ? undefined : stab(a.data);
      if (base.get(a.id) === s) continue;
      if (s === undefined) { base.delete(a.id); if (def.map) delete ziel[a.id]; else { const k = ziel.findIndex(x => x.id === a.id); if (k >= 0) ziel.splice(k, 1); } }
      else {
        base.set(a.id, s); const r = JSON.parse(s);
        if (def.map) { if (c === 'items') r.id = a.id; ziel[a.id] = r; } else { r.id = a.id; const k = ziel.findIndex(x => x.id === a.id); if (k >= 0) ziel[k] = r; else ziel.push(r); }
      }
      neu = true;
    }
    if (c === 'ev' && neu) S.ev.sort((a, b) => a.ts - b.ts);
    if (c === 'team') { const ich = S.team.find(t => t.id === S.mail); if (ich) { S.rolle = ich.aktiv === false ? '' : ich.rolle; if (ich.name) S.me = ich.name; } }
  }
  if (neu && BEREIT) { clearTimeout(ZEICHNEN_T); ZEICHNEN_T = setTimeout(auffrischen, 120); }
}

const FOTO = new Map();
let idb = null;
const idbAuf = () => new Promise(res => {
  try {
    const r = indexedDB.open('mfinv', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('fotos');
    r.onsuccess = () => { idb = r.result; res(); };
    r.onerror = () => res();
  } catch (e) { res(); }
});
const fotosLaden = () => new Promise(res => {
  if (!idb) return res();
  const st = idb.transaction('fotos').objectStore('fotos'); const c = st.openCursor();
  c.onsuccess = () => { const cur = c.result; if (cur) { FOTO.set(cur.key, cur.value); cur.continue(); } else res(); };
  c.onerror = () => res();
});
const fotoLokal = (k, v) => { FOTO.set(k, v); if (idb) try { idb.transaction('fotos', 'readwrite').objectStore('fotos').put(v, k); } catch (e) {} };
const fotoSichern = (k, v) => { fotoLokal(k, v); if (DB) DB.fotoSchreiben(k, v); };
const FOTO_HOLT = new Set();
function fotoHolen(k) { // Foto eines anderen Geräts einmal aus der Datenbank laden
  if (!k || FOTO.has(k) || FOTO_HOLT.has(k) || !DB) return; FOTO_HOLT.add(k);
  DB.foto(k).then(d => { if (d) { fotoLokal(k, d); clearTimeout(ZEICHNEN_T); ZEICHNEN_T = setTimeout(auffrischen, 120); } }).catch(() => {}).finally(() => FOTO_HOLT.delete(k));
}

/* ---------- Abgeleiteter Zustand ---------- */
let IT = [], BY = {};
function rechne() {
  const basis = Object.values(S.items).filter(i => i && !i.arch).map(i => ({ ...i }));
  BY = {};
  const h = heute();
  for (const i of basis) { i.q = +i.q || 0; i.out = 0; i.res = 0; i.def = 0; i.fehlt = 0; BY[i.id] = i; }
  for (const o of S.out) if (!o.zu && BY[o.itemId]) BY[o.itemId][o.von > h ? 'res' : 'out'] += o.q;
  for (const m of S.mel) if (!m.zu && BY[m.itemId]) BY[m.itemId][m.art === 'fehlt' ? 'fehlt' : 'def'] += m.q;
  for (const i of basis) {
    i.frei = Math.max(0, i.q - i.out - i.def - i.fehlt);
    i.st = i.fehlt ? 'fehlt' : i.def ? 'defekt' : i.out ? 'unterwegs' : i.z === 'neu' ? 'neu' : 'da';
    i.hay = norm([i.n, i.m, KAT[i.k], i.k, i.sn, i.ort, i.notiz, i.eig].join(' '));
  }
  IT = basis;
}
const erfasst = i => !!(S.items[i.id] || {}).ivd;
function freiIn(i, von, bis) { let b = 0; const B = bis || '9999'; for (const o of S.out) if (!o.zu && o.itemId === i.id && o.von <= B && (o.bis || '9999') >= von) b += o.q; return Math.max(0, i.q - i.def - i.fehlt - b); }
function konflikt(i, von, bis) { const B = bis || '9999'; const o = S.out.find(o => !o.zu && o.itemId === i.id && o.von <= B && (o.bis || '9999') >= von); return o ? (o.pr || 'ohne Projektangabe') + (o.bis ? ' bis ' + tag(o.bis) : ', Rückgabe offen') : ''; }
function patch(id, o) { const i = S.items[id]; if (!i) return; for (const [k, v] of Object.entries(o)) { if (v === undefined || v === '' || v === null) delete i[k]; else i[k] = v; } }
function log(itemId, art, txt, pr) { S.ev.push({ id: uid(), ts: Date.now(), wer: S.me, itemId, art, txt, pr: pr || '' }); if (S.ev.length > 3000) S.ev.splice(0, S.ev.length - 3000); }
function fertig(msg) { save(); rechne(); zeichne(); if (msg) toast(msg, true); vibr(); if (!$('.schleier') && /^#\/(g|k)\//.test(location.hash)) history.replaceState(null, '', '#/' + VIEW); }

/* ---------- Änderungen ---------- */
function nimm(sel, pr, wer, von, bis) {
  for (const [id, q] of Object.entries(sel)) {
    S.out.push({ id: uid(), itemId: id, q, pr: pr.trim(), wer, von: von || heute(), bis: bis || '', zu: null });
    log(id, 'raus', (q > 1 ? q + ' Stück ' : '') + (von > heute() ? 'reserviert ab ' + tag(von) : 'mitgenommen'), pr.trim());
  }
}
function zurueck(o, wie) {
  o.zu = Date.now(); o.zuWer = S.me;
  log(o.itemId, 'rein', 'zurück im Lager' + (wie ? ' (' + wie + ')' : ''), o.pr);
}
function melde(itemId, art, q, note, foto, pr) {
  const m = { id: uid(), itemId, art, q, note: note || '', foto: foto || '', ts: Date.now(), wer: S.me, zu: null, pr: pr || '' };
  S.mel.push(m); log(itemId, art, (art === 'fehlt' ? 'als fehlend gemeldet' : 'als defekt gemeldet') + (note ? ': ' + note : ''), pr);
  return m;
}
function erledige(m, wie) {
  m.zu = Date.now(); m.wie = wie;
  if (wie === 'ausgemustert') { const i = BY[m.itemId]; if (i) { const q = i.q - m.q; patch(i.id, q <= 0 ? { arch: true, q: 0 } : { q }); } }
  log(m.itemId, wie === 'ausgemustert' ? 'aus' : 'ok', wie, m.pr);
}

/* ---------- Suche und Befehl ---------- */
const SYN = {
  kamera: 'camera fx3 a7s3 bmpcc gopro', cam: 'camera', objektiv: 'lens', linse: 'lens', optik: 'lens', ton: 'audio', mikro: 'audio mkh ntg lav',
  mikrofon: 'audio mkh ntg lav', mic: 'audio', licht: 'light', lampe: 'light', leuchte: 'light', stativ: 'stativ stand', akku: 'akku np- v-mount',
  batterie: 'akku', strom: 'power', kabel: 'kabel xlr klinke schuko d-tap', gimbal: 'ronin rs 4', drohne: 'mavic', funk: 'wireless rodelink transmission',
  kopfhorer: 'mdr dt 770 headphon', funkstrecke: 'wireless rodelink', recorder: 'tascam zoom h5 atomos', rekorder: 'tascam zoom h5 atomos',
};
function lev1(a, b) { // Abstand höchstens 1
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, f = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++f > 1) return false;
    if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
  }
  return f + (a.length - i) + (b.length - j) <= 1;
}
function suche(q, liste) {
  const toks = norm(q).split(/[\s,]+/).filter(Boolean);
  if (!toks.length) return liste;
  const out = [];
  for (const i of liste) {
    let sc = 0, ok = true;
    const worte = i.hay.split(/[\s\-\/]+/);
    for (const t of toks) {
      if (i.hay.includes(t)) { sc += norm(i.n).startsWith(t) ? 5 : norm(i.n).includes(t) ? 3 : 1; continue; }
      const syn = SYN[t]; if (syn && syn.split(' ').some(s => i.hay.includes(s))) { sc += 1; continue; }
      if (t.length >= 4 && worte.some(w => lev1(t, w.slice(0, t.length + 1)) || lev1(t, w))) { sc += 1; continue; }
      ok = false; break;
    }
    if (ok) out.push([sc, i]);
  }
  return out.sort((a, b) => b[0] - a[0] || a[1].n.localeCompare(b[1].n)).map(x => x[1]);
}
function befehl(q) {
  let rest = ' ' + q + ' ', art = null, pr = '';
  const pm = rest.match(/\s(?:für|fuer|fur|projekt|dreh)\s+(.+?)\s*$/i);
  if (pm) { pr = pm[1].trim(); rest = rest.slice(0, pm.index) + ' '; art = 'mit'; }
  const W = [['defekt', /\s(defekt|kaputt|gebrochen|geht nicht|spinnt)\s/i], ['fehlt', /\s(fehlt|vermisst|verloren|ist weg|nicht da)\s/i], ['zurueck', /\s(zurück|zurueck|retour|wieder da)\s/i], ['ok', /\s(geprüft|geprueft|stimmt|ist da|vorhanden)\s/i], ['mit', /\s(mitnehmen|nehme|nehm ich|raus)\s/i]];
  for (const [a, re] of W) if (re.test(rest)) { art = art || a; rest = rest.replace(re, ' '); }
  if (!art) return null;
  const tr = suche(rest.trim(), IT);
  if (!rest.trim() || !tr.length) return null;
  const i = tr[0];
  if (art === 'zurueck' && !i.out) return null;
  if (art === 'ok' && i.z !== 'neu') return null;
  if (art === 'mit' && !i.frei) return null;
  return { art, i, pr };
}
const DAZU = [
  [/fx3|a7s3/i, [/np-fz100/i, /alpha s cage/i, /xlr kit/i, /metabones/i, /variabel 82/i]],
  [/pocket cinema|bmpcc/i, [/bmpcc akku/i, /bmpcc 6k pro cage/i, /d-tap kabel bmpcc/i, /sigma 18-35/i, /v-mount akku 98 wh micro/i]],
  [/aputure|amaran|molus|swit|softbox/i, [/c-stand lang/i, /sandsack/i, /schuko/i, /kabeltrommel/i]],
  [/mkh 8070|ntg5/i, [/boom pole/i, /windschutz/i, /xlr - lang/i, /tascam/i, /mdr-7506/i]],
  [/wireless|rodelink/i, [/lav mic/i, /mdr-7506/i]],
  [/atomos/i, [/np-f970/i, /micro converter/i]],
  [/ronin|rs 4/i, [/np-fz100/i, /v-mount platte/i]],
  [/mavic|gopro|insta/i, [/gopro akku/i, /ssd extern/i]],
];
function passtDazu(sel, fr) {
  const ids = Object.keys(sel); if (!ids.length) return [];
  const punkte = {};
  for (const id of ids) { // Faustregeln
    const i = BY[id]; if (!i) continue;
    for (const [re, ziele] of DAZU) if (re.test(i.n)) for (const z of ziele) for (const k of IT) if (z.test(k.n)) punkte[k.id] = (punkte[k.id] || 0) + 2;
  }
  const gruppen = {}; // gelernt: was war schon gemeinsam auf einem Projekt
  for (const o of S.out) if (o.pr) (gruppen[o.pr + o.von] = gruppen[o.pr + o.von] || []).push(o.itemId);
  for (const g of Object.values(gruppen)) if (g.some(x => sel[x])) for (const x of g) punkte[x] = (punkte[x] || 0) + 1;
  return Object.entries(punkte).filter(([id]) => !sel[id] && BY[id] && fr(BY[id]) > 0).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id]) => BY[id]);
}
const VORLAGE = {
  Interview: [/fx3/i, /a7s/i, /sony 16-35/i, /canon 24-70/i, /metabones/i, /lav mic/i, /wireless pro/i, /mkh 8070/i, /boom pole/i, /tascam/i, /mdr-7506/i, /aputure 80c/i, /molus/i, /softbox 120/i, /c-stand lang/i, /sandsack/i, /akku np-fz100/i, /videostativ/i, /shinobi/i],
  Event: [/fx3/i, /a7s/i, /rs 4 pro/i, /sony 16-35/i, /canon 70-200/i, /metabones/i, /wireless go/i, /ntg5/i, /akku np-fz100/i, /variabel 82/i, /t2c/i],
  Social: [/iphone 16/i, /smartphone rig/i, /wireless go/i, /t2c/i, /insta360 x3/i],
  Drohne: [/mavic 3/i, /mini 3 pro/i, /hero10/i, /gopro akku/i, /ssd extern/i],
};
function rateKat(name) {
  const n = norm(name);
  const R = [['Power', /akku|batter|lade|netzteil|kabeltrommel|schuko|d-tap|v-mount|usb-c|powerbank/], ['Lens', /\d+\s?-\s?\d+|mm f|objektiv|adapter ef|sigma|zeiss|tamron|samyang/], ['Camera', /fx\d|a7|kamera|gopro|insta|bmpcc|pocket|mavic|drohne|iphone|pyxis/], ['Audio', /mikro|rode|sennheiser|xlr|klinke|lav|funk|recorder|kopfhor|zoom h|tascam|boom|intercom|walkie/], ['Filter', /filter|nd\d|mist|polar/], ['Monitor', /monitor|atomos|smallhd|teradek|converter|portkeys/], ['Light Support', /c-stand|stativ|sandsack|klemme|flag|floppy|gobo|zapfen|molton|rahmen|diffus|arm/], ['Light', /aputure|amaran|led|softbox|licht|lampe|astera|tube|panel|laterne|nanlite/], ['Camera Support', /gimbal|ronin|slider|cage|rig|easyrig|rods|platte|tripod|videostativ/]];
  for (const [k, re] of R) if (re.test(n)) return k;
  return '';
}

/* ---------- Bausteine ---------- */
function bildSrc(i) { if (i.b && i.b.startsWith('idb:')) { const k = i.b.slice(4); if (!FOTO.has(k)) fotoHolen(k); return FOTO.get(k) || ''; } return i.b || ''; }
function bild(i, extra) {
  const src = bildSrc(i);
  return `<div class="bild${src && (i.bf || i.b.startsWith('idb:')) ? ' foto' : ''}">${src ? `<img loading="lazy" alt="" src="${esc(src)}">` : IC[i.k] || IC.Accessory}${extra || ''}</div>`;
}
function standZeile(i) {
  if (i.q === 1) return `<span class="pkt ${ST[i.st][1]}"></span>${ST[i.st][0]}`;
  const t = []; if (i.fehlt) t.push(i.fehlt + ' fehlt'); if (i.def) t.push(i.def + ' defekt'); if (i.out) t.push(i.out + ' unterwegs');
  return `<span class="pkt ${ST[i.st][1]}"></span>${t.length ? t.join(', ') : i.st === 'neu' ? 'Ungeprüft' : 'Alle da'}`;
}
let toastT;
function toast(msg, ok) {
  let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.innerHTML = (ok ? IC.hak : '') + `<span>${esc(msg)}</span>`;
  clearTimeout(toastT); setTimeout(() => t.classList.add('auf'), 10); toastT = setTimeout(() => t.classList.remove('auf'), 2400);
}
let AKTIV = null;
function blatt(titel, leib, fuss, ersetzen) {
  const da = ersetzen && $('.schleier:not([data-weg]) .blatt');
  if (da) { const lb = da.querySelector('.blatt-leib'), y = lb.scrollTop; da.querySelector('h3').textContent = titel; lb.innerHTML = leib; lb.scrollTop = y; const fu = da.querySelector('.blatt-fuss'); if (fu && fuss) fu.innerHTML = fuss; else if (fu) fu.remove(); else if (fuss) da.insertAdjacentHTML('beforeend', `<div class="blatt-fuss">${fuss}</div>`); return da.parentNode; }
  zuBlatt(true);
  const s = document.createElement('div'); s.className = 'schleier'; s.dataset.a = 'schleier';
  s.innerHTML = `<div class="blatt" role="dialog" aria-modal="true" aria-label="${esc(titel)}"><div class="blatt-kopf"><h3>${esc(titel)}</h3><button class="zu" data-a="zu" aria-label="Schließen">✕</button></div><div class="blatt-leib">${leib}</div>${fuss ? `<div class="blatt-fuss">${fuss}</div>` : ''}</div>`;
  document.body.appendChild(s); document.body.style.overflow = 'hidden';
  setTimeout(() => s.classList.add('auf'), 20);
  return s;
}
function zuBlatt(sofort) {
  scStop(); AKTIV = null;
  if (sofort) { $$('.schleier').forEach(x => x.remove()); document.body.style.overflow = ''; return; }
  const s = $('.schleier:not([data-weg])'); if (!s) return;
  document.body.style.overflow = '';
  s.classList.remove('auf'); s.dataset.weg = '1'; setTimeout(() => s.remove(), 380);
  if (/^#\/(g|k)\//.test(location.hash)) history.replaceState(null, '', '#/' + VIEW);
}
const leib = () => $('.schleier:not([data-weg]) .blatt-leib');
function fotoWahl(cb) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.capture = 'environment';
  inp.onchange = () => {
    const f = inp.files[0]; if (!f) return;
    const img = new Image(); const url = URL.createObjectURL(f);
    img.onload = () => {
      const m = 1000, k = Math.min(1, m / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      cb(c.toDataURL('image/jpeg', .72));
    };
    img.onerror = () => toast('Bild konnte nicht gelesen werden');
    img.src = url;
  };
  inp.click();
}

/* ---------- Ansichten ---------- */
let VIEW = 'heute', F = { q: '', kat: '', st: '' };
function aufgaben() {
  const a = [], h = heute();
  for (const o of S.out) if (!o.zu && BY[o.itemId]) {
    if (!o.pr && o.von <= h) a.push({ p: 1, i: BY[o.itemId], m: ['Wo ist das?', 'rent'], t: 'Ohne Projekt unterwegs' + (o.von ? ' seit ' + tag(o.von) : ''), k: [['imlager', 'Ist im Lager', o.id], ['zuordnen', 'Ist auf Projekt', o.id]] });
    else if (o.bis && o.bis < h) a.push({ p: 0, i: BY[o.itemId], m: ['Überfällig', 'bad'], t: `${o.pr} · fällig ${tag(o.bis)} · ${o.wer || ''}`, k: [['imlager', 'Ist zurück', o.id], ['verl', 'Verlängern', o.id]] });
    else if (o.bis === h && o.von < h) a.push({ p: 0.8, i: BY[o.itemId], m: ['Rückgabe heute', 'rent'], t: `${o.pr}${o.q > 1 ? ' · ' + o.q + ' Stück' : ''}${o.wer ? ' · ' + o.wer : ''}`, k: [['imlager', 'Ist zurück', o.id], ['verl', 'Verlängern', o.id]] });
  }
  for (const m of S.mel) if (!m.zu && BY[m.itemId]) {
    if (m.art === 'fehlt') a.push({ p: 2, i: BY[m.itemId], m: ['Fehlt', 'bad'], t: (m.q > 1 ? m.q + ' Stück · ' : '') + (m.note || 'gemeldet ' + tag(isoTag(m.ts))), k: [['erl', 'Gefunden', m.id, 'gefunden'], ['erl', 'Ausbuchen', m.id, 'ausgemustert']] });
    else a.push({ p: Date.now() - m.ts > 14 * 864e5 ? 2.5 : 3, i: BY[m.itemId], m: [Date.now() - m.ts > 14 * 864e5 ? 'Defekt seit ' + Math.round((Date.now() - m.ts) / 6048e5) + ' Wo.' : 'Defekt', 'warn'], t: (m.q > 1 ? m.q + ' Stück · ' : '') + (m.note || 'gemeldet ' + tag(isoTag(m.ts))), k: [['erl', 'Repariert', m.id, 'repariert'], ['erl', 'Ausmustern', m.id, 'ausgemustert']] });
  }
  for (const i of IT) if (i.frage) a.push({ p: 4, i, m: ['Klären', 'gap'], t: i.frage, k: [['bearb', 'Korrigieren', i.id], ['geklaert', 'Stimmt so', i.id]] });
  for (const b of S.bed) if (b.st === 'bestellt' && b.ts && Date.now() - b.ts > 10 * 864e5) a.push({ p: 3.5, i: { id: '', n: b.t, k: 'Accessory', b: '' }, titel: b.t, oeffne: ['tab', 'einkauf'], m: ['Bestellt, nicht da', 'gap'], t: `seit ${tag(isoTag(b.ts))} unterwegs`, k: [['bedDa', 'Ist da', b.id], ['tab', 'Bestellen', '', 'einkauf']] });
  const morgen = ortZeit(new Date(Date.now() + 864e5)), prs = {};
  for (const o of S.out) if (!o.zu && o.pr && BY[o.itemId] && o.von >= h && o.von <= morgen) (prs[o.pr] = prs[o.pr] || []).push(o);
  for (const [pr, ls] of Object.entries(prs)) { const n = ls.reduce((s, o) => s + o.q, 0), ja = ls.filter(o => o.pk).reduce((s, o) => s + o.q, 0); if (ja >= n) continue;
    const von = ls.map(o => o.von).sort()[0]; a.push({ p: von <= h ? 0.5 : 1.5, i: BY[ls[0].itemId], titel: pr, oeffne: ['einpacken', pr], m: ['Packen', 'rent'], t: `${von === h ? 'heute' : von === morgen ? 'morgen' : tag(von)} · ${ja} von ${n} im Koffer`, k: [['einpacken', 'Abhaken', '', pr], ['projekt', 'Projekt', '', pr]] }); }
  return a.sort((x, y) => x.p - y.p);
}
function fallKarte(a) {
  return `<div class="fall"><button class="fall-b" data-a="${a.oeffne ? a.oeffne[0] : 'geraet'}" data-id="${a.i.id}" data-v="${a.oeffne ? esc(a.oeffne[1]) : ''}" data-tab="${a.oeffne && a.oeffne[0] === 'tab' ? a.oeffne[1] : ''}">${bild(a.i)}<div><i class="${a.m[1]}">${a.m[0]}</i><b>${esc(a.titel || a.i.n)}</b><span>${esc(a.t)}</span></div></button><div class="fall-k">${a.k.map(k => `<button class="kn" data-a="${k[0]}" data-id="${k[2]}" data-v="${k[3] || ''}" data-tab="${k[0] === 'tab' ? k[3] : ''}">${k[1]}</button>`).join('')}</div></div>`;
}
function vHeute() {
  const z = { da: 0, unterwegs: 0, defekt: 0, fehlt: 0, neu: 0 }; for (const i of IT) z[i.st]++;
  const da = z.da + z.neu, n = IT.length || 1, auf = aufgaben();
  const offen = S.out.filter(o => !o.zu && o.pr && BY[o.itemId]);
  const prs = {}; for (const o of offen) (prs[o.pr] = prs[o.pr] || []).push(o);
  const erf = IT.filter(erfasst).length, kauf = mietKat().filter(k => mietRechne(k).urteil === 'kaufen').length;
  return `<p class="gruss">${S.me ? 'Hallo ' + esc(S.me) : 'Mainfilm Inventar'}</p><h1 class="titel">Alles im Blick</h1>
  <div class="start-oben"><div class="ringreihe">
    <div class="ring"><svg viewBox="0 0 136 136" width="136" height="136"><circle class="bahn" cx="68" cy="68" r="56"/><circle class="wert" cx="68" cy="68" r="56" style="--ziel:${Math.round(352 * (1 - da / n))}"/></svg><div><span><b class="num" data-zahl="${da}">0</b><small>von ${IT.length} da</small></span></div></div>
    <div class="werte">
      <button data-a="filterSt" data-v="unterwegs"><i class="pkt rent"></i>Unterwegs<b>${z.unterwegs}</b></button>
      <button data-a="filterSt" data-v="fehlt"><i class="pkt bad"></i>Fehlt<b>${z.fehlt}</b></button>
      <button data-a="filterSt" data-v="defekt"><i class="pkt warn"></i>Defekt<b>${z.defekt}</b></button>
    </div>
  </div>
  <div class="tun"><div class="drei">
    <button data-a="scan">${IC.scan}Scannen</button>
    <button data-a="packen">${IC.raus}Packen</button>
    <button data-a="zurueckWahl">${IC.rein}Zurück</button>
  </div>
  <div class="zwei"><button class="kn" data-a="melden">Defekt, fehlt, gefunden</button><button class="kn" data-a="mietNeu">Miete eintragen</button></div></div></div>
  <h2>Braucht dich <small>${auf.length || 'nichts offen'}</small></h2>
  ${auf.length ? `<div class="zug">${auf.slice(0, 8).map(fallKarte).join('')}${auf.length > 8 ? `<button class="fall alle" data-a="alleAufgaben">Alle ${auf.length} ansehen</button>` : ''}</div>` : '<p class="leer">Alles da, wo es sein soll.</p>'}
  ${newsBand()}
  <div class="start-unten"><section><h2>Unterwegs <small>${Object.keys(prs).length ? Object.keys(prs).length + (Object.keys(prs).length === 1 ? ' Projekt' : ' Projekte') : ''}</small></h2>
  ${Object.keys(prs).length ? `<div class="pliste">${Object.entries(prs).map(([p, ls]) => projektZeile(p, ls)).join('')}</div>` : '<p class="leer">Kein Gerät auf einem Projekt.</p>'}</section>
  <section><h2>Außerdem</h2>
  <div class="kacheln">
    <button data-a="tab" data-tab="inventur"><b class="num">${erf}/${IT.length}</b><span>Inventur erfasst</span></button>
    <button data-a="tab" data-tab="einkauf"><b class="num">${bedarf().length}</b><span>zu bestellen</span></button>
    <button data-a="tab" data-tab="mieten"><b class="num">${kauf}</b><span>Käufe lohnen sich</span></button>
  </div></section></div>`;
}
function evZeile(e) {
  const i = BY[e.itemId]; const c = { raus: 'pr', rein: 'ok', defekt: 'warn', fehlt: 'bad', ok: 'ok' }[e.art] || '';
  return `<li class="${c}"><div><b>${esc(i ? i.n : 'Gerät')}</b> ${esc(e.txt)}${e.pr ? ' · ' + esc(e.pr) : ''}<small>${tag(isoTag(e.ts))}${e.wer ? ' · ' + esc(e.wer) : ''}</small></div></li>`;
}
function projektZeile(p, ls) {
  const off = ls.filter(o => !o.zu), stk = ls.reduce((s, o) => s + o.q, 0);
  const mi = S.miet.filter(m => m.pr && m.pr === p);
  const von = [...ls.map(o => o.von), ...mi.map(m => m.d)].sort()[0], wer = [...new Set(ls.map(o => o.wer).filter(Boolean))].join(', ');
  const its = [...new Set(ls.map(o => o.itemId))].map(id => BY[id]).filter(Boolean);
  return `<button class="projekt" data-a="projekt" data-v="${esc(p)}"><div class="projekt-kopf"><b>${esc(p || 'Ohne Angabe')}</b><span>${off.length ? `<span class="marke rent">${off.reduce((s, o) => s + o.q, 0)} ${off.every(o => o.von > heute()) ? 'geplant' : 'unterwegs'}</span>` : ls.length ? 'abgeschlossen' : 'nur Miete'}</span></div><span class="notiz" style="display:block;margin-top:2px">${stk} ${stk === 1 ? 'Teil' : 'Teile'}${mi.length ? ' · ' + mi.length + ' gemietet' : ''} · ab ${tag(von)}${wer ? ' · ' + esc(wer) : ''}</span><div class="streifen">${its.slice(0, 5).map(i => bild(i)).join('')}${its.length > 5 ? `<div class="mehr">+${its.length - 5}</div>` : ''}</div></button>`;
}
function vBestand() {
  let l = IT;
  if (F.kat) l = l.filter(i => i.k === F.kat);
  if (F.st) l = l.filter(i => F.st === 'foto' ? !i.b : i.st === F.st);
  const cmd = F.q ? befehl(F.q) : null;
  l = F.q && !cmd ? suche(F.q, l) : cmd ? [cmd.i] : [...l].sort((a, b) => Object.keys(KAT).indexOf(a.k) - Object.keys(KAT).indexOf(b.k) || a.n.localeCompare(b.n));
  const kz = {}; for (const i of IT) kz[i.k] = (kz[i.k] || 0) + 1;
  const CT = { mit: 'Mitnehmen', defekt: 'Defekt melden', fehlt: 'Fehlt melden', zurueck: 'Zurückbuchen', ok: 'Als geprüft bestätigen' };
  return `<h1 class="titel" style="display:flex;justify-content:space-between;align-items:center;gap:12px">Geräte<button class="kn" data-a="neu" style="font:600 15px var(--text);text-transform:none">${IC.plus} Neu</button></h1><div class="suche">${IC.lupe}<input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Gerät suchen" value="${esc(F.q)}" aria-label="Bestand durchsuchen">${F.q ? '<button class="x" data-a="qLeer" aria-label="Suche leeren">✕</button>' : ''}</div>
  <div id="cmd">${cmd ? `<button class="befehl" data-a="befehl"><i>${CT[cmd.art]}</i><span>${esc(cmd.i.n)}${cmd.pr ? ' · ' + esc(cmd.pr) : ''}</span></button>` : ''}</div>
  <div class="filter"><button data-a="kat" data-v="" aria-pressed="${!F.kat}">Alles<em>${IT.length}</em></button>${Object.entries(KAT).filter(([k]) => kz[k]).map(([k, lb]) => `<button data-a="kat" data-v="${k}" aria-pressed="${F.kat === k}">${lb}<em>${kz[k]}</em></button>`).join('')}</div>
  <label class="feld" style="margin-top:6px">Zustand<select id="stSel"><option value="">Jeder Zustand</option>${Object.entries(ST).map(([k, [lb]]) => `<option value="${k}" ${F.st === k ? 'selected' : ''}>${lb}</option>`).join('')}<option value="foto" ${F.st === 'foto' ? 'selected' : ''}>Ohne Bild</option></select></label>
  <div class="raster" id="raster">${raster(l)}</div>`;
}
function raster(l) {
  return l.length ? l.map((i, n) => `<button class="karte" style="animation-delay:${Math.min(n, 14) * 22}ms" data-a="geraet" data-id="${i.id}">${bild(i, i.q > 1 ? `<span class="menge num">${i.frei}/${i.q}</span>` : '')}<b>${esc(i.n)}</b><span>${standZeile(i)}</span></button>`).join('')
    : `<div class="leer" style="grid-column:1/-1">Nichts gefunden.${F.q ? ` <button class="kn" data-a="neu" data-v="${esc(F.q)}">„${esc(F.q)}“ neu anlegen</button>` : ''}</div>`;
}
/* ---------- Planung (Stufe 2): Zeitleiste mit Auslastung oben, Agenda nach Tagen darunter ----------
   Romeos Wahl am 26.11.2026: Mischung aus Variante A (Zeitleiste) und C (Agenda). Engpass heißt: An dem Tag war das
   Gerät im Bestand komplett belegt und es wurde trotzdem noch eins gebraucht (gemietet oder beim Packen nicht frei). */
let PLW = 0;
const plusT = (iso, n) => ortZeit(new Date(new Date(iso + 'T12:00').getTime() + n * 864e5));
const FARBEN = ['#c1427e', '#8ea2ff', '#f0b429', '#4cd08a', '#ff8f6b', '#b58cff', '#5fd3e0'];
const farbe = pr => { let h = 0; for (const c of String(pr)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return FARBEN[h % FARBEN.length]; };
const ende = o => o.zu ? isoTag(o.zu) : (o.bis || (o.von > heute() ? o.von : heute()));
function projektSpannen() {
  const P = {};
  const get = pr => P[pr] = P[pr] || { pr, a: '9999', b: '0000', eigen: 0, offen: 0, gepackt: 0, miet: [], farbe: farbe(pr) };
  for (const o of S.out) { if (!o.pr || !BY[o.itemId]) continue; const b = ende(o); if (b < o.von) continue; const p = get(o.pr);
    p.a = o.von < p.a ? o.von : p.a; p.b = b > p.b ? b : p.b; p.eigen += o.q; if (!o.zu) { p.offen += o.q; if (o.pk) p.gepackt += o.q; } }
  for (const m of S.miet) { if (!m.pr || !m.d) continue; const p = get(m.pr), b = plusT(m.d, Math.max(1, m.t || 1) - 1);
    p.a = m.d < p.a ? m.d : p.a; p.b = b > p.b ? b : p.b; p.miet.push(m); }
  return Object.values(P);
}
// Gemietete Geräteart einem eigenen Gerät zuordnen (Sony FX3 ↔ Sony FX3), sonst nicht im Bestand
function eigenesZu(k) {
  const w = norm(k.n).split(/[\s,]+/).filter(x => x.length > 1 && !/^(mm|und|mit|fur)$/.test(x));
  let best = null, bs = 0;
  for (const i of IT) { const n = norm(i.n + ' ' + (i.m || '')); const t = w.filter(x => n.includes(x)).length; if (t > bs) { bs = t; best = i; } }
  return best && bs === w.length ? best : null;
}
function auslastung(tage) {
  const von = tage[0], bis = tage[tage.length - 1], z = {};
  const add = (id, d, art, n) => { const r = z[id] = z[id] || {}; r[d] = r[d] || { b: 0, m: 0, e: 0 }; r[d][art] += n; };
  for (const o of S.out) { const i = BY[o.itemId]; if (!i) continue; const a = o.von > von ? o.von : von, b0 = ende(o), b = b0 < bis ? b0 : bis; for (let d = a; d <= b; d = plusT(d, 1)) add(i.id, d, 'b', o.q); }
  const kz = {}; for (const k of S.mk) kz[k.id] = k;
  for (const m of S.miet) { const k = kz[m.g]; if (!k || m.st === 'ueberlegt') continue; const i = eigenesZu(k); if (!i) continue; for (let n = 0; n < Math.max(1, m.t || 1); n++) { const d = plusT(m.d, n); if (d >= von && d <= bis) add(i.id, d, 'm', 1); } }
  for (const e of S.ev) if (e.art === 'engpass' && BY[e.itemId]) for (let d = e.von || isoTag(e.ts); d <= (e.bis || e.von || isoTag(e.ts)); d = plusT(d, 1)) if (d >= von && d <= bis) add(e.itemId, d, 'e', 1);
  const zeilen = [];
  for (const [id, tg] of Object.entries(z)) { const i = BY[id]; let eng = 0, voll = 0; const st = {};
    for (const d of tage) { const x = tg[d]; if (!x) continue; if (x.b >= i.q && (x.m || x.e)) { st[d] = 'eng'; eng++; } else if (x.b >= i.q) { st[d] = 'voll'; voll++; } }
    if (eng || (voll && i.q > 1)) zeilen.push({ i, st, eng, voll }); }
  return zeilen.sort((a, b) => b.eng - a.eng || b.voll - a.voll).slice(0, 5);
}
function vPlanung() {
  const breit = matchMedia('(min-width:1000px)').matches, n = breit ? 14 : 7;
  const start = plusT(heute(), (breit ? -2 : -1) + PLW * 7), tage = Array.from({ length: n }, (_, k) => plusT(start, k)), bis = tage[n - 1];
  const P = projektSpannen().filter(p => p.b >= start && p.a <= bis).sort((a, b) => a.a.localeCompare(b.a) || b.eigen - a.eigen);
  const WTK = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], tg = d => new Date(d + 'T12:00');
  const L = breit ? '170px' : '86px';
  const kopf = `<div class="pl-tg" style="grid-template-columns:${L} repeat(${n},minmax(0,1fr))"><div></div>${tage.map(d => `<div class="${[0, 6].includes(tg(d).getDay()) ? 'we' : ''}${d === heute() ? ' heute' : ''}">${WTK[tg(d).getDay()]}<b>${tg(d).getDate()}</b></div>`).join('')}</div>`;
  const bars = P.length ? `<div class="pl-bars" style="grid-template-columns:${L} repeat(${n},minmax(0,1fr))">${P.map(p => { const s = tage.indexOf(p.a < start ? start : p.a) + 2, e = tage.indexOf(p.b > bis ? bis : p.b) + 3;
      return `<button class="pl-bar${p.a < start ? ' links' : ''}${p.b > bis ? ' rechts' : ''}" data-a="projekt" data-v="${esc(p.pr)}" style="grid-column:${s}/${e};background:${p.farbe}"><b>${esc(p.pr)}</b><small>${[p.eigen ? p.eigen + ' eigene' : '', p.miet.length ? p.miet.length + ' gemietet' : ''].filter(Boolean).join(' · ')}</small></button>`; }).join('')}</div>`
    : `<p class="leer" style="padding:18px 0 6px">In diesen Tagen ist nichts geplant.</p>`;
  const al = auslastung(tage);
  const ausl = al.length ? `<h2 style="font-size:15px;margin-top:22px">Auslastung <small>rot: mehr gebraucht, als da ist</small></h2><div class="pl-al">${al.map(r => `<button class="pl-r" data-a="geraet" data-id="${r.i.id}" style="grid-template-columns:${L} repeat(${n},minmax(0,1fr))"><span>${esc(r.i.n)}${r.i.q > 1 ? ' (' + r.i.q + ')' : ''}</span>${tage.map(d => `<i class="${r.st[d] || ''}"></i>`).join('')}</button>`).join('')}</div>` : '';
  // Agenda: nach Starttag, laufende zuerst
  const gr = {}; for (const p of P) { const k = p.a < start ? 'läuft' : p.a; (gr[k] = gr[k] || []).push(p); }
  const datumKopf = k => k === 'läuft' ? 'Läuft gerade' : k === heute() ? 'Heute' : k === plusT(heute(), 1) ? 'Morgen' : WTK[tg(k).getDay()] + ' ' + tag(k);
  const karte = p => `<button class="pl-k" data-a="projekt" data-v="${esc(p.pr)}"><span class="str" style="background:${p.farbe}"></span><span class="t"><b>${esc(p.pr)}</b><small>${p.a === p.b ? tag(p.a) : tag(p.a) + ' bis ' + tag(p.b)}${p.b < heute() ? ' · vorbei' : p.a > heute() ? '' : ' · unterwegs'}</small>
      <span class="z">${p.eigen ? `<span><b>${p.eigen}</b> eigene</span>` : ''}${p.miet.length ? `<span><b>${p.miet.length}</b> gemietet</span>` : ''}${p.offen ? `<span><b>${p.gepackt}</b>/${p.offen} gepackt</span>` : ''}</span>
      ${p.miet.length ? `<small style="margin-top:4px">${esc(p.miet.map(m => (S.mk.find(k => k.id === m.g) || {}).n || 'Miete').slice(0, 5).join(', '))}${p.miet.length > 5 ? ' …' : ''}</small>` : ''}</span></button>`;
  const agenda = Object.keys(gr).sort((a, b) => a === 'läuft' ? -1 : b === 'läuft' ? 1 : a.localeCompare(b)).map(k => `<h2 style="font-size:15px">${datumKopf(k)} <small>${gr[k].length} ${gr[k].length === 1 ? 'Projekt' : 'Projekte'}</small></h2>${gr[k].map(karte).join('')}`).join('');
  // Engpässe und Kaufrechnung
  const eng = al.filter(r => r.eng).map(r => { const tg2 = Object.keys(r.st).filter(d => r.st[d] === 'eng'); return `<button class="pl-e" data-a="geraet" data-id="${r.i.id}">${bild(r.i)}<span><b>${esc(r.i.n)}</b><small>${tg2.length === 1 ? tag(tg2[0]) : tag(tg2[0]) + ' bis ' + tag(tg2[tg2.length - 1])}: ${r.i.q === 1 ? 'das eine' : 'alle ' + r.i.q} im Bestand belegt, noch eins gebraucht</small></span></button>`; }).join('');
  const kauf = mietKat().map(k => ({ k, r: mietRechne(k) })).filter(x => x.r.n && (x.r.urteil === 'kaufen' || x.r.urteil === 'pruefen' || x.r.n >= 3)).sort((a, b) => ['kaufen', 'pruefen', 'mieten', 'fehlt'].indexOf(a.r.urteil) - ['kaufen', 'pruefen', 'mieten', 'fehlt'].indexOf(b.r.urteil) || b.r.kosten - a.r.kosten).slice(0, 3)
    .map(({ k, r }) => `<button class="pl-k" data-a="mietG" data-id="${k.id}"><span class="str" style="background:var(--${URT[r.urteil][1] === 'ok' ? 'ok' : URT[r.urteil][1] === 'warn' ? 'warn' : 'gap'})"></span><span class="t"><b>${esc(k.n)}</b><small>${r.n}× gemietet in 12 Monaten, ${r.tS} belegte Tage, ${eur(r.kosten)}.${r.be ? ` Kauf ${eur(k.kauf)} wäre nach ${r.be} Miettagen bezahlt.` : ''}</small><span class="z"><span class="marke ${URT[r.urteil][1]}">${URT[r.urteil][0]}</span></span></span></button>`).join('');
  const seite = `${eng ? `<h2 style="font-size:15px">Engpässe</h2>${eng}` : ''}${kauf ? `<h2 style="font-size:15px">Kaufen statt mieten?</h2>${kauf}` : ''}`;
  const titel = tg(start).getMonth() === tg(bis).getMonth() ? `${tg(start).getDate()}. bis ${tag(bis)}` : `${tag(start)} bis ${tag(bis)}`;
  return `<h1 class="titel" style="display:flex;justify-content:space-between;align-items:center;gap:12px">Planung<span class="pl-nav"><button class="kn leise" data-a="plW" data-v="-1" aria-label="Woche zurück">‹</button><button class="kn leise" data-a="plW" data-v="0">Heute</button><button class="kn leise" data-a="plW" data-v="1" aria-label="Woche vor">›</button></span></h1>
    <p class="gruss" style="margin:-8px 0 14px">${titel} · ${P.length} ${P.length === 1 ? 'Projekt' : 'Projekte'}${al.some(r => r.eng) ? ' · ' + al.filter(r => r.eng).length + ' Engpass' + (al.filter(r => r.eng).length > 1 ? 'e' : '') : ''}</p>
    <div class="pl-oben">${kopf}${bars}${ausl}</div>
    <div class="pl-unten"><div>${agenda || ''}<p style="margin-top:16px"><button class="kn haupt gross voll" data-a="packen">${IC.raus} Packen</button></p><p><button class="kn leise voll" data-a="tab" data-tab="projekte">Alle Projekte, auch ältere</button></p></div><div class="pl-seite">${seite}</div></div>`;
}

function vProjekte() {
  const prs = {}; for (const o of S.out) if (BY[o.itemId]) (prs[o.pr] = prs[o.pr] || []).push(o);
  for (const m of S.miet) if (m.pr && !prs[m.pr]) prs[m.pr] = [];
  const l = Object.entries(prs).sort((a, b) => (b[1].some(o => !o.zu) - a[1].some(o => !o.zu)) || (b[1].map(o => o.von).sort().pop() || '').localeCompare(a[1].map(o => o.von).sort().pop() || ''));
  return `<h2>Projekte <small>eigenes und gemietetes Material</small></h2>${l.length ? `<div class="pliste">${l.map(([p, ls]) => projektZeile(p, ls)).join('')}</div>` : '<p class="leer">Noch kein Projekt. Sobald jemand Geräte mitnimmt, steht hier, was wann wo war.</p>'}
  <p style="margin-top:20px"><button class="kn haupt gross" data-a="packen">${IC.raus} Packen</button></p>`;
}
function vMehr() {
  const alt = altStand();
  return `<h1 class="titel">Mehr</h1><div class="aktionen"><button data-a="tab" data-tab="inventur"><i>${IC.regal}</i><div><b>Bestandsaufnahme</b><span>${IT.filter(erfasst).length} von ${IT.length} erfasst</span></div></button><button data-a="tab" data-tab="einkauf"><i>${IC.neu}</i><div><b>Bestellen</b><span>${bedarf().length} fehlen oder sind kaputt, mit Bestpreis</span></div></button><button data-a="tab" data-tab="mieten"><i>${IC.euro}</i><div><b>Mieten oder kaufen</b><span>${mietAlle().length} Mietanlässe erfasst</span></div></button>${istAdmin() ? `<button data-a="tab" data-tab="werte"><i>${IC.schild}</i><div><b>Werte und Versicherung</b><span>Neuwert ${eur(werteSumme().ges)}</span></div></button>` : ''}</div>
  <p style="margin-top:12px"><button class="kn voll" data-a="wochenblatt">Wochenblatt für diese Woche</button></p>
  ${alt ? `<div class="hinweis rent" style="margin-top:18px"><p><b>Auf diesem Gerät ${alt.n === 1 ? 'liegt noch ein Eintrag' : 'liegen noch ' + alt.n + ' Einträge'} aus der Zeit vor der gemeinsamen Liste.</b><br>${esc(alt.text)}</p><button class="kn" data-a="altAn">Ansehen</button></div>` : ''}
  <h2>Koffer und Sets</h2><div class="zeilen">${setsAlle().map(x => `<div class="zeile ohne"><div class="t"><b>${esc(x.n)}</b><span>${x.items.filter(i => BY[i]).length} Positionen · ein Code für alles</span></div><button class="kn" data-a="set" data-id="${x.id}">Öffnen</button></div>`).join('')}</div>
  <p><button class="kn" data-a="setNeu">${IC.koffer} Neues Set anlegen</button></p>
  <h2>Ich</h2><div class="zeilen"><div class="zeile ohne"><div class="t"><b>${esc(S.me || 'Kein Name')}</b><span>${esc(S.mail || 'nur auf diesem Gerät')}${S.rolle ? ' · ' + (istAdmin() ? 'Admin' : 'Team') : ''}</span></div><button class="kn" data-a="name">Name ändern</button></div>
    ${DB && DB.modus === 'firebase' ? `<div class="zeile ohne"><div class="t"><b>Abmelden</b><span>Entfernt auch die Kopie der Daten von diesem Gerät</span></div><button class="kn leise" data-a="abmelden">Abmelden</button></div>` : ''}</div>
  ${istAdmin() ? vTeil_team() : ''}
  <h2>Etiketten</h2><div class="zeilen"><div class="zeile ohne"><div class="t"><b>QR-Etiketten drucken</b><span>Telefonkamera draufhalten, das Gerät öffnet sich hier</span></div><button class="kn" data-a="etiketten">Drucken</button></div></div>
  <h2>Daten</h2><div class="zeilen">
    <div class="zeile ohne"><div class="t"><b>Bestand als Tabelle</b><span>Alle Geräte mit Zustand und Standort, ohne Preise</span></div><button class="kn" data-a="csv">CSV</button></div>
    ${istAdmin() ? `<div class="zeile ohne"><div class="t"><b>Sicherung speichern</b><span>Der ganze gemeinsame Stand samt Werten und Fotos als Datei</span></div><button class="kn" data-a="export">Speichern</button></div>
    ${!Object.keys(S.items).length ? `<div class="zeile ohne"><div class="t"><b>Grundbestand einspielen</b><span>Nur für eine leere Datenbank: Grundbestand oder Sicherung laden</span></div><button class="kn haupt" data-a="import">Einspielen</button></div>` : ''}` : ''}
  </div>
  <div class="sync">${IC.hak.replace('<svg', '<svg width="22" height="22" style="flex:none;color:var(--ok)"')}<div><b>${DB && DB.modus === 'firebase' ? 'Ein gemeinsamer Stand für alle.' : 'Vorschau ohne Datenbank.'}</b><br>${DB && DB.modus === 'firebase' ? 'Was hier gebucht oder gemeldet wird, sehen alle anderen sofort. Ohne Netz wird es gespeichert und nachgereicht.' : 'Dieser Stand liegt nur in diesem Browser. Mehrere Tabs verhalten sich wie mehrere Geräte.'}</div></div>`;
}
function vTeil_team() {
  const tm = [...S.team].sort((a, b) => (a.aktiv === false) - (b.aktiv === false) || (a.rolle !== 'admin') - (b.rolle !== 'admin') || (a.name || a.id).localeCompare(b.name || b.id));
  return `<h2>Team <small>${tm.filter(x => x.aktiv !== false).length} freigeschaltet</small></h2><div class="zeilen">${tm.map(x => `<div class="zeile ohne breit2"><div class="t"><b>${esc(x.name || x.id)}${x.id === S.mail ? ' (du)' : ''}</b><span>${esc(x.id)} · ${x.aktiv === false ? 'gesperrt' : x.rolle === 'admin' ? 'Admin' : 'Team'}</span></div><div class="akt">${x.id === S.mail ? '' : `<button class="kn leise" data-a="teamRolle" data-id="${esc(x.id)}">${x.rolle === 'admin' ? 'Zu Team' : 'Zu Admin'}</button><button class="kn leise ${x.aktiv === false ? '' : 'bad'}" data-a="teamAktiv" data-id="${esc(x.id)}">${x.aktiv === false ? 'Freischalten' : 'Sperren'}</button>`}</div></div>`).join('')}</div>
  <p><button class="kn" data-a="teamNeu">${IC.plus} Person freischalten</button></p>
  <p class="notiz">Freigeschaltete Personen legen beim ersten Öffnen mit genau dieser E-Mail ein eigenes Passwort fest. Admins sehen Werte und Preise und verwalten das Team, alle anderen buchen, melden und zählen.</p>`;
}
/* ---------- Werte: Neupreise, Gesamtwert, Versicherungsliste (ersetzt Notion) ---------- */
const WART = { notion: 'aus Notion', exakt: 'Händlerpreis', richtwert: 'Richtwert', eigen: 'selbst eingetragen' };
function werteSumme() {
  let ges = 0, ohne = 0, fehlt = 0;
  for (const i of IT) { const w = S.werte[i.id]; if (!w || w.p == null || w.p === '') { fehlt++; continue; } if (!(w.p > 0)) continue; const s = w.p * i.q; ges += s; if (i.zust !== 'defekt') ohne += w.p * Math.max(0, i.q - i.def); }
  return { ges, ohne, fehlt };
}
let WF = { kat: '', q: '', ohne: false };
function vWerte() {
  if (!istAdmin()) return '<p class="leer">Nur für Admins.</p>';
  const s = werteSumme(), kz = {};
  for (const i of IT) { const w = S.werte[i.id]; kz[i.k] = (kz[i.k] || 0) + (w && w.p ? w.p * i.q : 0); }
  let l = WF.kat ? IT.filter(i => i.k === WF.kat) : IT;
  if (WF.ohne) l = l.filter(i => { const w = S.werte[i.id]; return !w || w.p == null || w.p === ''; });
  if (WF.q) l = suche(WF.q, l);
  else l = [...l].sort((a, b) => ((S.werte[b.id] || {}).p || 0) * b.q - ((S.werte[a.id] || {}).p || 0) * a.q);
  return `<h2>Werte <small>Neuwert, Stand heute</small></h2>
  <div class="zahlen" style="grid-template-columns:repeat(2,minmax(0,1fr))">
    <button><b class="num" style="font-size:clamp(24px,6vw,40px)">${eur(s.ges)}</b><span>Neuwert aller ${IT.length} Positionen</span></button>
    <button><b class="num" style="font-size:clamp(24px,6vw,40px)">${eur(s.ohne)}</b><span>ohne Defektes</span></button>
  </div>
  ${s.fehlt ? `<div class="hinweis" style="margin-top:12px"><p>${s.fehlt} ${s.fehlt === 1 ? 'Position hat' : 'Positionen haben'} noch keinen Preis.</p><button class="kn" data-a="wOhne">${WF.ohne ? 'Alle zeigen' : 'Zeigen'}</button></div>` : ''}
  <p class="zwei" style="margin:16px 0 4px"><button class="kn haupt gross" data-a="versicherung">Versicherungsliste</button><button class="kn gross" data-a="csvWerte">Als Tabelle</button></p>
  <div class="balken">${Object.entries(KAT).filter(([k]) => kz[k]).sort((a, b) => kz[b[0]] - kz[a[0]]).map(([k, lb], n, l) => `<button data-a="wKat" data-v="${WF.kat === k ? '' : k}" aria-pressed="${WF.kat === k}"><span>${lb}</span><i style="width:${Math.max(3, kz[k] / (kz[l[0][0]] || 1) * 100)}%"></i><b class="num">${eur(kz[k])}</b></button>`).join('')}</div>
  <div class="suche" style="margin-top:16px">${IC.lupe}<input id="wQ" type="search" autocomplete="off" placeholder="Gerät suchen" value="${esc(WF.q)}" aria-label="Werte durchsuchen"></div>
  <div class="zeilen" id="wL" style="margin-top:10px">${werteZeilen(l)}</div>
  <p class="notiz">Neupreise pro Stück, brutto. „Richtwert“ heißt geschätzt nach einem vergleichbaren Produkt, die Quelle steht beim Gerät. Ein Tipp auf eine Zeile öffnet das Gerät, dort lässt sich der Preis ändern.</p>`;
}
function werteZeilen(l) {
  return l.map(i => { const w = S.werte[i.id] || {}; return `<button class="zeile" data-a="geraet" data-id="${i.id}">${bild(i)}<div class="t"><b>${esc(i.n)}</b><span>${w.p ? (i.q > 1 ? i.q + ' × ' + eurc(w.p) + ' · ' : '') + (WART[w.art] || '') + (/Richtwert/.test(w.quelle || '') && w.art === 'notion' ? ', Richtwert' : '') : w.p === 0 ? 'kein Wert angesetzt' : '<span style="color:var(--warn)">kein Preis</span>'}</span></div><span class="num" style="font-size:14px;white-space:nowrap">${w.p ? eur(w.p * i.q) : ''}</span></button>`; }).join('') || '<p class="leer">Nichts gefunden.</p>';
}
const eurc = n => (+n).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
function zeichne(leise) {
  if (!BEREIT) return;
  const v = { heute: vHeute, bestand: vBestand, inventur: vInventur, einkauf: vEinkauf, mieten: vMieten, projekte: vProjekte, mehr: vMehr, werte: vWerte, planung: vPlanung }[VIEW] || vHeute;
  $('#view').innerHTML = `<div class="view${leise ? ' still' : ''}">${v()}</div>`;
  const nav = ['inventur', 'einkauf', 'mieten', 'werte'].includes(VIEW) ? 'mehr' : VIEW === 'projekte' ? 'planung' : VIEW;
  $$('#unten [data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === nav));
  $$('#seite [data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === VIEW));
  const iS = $('#ichS'); if (iS) iS.innerHTML = S.me ? `<i>${esc(S.me.trim()[0].toUpperCase())}</i><b>${esc(S.me)}</b>` : 'Wer bist du?';
  $('#ich').innerHTML = S.me ? `<i>${esc(S.me.trim()[0].toUpperCase())}</i>` : 'Wer bist du?';
  $$('[data-zahl]').forEach(el => { if (leise || document.hidden) { el.textContent = el.dataset.zahl; return; } const z = +el.dataset.zahl; let n = 0; const st = Math.max(1, Math.ceil(z / 14)); const t = setInterval(() => { n = Math.min(z, n + st); el.textContent = n; if (n >= z) clearInterval(t); }, 28); });
}
function geh(v, still) { VIEW = v; if (!still) history.replaceState(null, '', '#/' + v); zeichne(); window.scrollTo(0, 0); }

/* ---------- Blätter ---------- */
function bGeraet(id, ersetzen) {
  const i = BY[id]; if (!i) return ersetzen ? null : toast('Dieses Gerät gibt es nicht mehr');
  history.replaceState(null, '', '#/g/' + id);
  const offM = S.mel.filter(m => !m.zu && m.itemId === id), offO = S.out.filter(o => !o.zu && o.itemId === id);
  const hist = [...S.out.filter(o => o.itemId === id).map(o => ({ ts: new Date(o.von + 'T12:00').getTime(), h: `<li class="pr"><div><b>${esc(o.pr || 'Ohne Projektangabe')}</b>${o.q > 1 ? ' · ' + o.q + ' Stück' : ''}<small>${tag(o.von)} bis ${o.zu ? tag(isoTag(o.zu)) : o.von > heute() ? (o.bis ? tag(o.bis) : 'offen') + ', geplant' : 'heute, noch unterwegs'}${o.wer ? ' · ' + esc(o.wer) : ''}</small></div></li>` })),
    ...S.ev.filter(e => e.itemId === id && !['raus', 'rein'].includes(e.art)).map(e => ({ ts: e.ts, h: `<li class="${{ defekt: 'warn', fehlt: 'bad', ok: 'ok' }[e.art] || ''}"><div>${esc(e.txt)}<small>${tag(isoTag(e.ts))}${e.wer ? ' · ' + esc(e.wer) : ''}</small></div></li>` }))].sort((a, b) => b.ts - a.ts);
  blatt(i.n, `${bild(i).replace('class="bild', 'class="bild geraet-bild')}
    <div class="stand"><span>${standZeile(i)}</span>${i.q > 1 ? `<span class="num">${i.frei} von ${i.q} frei</span>` : ''}<span style="color:var(--mute)">${KAT[i.k] || ''}</span></div>
    ${i.bs ? `<p class="notiz" style="margin:0 0 6px">Beispielbild. Das genaue Modell ist nicht bestätigt, ein eigenes Foto ersetzt es.</p>` : ''}
    ${i.frage ? `<div class="hinweis"><p>${esc(i.frage)}</p></div>` : ''}
    ${offO.map(o => `<div class="hinweis rent"><p><b>${o.von > heute() ? 'Geplant: ' : ''}${esc(o.pr || 'Unterwegs ohne Projektangabe')}</b><br>${o.q > 1 ? o.q + ' Stück · ' : ''}${o.von > heute() ? 'ab' : 'seit'} ${tag(o.von)}${o.bis ? ' · zurück bis ' + tag(o.bis) : ''}${o.wer ? ' · ' + esc(o.wer) : ''}</p><button class="kn" data-a="${o.von > heute() ? 'absagen' : 'imlager'}" data-id="${o.id}">${o.von > heute() ? 'Absagen' : 'Zurück'}</button></div>`).join('')}
    ${offM.map(m => `<div class="hinweis ${m.art === 'fehlt' ? 'bad' : ''}"><p><b>${m.art === 'fehlt' ? 'Fehlt' : 'Defekt'}${m.q > 1 ? ' · ' + m.q + ' Stück' : ''}</b><br>${esc(m.note || 'ohne Beschreibung')}${m.foto && (FOTO.get(m.foto) || (fotoHolen(m.foto), '')) ? `<img src="${FOTO.get(m.foto)}" alt="Foto zur Meldung" style="margin-top:8px;border-radius:3px;max-height:160px">` : ''}</p><button class="kn" data-a="erl" data-id="${m.id}" data-v="${m.art === 'fehlt' ? 'gefunden' : 'repariert'}">${m.art === 'fehlt' ? 'Gefunden' : 'Repariert'}</button></div>`).join('')}
    <div class="vier">
      ${offO.some(o => o.von <= heute()) ? `<button class="kn haupt gross" data-a="imlager" data-id="${offO.find(o => o.von <= heute()).id}">${IC.rein} Zurück</button>` : `<button class="kn haupt gross" data-a="mit" data-id="${id}" ${i.frei ? '' : 'disabled style="opacity:.4"'}>${IC.raus} Mitnehmen</button>`}
      ${i.z === 'neu' ? `<button class="kn gross" data-a="pruefOk" data-id="${id}">${IC.hak} Ist da</button>` : `<button class="kn gross" data-a="bearb" data-id="${id}">Bearbeiten</button>`}
      <button class="kn gross warn" data-a="melden" data-id="${id}" data-v="defekt">Defekt</button>
      <button class="kn gross bad" data-a="melden" data-id="${id}" data-v="fehlt">Fehlt</button>
    </div>
    <div class="fakten">
      <div><span class="k">Menge</span><span class="num">${i.q}</span></div>
      ${i.m ? `<div><span class="k">Modell</span><span>${esc(i.m)}</span></div>` : ''}
      ${i.zust ? `<div><span class="k">Zustand</span><span>${ZU_L[i.zust]}${i.mangel ? '<br><span style="color:var(--warn)">' + esc(i.mangel) + '</span>' : ''}</span></div>` : ''}
      ${i.nutz ? `<div><span class="k">Einsatz</span><span>${NUTZ_L[i.nutz]}</span></div>` : ''}
      ${i.eig ? `<div><span class="k">Gehört</span><span>${esc(i.eig)}</span></div>` : ''}
      <div><span class="k">Standort</span><span>${i.ort ? esc(i.ort) : '<span style="color:var(--mute)">nicht eingetragen</span>'}</span></div>
      ${i.notiz ? `<div><span class="k">Notiz</span><span>${esc(i.notiz)}</span></div>` : ''}
      <div><span class="k">Seriennummer</span><span>${i.sn ? esc(i.sn) : '<span style="color:var(--mute)">fehlt noch</span>'}</span></div>
      <div><span class="k">Geprüft</span><span>${i.z === 'neu' ? '<span style="color:var(--mute)">noch nie am Regal</span>' : i.lc ? tag(i.lc) : 'ja'}</span></div>
      ${istAdmin() ? (() => { const w = S.werte[id] || {}; return `<div><span class="k">Neupreis</span><span>${w.p ? eurc(w.p) + (i.q > 1 ? ' pro Stück · ' + eurc(w.p * i.q) : '') + `<br><span style="color:var(--mute);font-size:13px">${esc(WART[w.art] || '')}${w.quelle ? ' · ' + esc(w.quelle) : ''}</span>` : '<span style="color:var(--warn)">fehlt noch</span>'} <button class="kn leise" style="min-height:34px;padding:0 10px;margin-top:4px" data-a="wertBearb" data-id="${id}">Ändern</button></span></div>`; })() : ''}
    </div>
    <h2 style="font-size:18px;margin-top:22px">Verlauf</h2>
    ${hist.length ? `<ul class="verlauf">${hist.map(x => x.h).join('')}</ul>` : '<p class="leer">Noch auf keinem Projekt gewesen.</p>'}`,
    i.z === 'neu' ? `<button class="kn" data-a="bearb" data-id="${id}">Bearbeiten</button>` : '', ersetzen);
  AKTIV = { f: () => bGeraet(id, true) };
}

let CO = null;
function bMit(vorId, pr, behalten) {
  if (!brauchtName(() => bMit(vorId, pr, behalten))) return;
  if (!behalten || !CO) CO = { pr: pr || '', von: heute(), bis: '', sel: {}, q: '' };
  CO.q = '';
  if (vorId && BY[vorId] && BY[vorId].frei) CO.sel[vorId] = 1;
  const alte = [...new Set(S.out.map(o => o.pr).filter(Boolean))].reverse();
  blatt('Mitnehmen', `<datalist id="prs">${alte.map(p => `<option value="${esc(p)}">`).join('')}</datalist>
    <label class="feld">Projekt<input id="coPr" list="prs" placeholder="z. B. DB ICON Folge 4" value="${esc(CO.pr)}" autocomplete="off"></label>
    <div class="zwei-sp"><label class="feld">Ab<input id="coVon" type="date" min="${heute()}" value="${CO.von}"></label><label class="feld">Zurück am<input id="coBis" type="date" min="${heute()}" value="${CO.bis}"></label></div>
    <p class="tipp" style="margin-top:14px">Vorschlag für</p><div class="dazu">${setsAlle().map(x => `<button data-a="coSet" data-id="${x.id}" style="padding:0 14px">${esc(x.n)}</button>`).join('')}${Object.keys(VORLAGE).map(v => `<button data-a="coVorlage" data-v="${v}" style="padding:0 14px">${v}</button>`).join('')}</div>
    <p style="margin:12px 0 0"><button class="kn voll" data-a="coScan">${IC.scan} Codes scannen</button></p>
    <div id="coLuecken"></div><div id="coDazu"></div>
    <div class="suche" style="margin-top:14px">${IC.lupe}<input id="coQ" type="search" placeholder="Gerät suchen" autocomplete="off" aria-label="Gerät suchen"></div>
    <div id="coListe"></div>`,
    `<button class="kn haupt gross" id="coOk" data-a="coOk">Mitnehmen</button>`);
  coZeichne(); AKTIV = { f: coZeichne, sicher: true };
}
function coZeichne() {
  const l = leib(); if (!l || !CO) return;
  const fr = i => freiIn(i, CO.von, CO.bis);
  for (const id of Object.keys(CO.sel)) { const f = BY[id] ? fr(BY[id]) : 0; if (f <= 0) delete CO.sel[id]; else if (CO.sel[id] > f) CO.sel[id] = f; }
  const frei = IT.filter(i => i.q - i.def - i.fehlt > 0);
  const liste = (CO.q ? suche(CO.q, frei) : [...frei].sort((a, b) => (!!CO.sel[b.id] - !!CO.sel[a.id]) || Object.keys(KAT).indexOf(a.k) - Object.keys(KAT).indexOf(b.k) || a.n.localeCompare(b.n))).slice(0, 60);
  $('#coListe', l).innerHTML = liste.map(i => `<button class="pick" data-a="coPick" data-id="${i.id}" aria-pressed="${!!CO.sel[i.id]}" ${fr(i) > 0 ? '' : 'disabled'}>${bild(i)}<div style="min-width:0"><b>${esc(i.n)}</b><small>${fr(i) <= 0 ? 'Belegt: ' + esc(konflikt(i, CO.von, CO.bis)) : CO.sel[i.id] && i.q > 1 ? CO.sel[i.id] + ' von ' + fr(i) + ' · nochmal tippen für mehr' : i.mangel ? '<span style="color:var(--warn)">Achtung: ' + esc(i.mangel) + '</span>' : i.q > 1 ? fr(i) + ' frei' : KAT[i.k]}</small></div><span class="hak">${IC.hak}</span></button>`).join('') || '<p class="leer">Nichts frei.</p>';
  const dz = passtDazu(CO.sel, fr);
  if (typeof DENKEN !== 'undefined') { const hw = DENKEN.pruefe(CO.sel, denkBestand(CO.von, CO.bis || CO.von), { von: CO.von, bis: CO.bis || CO.von, tage: CO.bis ? Math.round((new Date(CO.bis) - new Date(CO.von)) / 864e5) + 1 : 1 }).filter(h => h.schwer !== 'hinweis');
    const el = $('#coLuecken', l); if (el) el.innerHTML = hw.map(h => `<div class="luecke ${h.schwer}"><span>${esc(h.text)}${h.add ? `<small>${h.add.q > 1 ? h.add.q + '× ' : ''}${esc(h.add.n)}</small>` : ''}</span>${h.add ? `<button class="kn" data-a="coLuecke" data-id="${h.add.id}" data-v="${h.add.q}">+ dazu</button>` : ''}</div>`).join(''); }
  $('#coDazu', l).innerHTML = dz.length ? `<p class="tipp" style="margin-top:14px">Passt dazu</p><div class="dazu">${dz.map(i => `<button data-a="coPick" data-id="${i.id}">${bild(i)}${esc(i.n)}</button>`).join('')}</div>` : '';
  const n = Object.values(CO.sel).reduce((s, x) => s + x, 0);
  $('#coOk').textContent = n ? `${n} ${n === 1 ? 'Teil' : 'Teile'} ${CO.von > heute() ? 'reservieren' : 'mitnehmen'}` : 'Geräte antippen';
  $('#coOk').disabled = !n; $('#coOk').style.opacity = n ? 1 : .4;
}

/* ---------- Packen mit einem Satz (Stufe 2, Variante A) und Abhaken am Regal (aus Variante C) ----------
   Ein Satz wie „Interview morgen für DB ICON Folge 5, zwei Kameras, draußen“ wird vom Denkmodul (js/denken.js)
   verstanden, daraus entsteht eine Liste aus dem echten, an dem Tag freien Bestand mit Begründung je Teil.
   Die Prüfung meldet Lücken (Akkus, Adapter, Stative …) mit einem Tipp zum Ergänzen. Gebucht wird erst auf Knopfdruck;
   danach wird am Regal Teil für Teil abgehakt (Feld pk an der Buchung, für alle sichtbar). */
let PK = null;
const SATZ_KEY = 'mfinv.saetze';
const saetze = () => { try { return JSON.parse(localStorage.getItem(SATZ_KEY) || '[]'); } catch (e) { return []; } };
const projektListe = () => [...new Set([...S.out].sort((a, b) => (b.von || '').localeCompare(a.von || '')).map(o => o.pr).concat(S.miet.map(m => m.pr)).filter(Boolean))];
function denkBestand(von, bis) {
  return { items: IT.map(i => ({ id: i.id, n: i.n, m: i.m, k: i.k, q: i.q })), frei: (i, v, b) => BY[i.id] ? freiIn(BY[i.id], v || heute(), b || v || heute()) : 0, verlauf: S.out, miet: S.mk };
}
const ART_W = { interview: 'Interview', podcast: 'Podcast', event: 'Event', social: 'Social', image: 'Imagefilm', drohne: 'Drohne' };
const datumLang = iso => { const d = new Date(iso + 'T12:00'); return ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d.getDay()] + ' ' + tag(iso); };
function erkanntZeile(c) {
  if (!c || !c.satz) return '';
  const t = c.erkannt.map(([w, k]) => k === 'datum' ? (c.von === heute() ? 'heute' : datumLang(c.von)) : w);
  return t.length ? `<div class="erk">${t.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : '<div class="erk leer">Noch nichts erkannt. Drehart, Tag, Kameras oder Ort helfen.</div>';
}
function bPacken(satz) {
  if (!brauchtName(() => bPacken(satz))) return;
  if (typeof DENKEN === 'undefined') return bMit();
  PK = { schritt: 1, satz: satz || '' };
  PK.c = PK.satz ? DENKEN.verstehe(PK.satz, heute(), projektListe()) : null;
  const zuletzt = saetze().slice(0, 4);
  blatt('Packen', `<p class="tipp" style="margin:0 0 10px;font-size:15px">Was steht an? Ein Satz reicht. Tippen oder über das Mikro der Tastatur diktieren.</p>
    <label class="satzfeld"><textarea id="pkSatz" rows="3" placeholder="z. B. Interview morgen für DB ICON Folge 5, zwei Kameras, draußen" autocomplete="off" enterkeyhint="go">${esc(PK.satz)}</textarea></label>
    <div id="pkErk">${erkanntZeile(PK.c)}</div>
    ${zuletzt.length ? `<h2 style="font-size:16px;margin-top:22px">Zuletzt</h2><div class="zuletzt">${zuletzt.map(x => `<button data-a="pkSatz" data-v="${esc(x)}"><span>${esc(x)}</span>›</button>`).join('')}</div>` : `<h2 style="font-size:16px;margin-top:22px">Zum Beispiel</h2><div class="zuletzt">${['Podcast am Freitag, drei Personen', 'Event 3.12., zwei Drehtage, Kunde schaut zu', 'Social Reel heute, nur iPhone'].map(x => `<button data-a="pkSatz" data-v="${esc(x)}"><span>${esc(x)}</span>›</button>`).join('')}</div>`}
    <p style="margin-top:18px"><button class="kn leise voll" data-a="pkSelbst">Ohne Satz, selbst auswählen</button></p>`,
    `<button class="kn haupt gross" data-a="pkMachen" id="pkMachen">Packliste machen</button>`);
  setTimeout(() => { const f = $('#pkSatz'); if (f && !PK.satz && matchMedia('(pointer:fine)').matches) f.focus(); }, 350);
}
function pkMachen() {
  const s = (($('#pkSatz') || {}).value || PK.satz || '').trim();
  if (!s) { $('#pkSatz').focus(); return toast('Ein Satz reicht, zum Beispiel „Interview morgen“'); }
  PK.satz = s; PK.c = DENKEN.verstehe(s, heute(), projektListe());
  const v = DENKEN.vorschlag(PK.c, denkBestand(PK.c.von, PK.c.bis));
  PK.v = v; PK.sel = {}; PK.optAn = {};
  for (const z of v.zeilen) if (!z.opt) PK.sel[z.id] = (PK.sel[z.id] || 0) + z.q;
  PK.pr = PK.c.pr || ''; PK.von = PK.c.von; PK.bis = PK.c.bis; PK.schritt = 2;
  try { localStorage.setItem(SATZ_KEY, JSON.stringify([s, ...saetze().filter(x => x !== s)].slice(0, 12))); } catch (e) {}
  pkZeichne(true);
}
function pkZeichne(neu) {
  if (!PK || PK.schritt !== 2) return;
  const c = PK.c, B = denkBestand(PK.von, PK.bis), fr = i => freiIn(i, PK.von, PK.bis);
  for (const id of Object.keys(PK.sel)) { const i = BY[id]; const f = i ? fr(i) : 0; if (f <= 0) delete PK.sel[id]; else if (PK.sel[id] > f) PK.sel[id] = f; }
  const hinw = DENKEN.pruefe(PK.sel, B, { ...c, von: PK.von, bis: PK.bis });
  const harte = hinw.filter(h => h.schwer !== 'hinweis'), n = Object.values(PK.sel).reduce((s, x) => s + x, 0);
  const rollen = [], nach = {};
  for (const z of PK.v.zeilen) { if (!nach[z.rolle]) { nach[z.rolle] = []; rollen.push(z.rolle); } nach[z.rolle].push(z); }
  const extra = Object.keys(PK.sel).filter(id => !PK.v.zeilen.some(z => z.id === id));
  if (extra.length) { rollen.push('Dazu'); nach.Dazu = extra.map(id => ({ rolle: 'Dazu', id, q: PK.sel[id], grund: 'selbst hinzugefügt' })); }
  const zeile = z => { const i = BY[z.id]; if (!i) return ''; const q = PK.sel[z.id] || 0, an = q > 0, f = fr(i);
    return `<div class="pz${an ? '' : ' aus'}">${bild(i)}<div class="t"><b>${esc(i.n)}</b><small>${esc(z.grund)}${z.quelle ? ' · ' + esc(z.quelle.join(', ')) : ''}${i.mangel ? ` · <span style="color:var(--warn)">${esc(i.mangel)}</span>` : ''}</small></div>
      ${an ? `<div class="pq">${i.q > 1 && f > 1 ? `<button data-a="pkQ" data-id="${i.id}" data-v="-1" aria-label="weniger">−</button><span class="num">${q}</span><button data-a="pkQ" data-id="${i.id}" data-v="1" aria-label="mehr" ${q >= f ? 'disabled' : ''}>+</button>` : ''}<button data-a="pkWeg" data-id="${i.id}" aria-label="${esc(i.n)} entfernen" class="x">✕</button></div>`
        : `<button class="plus" data-a="pkDazu" data-id="${i.id}" aria-label="${esc(i.n)} dazunehmen">+</button>`}</div>`; };
  const kopf = `<div class="pk-kopf"><label class="feld" style="margin:0">Projekt<input id="pkPr" list="prs2" value="${esc(PK.pr)}" placeholder="Für welches Projekt?" autocomplete="off"></label><datalist id="prs2">${projektListe().slice(0, 30).map(p => `<option value="${esc(p)}">`).join('')}</datalist>
    <div class="zwei-sp"><label class="feld">Ab<input id="pkVon" type="date" min="${heute()}" value="${PK.von}"></label><label class="feld">Zurück am<input id="pkBis" type="date" min="${PK.von}" value="${PK.bis}"></label></div>
    <p class="tipp" style="margin:6px 0 0">${esc([ART_W[c.art] || '', c.kameras ? c.kameras + (c.kameras > 1 ? ' Kameras' : ' Kamera') : '', c.draussen ? 'draußen' : '', c.nacht ? 'abends' : '', c.monitor ? 'Kunde schaut zu' : '', c.allein ? 'kompakt' : ''].filter(Boolean).join(' · '))} · <button data-a="pkZurueck">Satz ändern</button></p></div>`;
  const ampel = harte.length ? `<div class="ampel w"><b>${harte.length} ${harte.length === 1 ? 'Lücke' : 'Lücken'}</b><span>${n} Teile ausgewählt</span></div>${harte.map(h => `<div class="luecke ${h.schwer}"><span>${esc(h.text)}${h.add ? `<small>${h.add.q > 1 ? h.add.q + '× ' : ''}${esc(h.add.n)}</small>` : h.kein ? '<small>nichts Passendes frei</small>' : ''}</span>${h.add ? `<button class="kn" data-a="pkLuecke" data-id="${h.add.id}" data-v="${h.add.q}">+ dazu</button>` : ''}</div>`).join('')}`
    : `<div class="ampel"><b>${IC.hak} Vollständig</b><span>${n} Teile, nichts Wichtiges fehlt.</span></div>`;
  const tipps = hinw.filter(h => h.schwer === 'hinweis').map(h => `<p class="tipp" style="margin:8px 0 0">${esc(h.text)}</p>`).join('');
  const fehlt = PK.v.fehlt.length ? `<h2 style="font-size:16px">Nicht frei</h2>${PK.v.fehlt.map(f => `<div class="luecke mittel"><span>${f.n > 1 ? f.n + '× ' : ''}${esc(f.was)}<small>${esc(f.grund)}${f.belegt ? ' · am Drehtag belegt' : ' · nicht im Bestand'}${f.miete ? ' · mieten ab ' + eur(f.miete.miete) + ' am Tag' : ''}</small></span>${f.miete ? `<button class="kn" data-a="mietNeu" data-id="${f.miete.id}" data-v="${esc(PK.pr)}">Miete</button>` : ''}</div>`).join('')}` : '';
  const html = kopf + ampel + tipps + rollen.map(r => `<h2 style="font-size:16px">${esc(r)} <small>${nach[r].filter(z => PK.sel[z.id]).reduce((s, z) => s + (PK.sel[z.id] || 0), 0) || ''}</small></h2><div class="pliste2">${nach[r].map(zeile).join('')}</div>`).join('') + fehlt +
    `<p style="margin-top:16px"><button class="kn leise voll" data-a="pkSuche">${IC.plus} Weiteres Gerät dazunehmen</button></p>`;
  const fuss = `<button class="kn haupt gross" data-a="pkOk" ${n ? '' : 'disabled'}>${n ? `${n} ${n === 1 ? 'Teil' : 'Teile'} ${PK.von > heute() ? 'reservieren' : 'mitnehmen'}` : 'Nichts ausgewählt'}</button>`;
  const titel = PK.pr || 'Packliste';
  if (neu || !$('.schleier:not([data-weg]) #pkVon')) blatt(titel, html, fuss); else blatt(titel, html, fuss, true);
  AKTIV = { f: () => { const f = document.activeElement; if (!(f && /^(INPUT|TEXTAREA)$/.test(f.tagName))) pkZeichne(); } };
}
function pkLesen() { const p = $('#pkPr'), v = $('#pkVon'), b = $('#pkBis'); if (p) PK.pr = p.value.trim(); if (v && v.value) PK.von = v.value; if (b) PK.bis = b.value && b.value >= PK.von ? b.value : PK.von; }
function bPkSuche() {
  pkLesen(); const merk = { ...PK };
  blatt('Dazunehmen', `<div class="suche">${IC.lupe}<input id="pkQ" type="search" placeholder="Gerät suchen" autocomplete="off" aria-label="Gerät suchen"></div><div id="pkL"></div>`, `<button class="kn haupt gross" data-a="pkFertigSuche">Zurück zur Liste</button>`);
  PK = merk; PK.suche = ''; pkSucheZeichne(); setTimeout(() => { const f = $('#pkQ'); f && f.focus(); }, 300);
}
function pkSucheZeichne() {
  const l = leib(); if (!l || !PK) return; const fr = i => freiIn(i, PK.von, PK.bis);
  const liste = (PK.suche ? suche(PK.suche, IT) : IT.filter(i => PK.sel[i.id])).slice(0, 50);
  $('#pkL', l).innerHTML = liste.map(i => `<button class="pick" data-a="pkToggle" data-id="${i.id}" aria-pressed="${!!PK.sel[i.id]}" ${fr(i) > 0 ? '' : 'disabled'}>${bild(i)}<div style="min-width:0"><b>${esc(i.n)}</b><small>${fr(i) <= 0 ? 'Belegt: ' + esc(konflikt(i, PK.von, PK.bis)) : PK.sel[i.id] ? PK.sel[i.id] + ' von ' + fr(i) : (i.q > 1 ? fr(i) + ' frei' : KAT[i.k])}</small></div><span class="hak">${IC.hak}</span></button>`).join('') || `<p class="leer">${PK.suche ? 'Nichts gefunden.' : 'Tippe oben, was dazu soll.'}</p>`;
}
function pkBuchen() {
  pkLesen();
  if (!PK.pr) { $('#pkPr').focus(); return toast('Für welches Projekt?'); }
  const n = Object.values(PK.sel).reduce((s, x) => s + x, 0); if (!n) return;
  const vorher = new Set(S.out.map(o => o.id));
  nimm(PK.sel, PK.pr, S.me, PK.von, PK.bis);
  const neu = S.out.filter(o => !vorher.has(o.id)); for (const o of neu) o.satz = PK.satz;
  for (const f of PK.v.fehlt) if (f.belegt) { const i = IT.find(x => x.n === f.was); if (i) S.ev.push({ id: uid(), ts: Date.now(), wer: S.me, itemId: i.id, art: 'engpass', txt: `${f.n > 1 ? f.n + ' Stück ' : ''}gebraucht, aber belegt`, pr: PK.pr, von: PK.von, bis: PK.bis }); }
  const pr = PK.pr, spaeter = PK.von > heute(); PK = null; zuBlatt(true);
  fertig(`${n} ${n === 1 ? 'Teil' : 'Teile'} ${spaeter ? 'für' : 'auf'} ${pr} ${spaeter ? 'reserviert' : 'gebucht'}`);
  bEinpacken(pr);
}

/* Abhaken am Regal: offene Buchungen eines Projekts nach Standort, Haken an der Buchung (pk) */
function packOffen(pr) { return S.out.filter(o => !o.zu && o.pr === pr && BY[o.itemId]); }
function bEinpacken(pr, ersetzen) {
  const ls = packOffen(pr); if (!ls.length) return ersetzen ? null : toast('Für dieses Projekt ist nichts gebucht');
  const n = ls.reduce((s, o) => s + o.q, 0), ja = ls.filter(o => o.pk).reduce((s, o) => s + o.q, 0);
  const gr = {}; for (const o of ls) { const i = BY[o.itemId]; const ort = i.ort || 'Ohne festen Platz'; (gr[ort] = gr[ort] || []).push(o); }
  const orte = Object.keys(gr).sort((a, b) => (a === 'Ohne festen Platz') - (b === 'Ohne festen Platz') || a.localeCompare(b));
  const von = ls.map(o => o.von).sort()[0];
  blatt('Einpacken', `<p class="tipp" style="margin:0 0 6px;display:flex;justify-content:space-between"><span><b style="color:var(--ink)">${esc(pr)}</b> · ab ${esc(von === heute() ? 'heute' : datumLang(von))}</span><span class="num">${ja} von ${n}</span></p>
    <div class="bahn2"><i style="width:${n ? ja / n * 100 : 0}%"></i></div>
    <p class="tipp" style="margin:8px 0 4px">Am Regal antippen, was im Koffer ist. Sortiert nach Standort, alle sehen den Stand.</p>
    ${orte.map(ort => `<h2 style="font-size:15px">${esc(ort)} <small>${gr[ort].filter(o => o.pk).length}/${gr[ort].length}</small></h2>${gr[ort].map(o => { const i = BY[o.itemId]; return `<button class="hk2${o.pk ? ' ja' : ''}" data-a="pkHaken" data-id="${o.id}" aria-pressed="${!!o.pk}"><span class="kr">${o.pk ? IC.hak : ''}</span>${bild(i)}<span class="t"><b>${o.q > 1 ? o.q + '× ' : ''}${esc(i.n)}</b><small>${o.pk && o.pkWer ? 'eingepackt von ' + esc(o.pkWer) : esc(KAT[i.k] || '')}</small></span></button>`; }).join('')}`).join('')}
    <p class="tipp" style="margin-top:14px">${DENKEN ? esc((DENKEN.pruefe(Object.fromEntries(ls.map(o => [o.itemId, o.q])), denkBestand(von, von), { tage: 1 }).find(h => h.karten) || {}).text || '') : ''}</p>`,
    `<button class="kn" data-a="projekt" data-v="${esc(pr)}">Projekt</button><button class="kn haupt gross" data-a="pkAlles" data-v="${esc(pr)}">${ja >= n ? 'Alles drin' : 'Fertig gepackt'}</button>`, ersetzen);
  AKTIV = { f: () => bEinpacken(pr, true), sicher: true };
}

function bProjekt(p, ersetzen) {
  const ls = S.out.filter(o => o.pr === p && BY[o.itemId]), off = ls.filter(o => !o.zu);
  const alt = ersetzen ? RU : {}; RU = {}; off.forEach(o => RU[o.id] = alt[o.id] || 'da');
  const mi = S.miet.filter(m => m.pr && m.pr === p);
  blatt(p || 'Ohne Angabe', `${off.length ? `<p style="margin:0 0 12px"><button class="kn voll" data-a="ruScan" data-v="${esc(p)}">${IC.scan} Rückgabe scannen</button></p><h2 style="font-size:18px">Zurückgeben <small>${off.length} offen</small></h2>${off.map(o => { const i = BY[o.itemId]; return `<div class="pick" style="grid-template-columns:44px minmax(0,1fr)">${bild(i)}<div style="min-width:0"><b>${esc(i.n)}</b><small>${o.q > 1 ? o.q + ' Stück · ' : ''}seit ${tag(o.von)}${o.bis ? ' · bis ' + tag(o.bis) : ''}${o.wer ? ' · ' + esc(o.wer) : ''}</small></div><div class="wahl" style="grid-column:1/-1;margin-top:0">${[['da', 'Zurück'], ['defekt', 'Defekt'], ['fehlt', 'Fehlt'], ['bleibt', 'Bleibt']].map(([k, lb]) => `<button data-a="ru" data-id="${o.id}" data-v="${k}" aria-pressed="${k === RU[o.id]}">${lb}</button>`).join('')}</div></div>`; }).join('')}` : ''}
    ${off.length ? `<p style="margin:14px 0 0"><button class="kn voll" data-a="einpacken" data-v="${esc(p)}">${IC.hak} Einpacken und abhaken <span class="num" style="opacity:.7">${off.filter(o => o.pk).reduce((s, o) => s + o.q, 0)}/${off.reduce((s, o) => s + o.q, 0)}</span></button></p>` : ''}
    ${ls.some(o => o.zu) ? `<h2 style="font-size:18px;margin-top:24px">War dabei</h2>${ls.filter(o => o.zu).map(o => { const i = BY[o.itemId]; return `<button class="pick" style="grid-template-columns:44px minmax(0,1fr)" data-a="geraet" data-id="${i.id}">${bild(i)}<div style="min-width:0"><b>${esc(i.n)}</b><small>${o.q > 1 ? o.q + ' Stück · ' : ''}${tag(o.von)} bis ${tag(isoTag(o.zu))}${o.wer ? ' · ' + esc(o.wer) : ''}</small></div></button>`; }).join('')}` : ''}
    ${p ? `<h2 style="font-size:18px;margin-top:24px">Gemietet <small>${mi.length ? mi.length + ' · ' + eur(mi.reduce((s, m) => s + mietPreis(m), 0)) : ''}</small></h2>${mi.map(m => { const k = mietKat().find(x => x.id === m.g) || {}; return `<div class="pick" style="grid-template-columns:minmax(0,1fr) auto"><div style="min-width:0"><b>${esc(k.n || 'Gerät')}</b><small>${tag(m.d)} · ${m.t} ${m.t === 1 ? 'Tag' : 'Tage'}${m.v ? ' · ' + esc(m.v) : ''}</small></div><span class="num" style="font-size:14px">${eur(mietPreis(m))}</span></div>`; }).join('') || '<p class="leer" style="padding:6px 0">Nichts gemietet eingetragen.</p>'}<p style="margin-top:10px"><button class="kn" data-a="mietNeu" data-v="${esc(p)}">${IC.euro} Miete eintragen</button></p>` : ''}`,
    off.length ? `<button class="kn" data-a="mit" data-v="${esc(p)}">Mehr mitnehmen</button><button class="kn haupt gross" data-a="ruOk" data-v="${esc(p)}">Buchen</button>` : `<button class="kn haupt" data-a="mit" data-v="${esc(p)}">Wieder mitnehmen</button>`, ersetzen);
  AKTIV = { f: () => bProjekt(p, true) };
}
let RU = {};
let ME = null;
function bMelden(id, art) {
  if (!brauchtName(() => bMelden(id, art))) return;
  ME = { id: id || '', art: art || (id && offeneFehlt(id).length ? 'gefunden' : 'defekt'), gewaehlt: !!art, q: 1, foto: '', suche: '' };
  if (ME.art === 'gefunden') ME.q = offeneFehlt(id).reduce((s, m) => s + m.q, 0) || 1;
  blatt('Melden', '<div id="meIn"></div>', `<button class="kn haupt gross" data-a="meOk" id="meOk">Melden</button>`);
  meZeichne();
}
const offeneFehlt = id => S.mel.filter(m => !m.zu && m.art === 'fehlt' && m.itemId === id);
function meZeichne() {
  const l = leib(); if (!l || !ME) return; const i = BY[ME.id];
  if (i && ME.art === 'gefunden') {
    const of = offeneFehlt(i.id), orte = [...new Set([i.ort, ...IT.map(x => x.ort)].filter(Boolean))];
    $('#meIn', l).innerHTML = `<div class="pick" style="border-bottom:0">${bild(i)}<div style="min-width:0"><b>${esc(i.n)}</b><small>${KAT[i.k]}${i.ort ? ' · Platz: ' + esc(i.ort) : ''}</small></div><button class="kn leise" data-a="meAnders">Anderes</button></div>
      <div class="wahl"><button data-a="meArt" data-v="defekt" aria-pressed="false">Defekt</button><button data-a="meArt" data-v="fehlt" aria-pressed="false">Fehlt</button><button data-a="meArt" data-v="gefunden" aria-pressed="true">Gefunden</button></div>
      ${of.length ? `<p class="tipp" style="margin-top:12px">${of.map(m => `Als fehlend gemeldet am ${tag(isoTag(m.ts))}${m.q > 1 ? ', ' + m.q + ' Stück' : ''}${m.note ? ': ' + esc(m.note.replace(/\.$/, '')) : ''}`).join('; ')}. Wird damit erledigt.</p>` : ''}
      ${of.some(m => m.q > 1) ? `<label class="feld">Wie viele sind wieder da?</label><div class="zaehler"><button data-a="meQ" data-v="-1" aria-label="weniger">−</button><span class="num">${ME.q}</span><button data-a="meQ" data-v="1" aria-label="mehr">+</button></div>` : ''}
      <datalist id="orte2">${orte.map(o => `<option value="${esc(o)}">`).join('')}</datalist>
      <label class="feld">Wo lag es?<input id="meOrt" list="orte2" value="${esc(ME.ort != null ? ME.ort : '')}" placeholder="z. B. Tontasche, Regal 2, Auto" autocomplete="off"></label>
      <div class="dazu" style="margin-top:8px">${orte.slice(0, 6).map(o => `<button data-a="meOrtWahl" data-v="${esc(o)}" style="padding:0 12px">${esc(o)}</button>`).join('')}</div>
      <label class="feld" style="margin-top:6px"><input type="checkbox" id="meOrtNeu" ${ME.ortNeu === false ? '' : 'checked'} style="width:auto;min-height:0;display:inline;margin:0 8px 0 0;vertical-align:-2px">Ab jetzt ist das sein fester Platz</label>
      <label class="feld">Notiz<textarea id="meNote" placeholder="optional, z. B. lag im Koffer vom Red-Bull-Dreh">${esc(ME.note || '')}</textarea></label>`;
    $('#meOk').style.display = ''; $('#meOk').textContent = 'Als gefunden eintragen';
    return;
  }
  if ($('#meOk')) $('#meOk').textContent = 'Melden';
  $('#meIn', l).innerHTML = i ? `<div class="pick" style="border-bottom:0">${bild(i)}<div style="min-width:0"><b>${esc(i.n)}</b><small>${KAT[i.k]}</small></div><button class="kn leise" data-a="meAnders">Anderes</button></div>
    <div class="wahl"><button data-a="meArt" data-v="defekt" aria-pressed="${ME.art === 'defekt'}">Defekt</button><button data-a="meArt" data-v="fehlt" aria-pressed="${ME.art === 'fehlt'}">Fehlt</button><button data-a="meArt" data-v="gefunden" aria-pressed="false">Gefunden</button></div>
    ${i.q > 1 ? `<label class="feld">Wie viele von ${i.q}?</label><div class="zaehler"><button data-a="meQ" data-v="-1" aria-label="weniger">−</button><span class="num">${ME.q}</span><button data-a="meQ" data-v="1" aria-label="mehr">+</button></div>` : ''}
    <label class="feld">${ME.art === 'fehlt' ? 'Wo zuletzt gesehen?' : 'Was ist kaputt?'}<textarea id="meNote" placeholder="${ME.art === 'fehlt' ? 'z. B. nach dem Dreh am Freitag nicht mehr im Koffer' : 'z. B. Lüfter läuft nicht mehr an'}">${esc(ME.note || '')}</textarea></label>
    <div class="fotofeld">${ME.foto ? `<div class="bild foto"><img src="${ME.foto}" alt=""></div>` : ''}<button class="kn" data-a="meFoto">${IC.foto} ${ME.foto ? 'Anderes Foto' : 'Foto dazu'}</button></div>`
    : `<div class="suche">${IC.lupe}<input id="meQ" type="search" placeholder="Welches Gerät?" autocomplete="off" value="${esc(ME.suche)}" aria-label="Gerät suchen"></div><div id="meListe">${suche(ME.suche, IT).slice(0, 40).map(k => `<button class="pick" data-a="meWahl" data-id="${k.id}">${bild(k)}<div style="min-width:0"><b>${esc(k.n)}</b><small>${KAT[k.k]}</small></div><span></span></button>`).join('')}</div>`;
  $('#meOk').style.display = i ? '' : 'none';
}
let NE = null;
function bNeu(vor, id) {
  NACH_NEU = null;
  const i = id ? BY[id] : null;
  NE = i ? { id, n: i.n, k: i.k, q: i.q, m: i.m || '', sn: i.sn || '', ort: i.ort || '', notiz: i.notiz || '', eig: i.eig || '', foto: '' } : { n: vor || '', k: rateKat(vor || ''), q: 1, m: '', sn: '', foto: '', auto: true };
  blatt(i ? 'Bearbeiten' : 'Neues Gerät', `<label class="feld">Name<input id="neN" value="${esc(NE.n)}" placeholder="z. B. Aputure LS 600d" autocomplete="off"></label><div id="neTipp"></div>
    <label class="feld">Kategorie<select id="neK"><option value="">bitte wählen</option>${Object.entries(KAT).map(([k, l]) => `<option value="${k}" ${NE.k === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <div class="zwei-sp"><label class="feld">Menge<input id="neQ" type="number" inputmode="numeric" min="1" value="${NE.q}"></label><label class="feld">Seriennummer<input id="neSn" value="${esc(NE.sn)}" autocomplete="off"></label></div>
    <label class="feld">Modell<input id="neM" value="${esc(NE.m)}" autocomplete="off"></label>
    <datalist id="orte">${[...new Set(IT.map(x => x.ort).filter(Boolean))].map(o => `<option value="${esc(o)}">`).join('')}</datalist>
    <label class="feld">Gehört<select id="neEig">${['', 'Firma', 'privat oder geliehen'].map(e => `<option value="${esc(e)}" ${(NE.eig || '') === e ? 'selected' : ''}>${e || 'nicht eingetragen'}</option>`).join('')}</select></label>
    <label class="feld">Standort<input id="neOrt" list="orte" value="${esc(NE.ort || '')}" placeholder="z. B. Regal 2, Koffer FX3" autocomplete="off"></label>
    <label class="feld">Notiz oder Zubehör<input id="neNotiz" value="${esc(NE.notiz || '')}" placeholder="z. B. mit Tasche und 2 Akkus" autocomplete="off"></label>
    <div class="fotofeld" id="neFoto"><button class="kn" data-a="neFoto">${IC.foto} Foto aufnehmen</button></div>
    ${i ? `<p class="notiz"><button class="kn bad leise" data-a="archiv" data-id="${id}">Aus dem Bestand nehmen</button></p>` : ''}`,
    `<button class="kn haupt gross" data-a="neOk">${i ? 'Speichern' : 'Anlegen'}</button>`);
  neTipp();
}
function neTipp() {
  const l = leib(); if (!l || !NE || NE.id) return; const n = $('#neN', l).value.trim();
  const dup = n.length > 2 ? suche(n, IT).slice(0, 1)[0] : null;
  $('#neTipp', l).innerHTML = dup ? `<p class="tipp">Gibt es schon: <b>${esc(dup.n)}</b> (${dup.q} Stück). <button data-a="plusEins" data-id="${dup.id}">Dort ein Stück mehr eintragen</button></p>` : '';
  if (NE.auto) { const k = rateKat(n); if (k) $('#neK', l).value = k; }
}
let RG = null;
function bRegal(modus) {
  if (!brauchtName(() => bRegal(modus))) return;
  const filt = { neu: i => i.z === 'neu', foto: i => !i.b, sn: i => ['Camera', 'Lens', 'Monitor'].includes(i.k) && !i.sn }[modus];
  const l = IT.filter(filt).sort((a, b) => Object.keys(KAT).indexOf(a.k) - Object.keys(KAT).indexOf(b.k) || a.n.localeCompare(b.n));
  RG = { modus, ids: l.map(i => i.id), n: 0, q: null };
  blatt({ neu: 'Regal prüfen', foto: 'Fotos nachtragen', sn: 'Seriennummern' }[modus], '<div class="pruef" id="rgIn"></div>');
  rgZeichne();
}
function rgZeichne(rein) {
  const l = leib(); if (!l || !RG) return;
  const i = BY[RG.ids[RG.n]], ges = RG.ids.length;
  if (!i) { $('#rgIn', l).innerHTML = `<div style="padding:40px 0"><div style="width:72px;height:72px;margin:0 auto;border-radius:50%;background:var(--ok-soft);color:var(--ok);display:grid;place-items:center">${IC.hak.replace('<svg', '<svg width="36" height="36"')}</div><h4>Durch.</h4><p>${ges ? ges + ' Positionen erledigt.' : 'Hier gibt es nichts mehr zu tun.'}</p><button class="kn haupt gross" data-a="zu">Fertig</button></div>`; return; }
  if (RG.q == null) RG.q = i.q;
  const kn = { neu: `<div style="margin:6px 0 14px"><span class="tipp" style="display:block;margin-bottom:6px">Soll: ${i.q} Stück. Wie viele liegen da?</span><div class="zaehler"><button data-a="rgQ" data-v="-1" aria-label="weniger">−</button><span class="num">${RG.q}</span><button data-a="rgQ" data-v="1" aria-label="mehr">+</button></div></div>
      <button class="kn haupt gross voll" data-a="rgOk">${IC.hak} ${RG.q === i.q ? 'Stimmt' : RG.q === 0 ? 'Nichts da, als fehlend melden' : 'Menge auf ' + RG.q + ' ändern'}</button>
      <div class="vier"><button class="kn warn" data-a="rgDef">Defekt</button><button class="kn" data-a="rgFoto">${IC.foto} Foto</button></div>`,
    foto: `<button class="kn haupt gross voll" data-a="rgFoto">${IC.foto} Foto aufnehmen</button>`,
    sn: `<label class="feld" style="text-align:left">Seriennummer<input id="rgSn" autocomplete="off" autocapitalize="characters" placeholder="steht meist unten am Gerät"></label><button class="kn haupt gross voll" style="margin-top:10px" data-a="rgSn">Speichern</button>` }[RG.modus];
  $('#rgIn', l).innerHTML = `<div class="tipp num">${RG.n + 1} von ${ges} · ${KAT[i.k]}</div><div class="bahn"><i style="width:${RG.n / ges * 100}%"></i></div>
    <div class="${rein ? 'karte-rein' : ''}" id="rgK">${bild(i)}<h4>${esc(i.n)}</h4><p>${esc(i.m || '')}</p></div>${kn}
    <p><button class="kn leise voll" data-a="rgWeiter">Überspringen</button></p>`;
}
function rgWeiter() { const k = $('#rgK'); if (k) k.className = 'karte-raus'; RG.q = null; setTimeout(() => { RG.n++; rgZeichne(true); }, 240); }
function brauchtName(dann) {
  if (S.me) return true;
  blatt('Wer bist du?', `<p style="margin-top:0">Dein Name steht bei jeder Buchung und Meldung, damit man nachfragen kann.</p><label class="feld">Vorname<input id="ichN" autocomplete="given-name" value="${esc(S.me)}"></label>`, `<button class="kn haupt gross" data-a="nameOk">Weiter</button>`);
  NACH = dann; setTimeout(() => { const f = $('#ichN'); f && f.focus(); }, 400); return false;
}
let NACH = null;
function bAktion() {
  blatt('Was möchtest du tun?', `<div class="aktionen">
    <button data-a="scan"><i style="color:var(--mag-ink)">${IC.scan}</i><div><b>Scannen</b><span>Code am Gerät oder Koffer mit der Kamera lesen</span></div></button>
    <button data-a="packen"><i>${IC.raus}</i><div><b>Packen</b><span>Ein Satz, die App stellt die Liste zusammen</span></div></button>
    <button data-a="zurueckWahl"><i>${IC.rein}</i><div><b>Zurückbringen</b><span>Nach dem Dreh alles abhaken</span></div></button>
    <button data-a="melden" data-v="defekt"><i style="color:var(--warn)">${IC.warn}</i><div><b>Defekt melden</b><span>Mit Foto und kurzer Beschreibung</span></div></button>
    <button data-a="melden" data-v="fehlt"><i style="color:var(--bad)">${IC.frage}</i><div><b>Fehlt melden</b><span>Etwas ist nicht da, wo es sein soll</span></div></button>
    <button data-a="mietNeu"><i>${IC.euro}</i><div><b>Miete eintragen</b><span>Was wir geliehen haben, für welches Projekt</span></div></button>
    <button data-a="neu"><i>${IC.neu}</i><div><b>Neues Gerät</b><span>Name, Foto, fertig</span></div></button>
    <button data-a="inventur"><i>${IC.regal}</i><div><b>Bestandsaufnahme</b><span>Gerät für Gerät durchfragen</span></div></button>
  </div>`);
}
function teilen(txt) {
  if (navigator.share) navigator.share({ title: 'Mainfilm Inventar', text: txt }).catch(() => {});
  else { try { navigator.clipboard.writeText(txt); toast('In die Zwischenablage kopiert', true); } catch (e) {} }
}
function datei(name, inhalt, typ) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([inhalt], { type: typ })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }


/* ---------- Bestandsaufnahme: geführte Fragen je Gerät ---------- */
const ZU_L = { top: 'Einwandfrei', ok: 'Gebrauchsspuren, funktioniert', eing: 'Eingeschränkt nutzbar', defekt: 'Defekt' };
const NUTZ_L = { oft: 'Oft im Einsatz', selten: 'Selten im Einsatz', weg: 'Wird nicht mehr gebraucht' };
const J = (f, nein) => ({ f, nein });
function fragenFuer(i) {
  const n = norm(i.n);
  if (i.k === 'Camera') return [J('Sensor sauber, keine Flecken im Bild?', { mangel: 'Sensor verschmutzt' }), J('Gehäusedeckel und alle Klappen dran?', { kauf: 'Gehäusedeckel oder Klappe für ' + i.n })];
  if (i.k === 'Lens') return [J('Front- und Rückdeckel dabei?', { kauf: 'Objektivdeckel für ' + i.n }), J('Glas frei von Kratzern, Staub und Pilz?', { mangel: 'Glas nicht sauber' }), J('Fokus- und Zoomring laufen sauber?', { mangel: 'Ring läuft nicht sauber' })];
  if (i.k === 'Audio') return /xlr|klinke|adapter|kabel/.test(n) ? [J('Stecker fest, kein Knacken oder Wackeln?', { mangel: 'Stecker wackelt oder knackt' })] : [J('Getestet: Signal kommt sauber an?', { mangel: 'Signal nicht sauber' }), J('Windschutz, Klemme und Zubehör vollständig?', { kauf: 'Zubehör für ' + i.n })];
  if (i.k === 'Light') return [J('Getestet: leuchtet, Lüfter läuft ruhig?', { mangel: 'Leuchtet nicht sauber oder Lüfter laut' }), J('Netzteil, Kabel und Halterung dabei?', { kauf: 'Netzteil oder Kabel für ' + i.n })];
  if (i.k === 'Light Support' || i.k === 'Camera Support') return [J('Alles fest, nichts verbogen, Klemmen halten?', { mangel: 'Klemmt, verbogen oder hält nicht' }), J('Platten, Zapfen und Schrauben vollständig?', { kauf: 'Kleinteile für ' + i.n })];
  if (i.k === 'Monitor') return [J('Display ohne Kratzer und Pixelfehler?', { mangel: 'Display beschädigt' }), J('Kabel, Akkuplatte und Sonnenschutz dabei?', { kauf: 'Zubehör für ' + i.n })];
  if (i.k === 'Filter') return [J('Glas ohne Kratzer?', { mangel: 'Glas verkratzt' }), J('Dose oder Etui dabei?', { kauf: 'Filteretui für ' + i.n })];
  if (i.k === 'Power') return /akku|v-mount/.test(n) ? [J('Halten die Akkus die Ladung noch gut?', { mangel: 'Akku schwach' }), J('Gehäuse heil, nichts aufgebläht?', { mangel: 'Akku beschädigt, nicht mehr laden' })] : [J('Kabel und Stecker unbeschädigt?', { mangel: 'Kabel oder Stecker beschädigt' })];
  return [];
}
function ivSchritte(i) { const s = ['da', 'zust', ...fragenFuer(i).map((_, k) => 'f' + k), 'ort']; if (['Camera', 'Lens', 'Monitor'].includes(i.k) && !i.sn) s.push('sn'); if (!i.b) s.push('foto'); s.push('nutz'); return s; }
let IV = null, NACH_NEU = null;
const katListe = () => Object.keys(KAT).filter(k => IT.some(i => i.k === k));
const istNeu = i => !!i.ang && (!S.inv.start || isoTag(i.ang) >= S.inv.start);
const ivOffen = k => IT.filter(i => i.k === k && !erfasst(i));
function bInventur(kat) {
  if (!brauchtName(() => bInventur(kat))) return;
  if (!kat) kat = katListe().find(k => ivOffen(k).length) || katListe()[0];
  if (!S.inv.start) { S.inv.start = heute(); save(); }
  IV = { kat, ids: ivOffen(kat).sort((a, b) => a.n.localeCompare(b.n)).map(i => i.id), n: 0, st: 0, sub: null, q: 0, zust: null, mangel: [], foto: '', lastOrt: IV ? IV.lastOrt : '' };
  blatt(KAT[kat], '<div class="pruef" id="ivIn"></div>');
  ivZeichne();
}
function ivZeichne(rein) {
  const l = leib(); if (!l || !IV) return;
  const i = BY[IV.ids[IV.n]]; if (!i) return ivEnde(IV.kat);
  const steps = ivSchritte(i), sc = IV.sub || steps[IV.st];
  const B = (v, t, kl, sub) => `<button data-a="ivA" data-v="${v}" class="${kl || ''}"><span>${t}</span>${sub ? `<small>${sub}</small>` : ''}</button>`;
  let f = '', w = '';
  if (sc === 'da') { f = 'Liegt es vor dir?'; w = B('schnell', 'Da, einwandfrei und komplett', 'haupt', 'ein Tipp, fertig') + B('ja', i.q > 1 ? 'Ja, alle ' + i.q + ' sind da' : 'Ja, ist da', '', 'weiter mit Zustand') + (i.q > 1 ? B('teil', 'Nicht alle') : '') + B('nein', 'Nein, fehlt') + B('weg', 'Gibt es nicht mehr') + B('spaeter', 'Später', '', 'bleibt offen'); }
  else if (sc === 'menge') { f = `Wie viele von ${i.q} liegen da?`; w = `<div style="text-align:center;margin-bottom:8px"><div class="zaehler"><button data-a="ivQ" data-v="-1" aria-label="weniger">−</button><span class="num">${IV.q}</span><button data-a="ivQ" data-v="1" aria-label="mehr">+</button></div></div>` + (IV.q < i.q ? B('fehlen', `Die anderen ${i.q - IV.q} fehlen`, 'haupt') + B('falsch', 'Die Liste war falsch', '', 'Menge auf ' + IV.q + ' setzen') : B('falsch', IV.q === i.q ? 'Stimmt doch' : 'Menge auf ' + IV.q + ' setzen', 'haupt')); }
  else if (sc === 'zust') { f = 'In welchem Zustand?'; w = Object.entries(ZU_L).map(([k, t], n) => B(k, t, n ? '' : 'haupt')).join(''); }
  else if (sc === 'was') { f = IV.zust === 'defekt' ? 'Was ist kaputt?' : 'Was ist eingeschränkt?'; w = `<label class="feld" style="margin-top:0"><textarea id="ivNote" placeholder="kurz beschreiben"></textarea></label><div class="fotofeld">${IV.foto ? `<div class="bild foto"><img src="${IV.foto}" alt=""></div>` : ''}<button class="kn" data-a="ivWasFoto">${IC.foto} Foto dazu</button></div>` + B('weiter', 'Weiter', 'haupt'); }
  else if (/^f\d/.test(sc)) { f = fragenFuer(i)[+sc.slice(1)].f; w = B('ja', 'Ja', 'haupt') + B('nein', 'Nein') + B('skip', 'Nicht geprüft'); }
  else if (sc === 'ort') { const orte = [...new Set([IV.lastOrt, i.ort, ...IT.map(x => x.ort)].filter(Boolean))].slice(0, 8); f = 'Wo liegt es?'; w = (orte.length ? `<div class="dazu">${orte.map(o => `<button data-a="ivOrt" data-v="${esc(o)}" style="padding:0 14px;min-height:48px">${esc(o)}</button>`).join('')}</div>` : '') + `<label class="feld" style="margin-top:4px">Neuer Ort<input id="ivOrtN" placeholder="z. B. Regal 2, Koffer FX3" autocomplete="off"></label>` + B('weiter', 'Weiter', 'haupt') + B('skip', 'Überspringen'); }
  else if (sc === 'sn') { f = 'Seriennummer?'; w = `<label class="feld" style="margin-top:0"><input id="ivSnN" autocapitalize="characters" autocomplete="off" placeholder="steht meist unten am Gerät"></label>` + B('weiter', 'Speichern', 'haupt') + B('skip', 'Überspringen'); }
  else if (sc === 'foto') { f = 'Es gibt noch kein Foto.'; w = `<button data-a="ivFoto" class="haupt"><span>Foto aufnehmen</span></button>` + B('skip', 'Überspringen'); }
  else if (sc === 'nutz') { f = 'Wie oft ist das im Einsatz?'; w = B('oft', 'Oft', 'haupt') + B('selten', 'Selten') + B('weg', 'Nie, kann eigentlich weg'); }
  $('#ivIn', l).innerHTML = `<div class="tipp num">${IV.n + 1} von ${IV.ids.length} · Frage ${IV.st + 1} von ${steps.length}</div><div class="bahn"><i style="width:${(IV.n + IV.st / steps.length) / IV.ids.length * 100}%"></i></div>
    <div class="${rein ? 'karte-rein' : ''}" id="rgK"><div class="ivkopf">${bild(i)}<div><h4>${esc(i.n)}</h4><p>${esc(i.m || KAT[i.k])}${i.q > 1 ? ' · Soll ' + i.q + ' Stück' : ''}</p></div></div>
    <div class="ivfrage">${f}</div><div class="wahlliste">${w}</div></div>
    ${IV.st || IV.sub ? '<p><button class="kn leise voll" data-a="ivZurueck">Eine Frage zurück</button></p>' : ''}`;
  l.scrollTop = 0;
}
function ivNext() { const i = BY[IV.ids[IV.n]]; IV.sub = null; IV.st++; if (!i || IV.st >= ivSchritte(i).length) return ivFertig(); ivZeichne(); }
function ivFertig() {
  const id = IV.ids[IV.n];
  patch(id, { z: 'ok', lc: heute(), frage: '', ...(IV.zust ? { zust: IV.zust } : {}), mangel: IV.mangel.join('; ') });
  patch(id, { ivd: Date.now() }); log(id, 'ok', 'Bestandsaufnahme' + (IV.zust ? ': ' + ZU_L[IV.zust] : ''));
  save(); rechne(); zeichne(); vibr(); ivWeiter();
}
function ivWeiter() { const k = $('#rgK'); if (k) k.classList.add('karte-raus'); setTimeout(() => { IV.n++; IV.st = 0; IV.sub = null; IV.zust = null; IV.mangel = []; IV.foto = ''; ivZeichne(true); }, 240); }
function ivEnde(kat) {
  const l = leib(); if (!l) return;
  const next = katListe().find(k => k !== kat && ivOffen(k).length), rest = ivOffen(kat).length;
  $('#ivIn', l).innerHTML = `<div style="padding:20px 0 6px"><div style="width:72px;height:72px;margin:0 auto;border-radius:50%;background:var(--ok-soft);color:var(--ok);display:grid;place-items:center">${IC.hak.replace('<svg', '<svg width="36" height="36"')}</div><h4>${KAT[kat]} ist durch.</h4><p>${rest ? rest + ' hast du auf später geschoben.' : 'Alle Positionen erfasst.'}</p></div>
    <div class="ivfrage" style="text-align:center">Liegt bei ${KAT[kat]} noch etwas, das nicht aufgetaucht ist?</div>
    <div class="wahlliste"><button data-a="ivNeu" data-v="${kat}"><span>Ja, eintragen</span><small>neu dazugekommen</small></button>${next ? `<button class="haupt" data-a="inventur" data-v="${next}"><span>Nein, weiter mit ${KAT[next]}</span><small>${ivOffen(next).length} offen</small></button>` : `<button class="haupt" data-a="ivSchluss"><span>Nein, fertig</span></button>`}</div>`;
}
function vInventur() {
  const ges = IT.length, done = IT.filter(erfasst).length, next = katListe().find(k => ivOffen(k).length);
  const mang = IT.filter(i => i.mangel), weg = IT.filter(i => i.nutz === 'weg'), selten = IT.filter(i => i.nutz === 'selten');
  const fe = IT.filter(i => i.fehlt), de = IT.filter(i => i.def), kauf = S.bed.filter(b => b.st === 'offen' && b.grund);
  const befund = (t, l, f) => l.length ? `<h2 style="font-size:18px">${t} <small>${l.length}</small></h2><div class="zeilen">${l.map(f).join('')}</div>` : '';
  const gz = (i, sub) => `<button class="zeile" data-a="geraet" data-id="${i.id}">${bild(i)}<div class="t"><b>${esc(i.n)}</b><span>${esc(sub)}</span></div><span></span></button>`;
  return `<h2>Bestandsaufnahme <small>${S.inv.start ? 'seit ' + tag(S.inv.start) : 'noch nicht begonnen'}</small></h2>
  <div class="iv-stand"><div><b class="gross-zahl num">${done}</b><span> von ${ges} erfasst</span></div><div class="bahn"><i style="width:${ges ? done / ges * 100 : 0}%"></i></div></div>
  ${next ? `<p><button class="kn haupt gross voll" data-a="inventur" data-v="${next}">${IC.regal} ${done ? 'Weiter mit' : 'Los, mit'} ${KAT[next]}</button></p><p class="notiz">Je Gerät ein paar Fragen zum Antippen: da, Zustand, vollständig, Standort. Was fehlt, landet automatisch im Einkauf. Du kannst jederzeit aufhören, der Stand bleibt.</p>` : '<p class="leer">Alles erfasst. Unten kannst du den Stand übergeben.</p>'}
  <div>${katListe().map(k => { const a = IT.filter(i => i.k === k), d = a.filter(erfasst).length; return `<div class="katz"><b>${KAT[k]} <span class="num" style="font-weight:400;color:var(--mute)">${d} von ${a.length}</span></b><button class="kn ${d === a.length ? 'leise' : ''}" data-a="${d === a.length ? 'ivNeu' : 'inventur'}" data-v="${k}">${d === a.length ? '+ Neues' : d ? 'Weiter' : 'Start'}</button><div class="bahn"><i style="width:${d / a.length * 100}%"></i></div></div>`; }).join('')}</div>
  <h2>Neu dazugekommen <small>${IT.filter(istNeu).length}</small></h2>
  <div class="zeilen">${IT.filter(istNeu).map(i => gz(i, KAT[i.k] + (i.q > 1 ? ' · ' + i.q + ' Stück' : ''))).join('')}</div>
  <p><button class="kn gross voll" data-a="neu">${IC.neu} Neues Gerät eintragen</button></p>
  ${done ? '<h2>Befunde</h2>' : ''}
  ${befund('Fehlt', fe, i => gz(i, i.fehlt + ' von ' + i.q))}${befund('Defekt', de, i => gz(i, (S.mel.find(m => !m.zu && m.itemId === i.id && m.art !== 'fehlt') || {}).note || ''))}
  ${befund('Eingeschränkt', mang, i => gz(i, i.mangel))}
  ${befund('Nachkaufen', kauf, b => `<div class="zeile ohne"><div class="t"><b>${esc(b.t)}</b><span>aus der Bestandsaufnahme</span></div><button class="kn leise" data-a="tab" data-tab="einkauf">Bestellen</button></div>`)}
  ${befund('Selten im Einsatz', selten, i => gz(i, KAT[i.k]))}${befund('Kann weg', weg, i => gz(i, KAT[i.k]))}
  ${(() => { const aus = Object.values(S.items).filter(a => a.arch).sort((a, b) => a.n.localeCompare(b.n)); return aus.length ? `<h2>Ausgebucht <small>${aus.length} · bei der Bestandsaufnahme als „gibt es nicht mehr“ erfasst</small></h2><div class="zeilen">${aus.map(a => `<div class="zeile breit">${bild(a)}<div class="t"><b>${esc(a.n)}</b><span>${a.q > 1 ? a.q + ' Stück · ' : ''}${KAT[a.k] || ''}</span></div><div class="akt"><button class="kn leise" data-a="ausHol" data-id="${a.id}" data-v="da">Ist doch da</button><button class="kn leise" data-a="ausHol" data-id="${a.id}" data-v="fehlt">Fehlt, suchen</button></div></div>`).join('')}</div>` : ''; })()}
  <h2>Bericht</h2>
  <div class="zeilen">
    <div class="zeile ohne"><div class="t"><b>Kurzbericht</b><span>Zahlen und Befunde als Text zum Weiterschicken</span></div><button class="kn" data-a="ivBericht">Teilen</button></div>
    ${istAdmin() ? `<div class="zeile ohne"><div class="t"><b>Neue Runde</b><span>Setzt den Fortschritt für alle zurück, Antworten und Zustände bleiben</span></div><button class="kn leise" data-a="ivReset">Neu beginnen</button></div>` : ''}
  </div>`;
}
/* ---------- Bestellen: was fehlt oder kaputt ist, mit Bestpreis, verlässlichem Händler und Passendem ----------
   Die Marktdaten (Preise, Händler, Neuheiten) kommen aus js/markt.js, recherchiert mit Datum. Sie sind öffentlich und
   enthalten nichts aus dem Bestand. Die App ordnet ihnen selbst zu, was gerade fehlt, defekt ist oder auf der Liste steht,
   und schlägt aus dem Bestand vor, was fehlen könnte (Ladegeräte zu Akkus, Karten zu Kameras, Sandsäcke zu Stativen). */
const MK = () => window.MARKT || { produkte: [], haendler: {}, news: [], stand: '' };
const MKRE = (() => { const m = new Map(); return p => { if (!m.has(p)) m.set(p, (p.treffer || []).map(t => new RegExp(t, 'i'))); return m.get(p); }; })();
const mkP = k => MK().produkte.find(p => p.key === k);
const mkFind = txt => { const n = norm(txt); const p = MK().produkte.find(p => MKRE(p).some(r => r.test(n))); return p ? p.key : ''; };
const eurC = n => n == null ? '' : n.toLocaleString('de-DE', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
const hInfo = id => MK().haendler[id] || { name: String(id || '').replace(/^andere:/, ''), v: 50 };
// Bestpreis ist das günstigste Angebot. Empfohlen ist der verlässlichste Händler, solange er höchstens 6 % (mind. 5 €) teurer ist.
function mkWahl(p) {
  const an = (p.angebote || []).filter(a => a.p > 0).sort((a, b) => a.p - b.p); if (!an.length) return { an };
  const best = an[0], grenze = best.p + Math.max(5, best.p * .06);
  // Direkte Shop-Links zählen etwas mehr als Umwege über den Preisvergleich
  const wert = a => hInfo(a.h).v - (/preisvergleich|geizhals|idealo/.test(a.l) ? 6 : 0);
  let tipp = an.filter(a => a.p <= grenze).sort((a, b) => wert(b) - wert(a) || a.p - b.p)[0];
  // Ist der Günstigste nur ein Marktplatz oder unbekannter Shop, zeigen wir bis 12 % teurer den günstigsten bewerteten Fachhändler
  if (hInfo(tipp.h).v < 60) tipp = an.find(a => hInfo(a.h).v >= 60 && a.p <= best.p * 1.12 + 5) || tipp;
  return { an, best, tipp, teuer: an[an.length - 1] };
}
const zahlIT = re => IT.filter(i => re.test(norm(i.n))).reduce((s, i) => s + Math.max(0, i.q - (i.fehlt || 0)), 0);
const LUECKEN = [
  { key: 'vmount-lader', f: () => { const a = zahlIT(/v-mount akku/); return a >= 2 && !zahlIT(/v-?mount.*(lade|charg)/) ? `${a} V-Mount-Akkus, aber kein V-Mount-Ladegerät im Bestand` : ''; } },
  { key: 'npf-lader', f: () => { const a = zahlIT(/np-f[579]|bmpcc akku/); return a >= 2 && !zahlIT(/(lade|charg).*np-f(?!z)|np-f(?!z).*(lade|charg)/) ? `${a} NP-F-Akkus (Sony NP-F, BMPCC), aber kein passendes Ladegerät` : ''; } },
  { key: 'gopro-lader', f: () => { const a = zahlIT(/gopro akku/); return a && !zahlIT(/gopro.*(lade|charg)/) ? `${a} GoPro-Akkus, aber kein Ladegerät` : ''; } },
  { key: 'cfexpress-a', f: () => { const k = zahlIT(/sony fx3|a7s/); return k && !zahlIT(/cfexpress|speicherkarte|sd-karte|sdxc/) ? `${k} Sony-Kameras, aber keine Speicherkarten in der Liste` : ''; } },
  { key: 'kartenleser', f: () => !zahlIT(/kartenleser|card ?reader/) && zahlIT(/sony fx3|a7s|pocket/) ? 'Kein Kartenleser im Bestand' : '' },
  { key: 'ssd-bmpcc', f: () => { const k = zahlIT(/pocket cinema camera|bmpcc 6k/), s = zahlIT(/\bssd\b/); return k > s ? `${k} Pocket 6K Pro, aber nur ${s} SSD für die Direktaufnahme` : ''; } },
  { key: 'gaffa', f: () => !zahlIT(/gaff|klebeband|tape/) ? 'Verbrauchsmaterial, steht nicht im Bestand' : '' },
];
function sandTipp() { const st = zahlIT(/c-stand|alu-stativ|low boy|stahlstativ/), sa = zahlIT(/sandsack/); return st > sa ? { st, sa } : null; }
const ART = { fehlt: ['Fehlt', 'bad'], defekt: ['Defekt', 'warn'], mangel: ['Eingeschränkt', 'warn'], liste: ['Auf der Liste', 'gap'] };
function bedarf() {
  const L = new Map(), bestellt = S.bed.filter(b => b.st === 'bestellt').map(b => ({ ...b, mk: b.mk || mkFind(b.t) }));
  const add = (k, q, quelle, i, bed) => {
    const n = L.get(k) || { key: k, p: mkP(k), q: 0, qu: [], i: null, beds: [], mels: [] };
    n.q = Math.max(n.q, q || 1); n.qu.push(quelle); if (i && !n.i) n.i = i; if (bed) n.beds.push(bed); if (quelle.mel) n.mels.push(quelle.mel); L.set(k, n);
  };
  for (const m of S.mel) if (!m.zu && BY[m.itemId]) {
    const i = BY[m.itemId], k = mkFind(i.n + ' | ' + (m.note || '')) || 'i:' + i.id;
    if (bestellt.some(b => b.mel === m.id || (b.mk && b.mk === k))) continue;
    add(k, m.q, { art: m.art === 'fehlt' ? 'fehlt' : 'defekt', t: m.note || '', mel: m }, i);
  }
  for (const i of IT) if (i.mangel) {
    const k = mkFind(i.n + ' | ' + i.mangel); if (!k || bestellt.some(b => b.mk === k)) continue;
    add(k, 1, { art: 'mangel', t: i.mangel }, i);
  }
  for (const b of S.bed) if (b.st === 'offen') {
    const k = b.mk || mkFind(b.t) || 'b:' + b.id, q = +((b.t.match(/(\d+)\s*Stück/) || [])[1] || 1);
    add(k, q, { art: 'liste', t: b.grund ? 'Einkaufsliste · ' + b.grund : 'Einkaufsliste' + (b.wer ? ' · ' + b.wer : ''), bed: b }, null, b);
  }
  // Feste Wünsche aus der Marktliste (z. B. Standardzoom, Reinigung je Tasche und Büro), bis bestellt oder aussortiert
  for (const w of MK().wunsch || []) {
    if (!mkP(w.key) || S.bed.some(b => b.mk === w.key && b.st !== 'offen' && b.st !== 'wahl')) continue;
    add(w.key, w.q, { art: 'liste', t: 'Wunschliste · ' + w.grund });
  }
  const R = { fehlt: 0, defekt: 1, mangel: 2, liste: 3 }, h = heute();
  const weg = new Set(S.bed.filter(b => b.st === 'nein' || (b.st === 'spaeter' && (b.bis || '') > h)).map(b => b.mk));
  for (const k of weg) L.delete(k);
  for (const n of L.values()) { const wa = S.bed.find(b => b.st === 'wahl' && b.mk === n.key); if (wa && n.p) { const alt = (n.p.alts || []).find(a => a.n === wa.alt); if (alt) { n.orig = n.p; n.p = { ...alt, key: n.key, alts: n.p.alts, fazit: n.p.fazit, dazu: n.p.dazu, gepr: alt.gepr || [], hinweis: '' }; } } }
  return [...L.values()].map(n => { n.art = n.qu.map(x => x.art).sort((a, b) => R[a] - R[b])[0]; n.w = n.p ? mkWahl(n.p) : {}; n.titel = n.p ? n.p.n : n.i ? n.i.n : n.beds[0].t; return n; })
    .sort((a, b) => R[a.art] - R[b.art] || (b.p ? 1 : 0) - (a.p ? 1 : 0) || a.titel.localeCompare(b.titel));
}
const sterne = h => h.note ? `<span class="stern">★ ${String(h.note).replace('.', ',')}</span>` : '';
function mkBild(p, i) { return p && p.bild ? `<div class="bild"><img loading="lazy" alt="" src="${esc(p.bild)}"></div>` : i ? bild(i) : `<div class="bild">${IC.neu}</div>`; }
function bestKarte(n) {
  const p = n.p, w = n.w, a = ART[n.art], h = w.tipp && hInfo(w.tipp.h), hb = w.best && hInfo(w.best.h);
  const gruende = n.qu.map(x => x.t).filter(Boolean); const tipp = n.key === 'sandsack' && sandTipp();
  const vorher = n.i && p && norm(p.n).indexOf(norm(n.i.n).split(' ').slice(-1)[0]) < 0 ? n.i.n : '';
  const id = n.beds[0] ? n.beds[0].id : n.mels[0] ? n.mels[0].id : '';
  return `<article class="best">
    <button class="best-kopf" data-a="${p ? 'mkPreise' : n.i ? 'geraet' : 'mkSuche'}" data-id="${n.i && !p ? n.i.id : ''}" data-v="${esc(p ? n.key : n.titel)}">${mkBild(p, n.i)}<div><i class="${a[1]}">${a[0]}${n.q > 1 ? ' · ' + n.q + ' Stück' : ''}</i><b>${esc(n.titel)}</b>${n.orig ? `<span class="statt">Alternative statt ${esc(n.orig.n)}</span>` : vorher ? `<span class="statt">statt ${esc(vorher)}</span>` : ''}<span>${esc(gruende.slice(0, 2).join(' · ') || (n.i ? KAT[n.i.k] : ''))}</span></div></button>
    ${p && p.warum ? `<p class="best-warum">${esc(p.warum)}</p>` : ''}
    ${p && p.hinweis ? `<p class="best-warum tipp">${IC.warn}<span>${esc(p.hinweis)}</span></p>` : ''}
    ${tipp ? `<p class="best-warum tipp">${IC.frage}<span>${tipp.st} Stative, aber nur ${tipp.sa} Sandsäcke da. Lieber ${Math.max(n.q, tipp.st - tipp.sa)} statt ${n.q} kaufen.</span></p>` : ''}
    ${w.best ? `<div class="best-preis"><div><small>Bestpreis${n.q > 1 ? ' je Stück' : ''}</small><b class="num">${eurC(w.best.p)}</b><span>${esc(hInfo(w.best.h).name)}</span></div>${n.q > 1 ? `<div><small>${n.q} Stück</small><b class="num">${eurC(Math.round(w.best.p * n.q * 100) / 100)}</b><span>zusammen</span></div>` : w.teuer && w.teuer.p - w.best.p >= 5 ? `<div><small>Spart</small><b class="num">${eurC(Math.round(w.teuer.p - w.best.p))}</b><span>gegenüber ${esc(hInfo(w.teuer.h).name)}</span></div>` : ''}</div>
    <div class="best-h">${IC.schild}<span><b>Günstigster von ${w.an.length} Angeboten${(p.gepr || []).length ? ` · verglichen bei ${esc(p.gepr.join(', '))}` : ''}</b>${[esc(hb.name), hb.note ? sterne(hb) : 'ohne geprüfte Bewertung', hb.rueck ? esc(hb.rueck) + ' Rückgabe' : ''].filter(Boolean).join(' · ')}${w.tipp !== w.best ? `<br>Verlässlicher: <a href="${esc(w.tipp.l)}" target="_blank" rel="noopener">${esc(h.name)} für ${eurC(w.tipp.p)}</a> (+${eurC(Math.round((w.tipp.p - w.best.p) * 100) / 100)}${h.note ? ', ★ ' + String(h.note).replace('.', ',') : ''})` : ''}</span></div>
    <div class="best-k"><a class="kn haupt" href="${esc(w.best.l)}" target="_blank" rel="noopener">Für ${eurC(w.best.p)} bei ${esc(hb.name)}</a><button class="kn" data-a="mkPreise" data-v="${esc(n.key)}">${w.an.length} Preise</button>${((n.orig || p).alts || []).length ? `<button class="kn" data-a="mkAlt" data-v="${esc(n.key)}">${(n.orig || p).alts.length} Alternative${(n.orig || p).alts.length > 1 ? 'n' : ''}</button>` : ''}<button class="kn leise" data-a="mkBestellt" data-v="${esc(n.key)}" data-id="${id}">Bestellt</button><button class="kn leise" data-a="mkNein" data-v="${esc(n.key)}">Nicht nötig</button></div>`
    : `<div class="best-k"><a class="kn haupt" href="https://geizhals.de/?fs=${encodeURIComponent(n.titel.replace(/\(.*?\)|,?\s*\d+\s*Stück/g, '').trim())}" target="_blank" rel="noopener">Preise suchen</a><button class="kn leise" data-a="mkBestellt" data-v="${esc(n.key)}" data-id="${id}">Bestellt</button><button class="kn leise" data-a="mkNein" data-v="${esc(n.key)}">Nicht nötig</button></div>`}
  </article>`;
}
function passtDazu(bd) {
  const schon = new Set(bd.map(n => n.key)), d = [], seen = new Set();
  for (const n of bd) for (const x of (n.p && n.p.dazu) || []) { const k = norm(x.n); if (seen.has(k) || S.bed.some(b => norm(b.t) === k)) continue; seen.add(k); d.push({ ...x, zu: n.titel }); }
  const luecken = LUECKEN.map(l => ({ l, g: l.f(), p: mkP(l.key) })).filter(x => x.g && x.p && !schon.has(x.l.key) && !S.bed.some(b => b.mk === x.l.key && b.st !== 'da'));
  return { d, luecken };
}
function vEinkauf() {
  const bd = bedarf(), g = st => S.bed.filter(b => b.st === st), best = g('bestellt'), da = g('da').slice(-8).reverse();
  const mitP = bd.filter(n => n.w.best), summe = mitP.reduce((s, n) => s + n.w.best.p * n.q, 0), tippS = mitP.reduce((s, n) => s + n.w.tipp.p * n.q, 0);
  const z = { fehlt: 0, defekt: 0, mangel: 0, liste: 0 }; for (const n of bd) z[n.art]++;
  const { d, luecken } = passtDazu(bd);
  const zb = (b, kn) => `<div class="zeile ohne breit2"><div class="t"><b>${esc(b.t)}</b><span>${b.p ? '<b style="display:inline;color:var(--ink)">' + esc(b.p) + '</b> · ' : ''}${b.h ? esc(hInfo(b.h).name) + ' · ' : ''}${esc(b.grund || b.wer || '')}${b.ts ? ' · ' + tag(isoTag(b.ts)) : ''}${b.l ? ` · <a href="${esc(b.l)}" target="_blank" rel="noopener" style="color:var(--mag-ink);font-weight:600">Bestellung ansehen</a>` : ''}</span></div><div class="akt">${kn.map(([a, t, kl]) => `<button class="kn ${kl || ''}" data-a="${a}" data-id="${b.id}">${t}</button>`).join('')}</div></div>`;
  const klein = (x, kn) => `<div class="tipp-k${x.bild ? '' : ' ohne'}">${x.bild ? `<div class="bild"><img loading="lazy" alt="" src="${esc(x.bild)}"></div>` : ''}<div class="tipp-t"><i>${esc(x.ueber)}</i><b>${esc(x.n)}</b><span>${esc(x.warum || '')}</span></div><div class="tipp-f">${x.p ? `<b class="num">${eurC(x.p)}</b>` : '<span></span>'}${kn}</div></div>`;
  return `<h1 class="titel">Bestellen</h1>
  <div class="best-oben">
    <div class="best-summe"><small>Alles zusammen ab</small><b class="num">${eurC(Math.round(summe))}</b><span>${mitP.length} von ${bd.length} mit Preis${tippS - summe >= 1 ? ` · nur verlässlichste Händler ${eurC(Math.round(tippS))}` : ''}</span></div>
    <div class="werte best-zahlen">${[['fehlt', 'Fehlt', 'bad'], ['defekt', 'Defekt', 'warn'], ['mangel', 'Eingeschränkt', 'warn'], ['liste', 'Auf der Liste', 'gap']].map(([k, l, c]) => `<div><i class="pkt ${c}"></i>${l}<b>${z[k]}</b></div>`).join('')}</div>
  </div>
  <p class="notiz">Bestpreise vom ${tag(MK().stand)}, verglichen über idealo, geizhals, Amazon, Teltec und die großen Fachhändler · „Preise“ zeigt alle Angebote und den Live-Vergleich</p>
  <div class="suche" style="margin-top:14px">${IC.plus}<input id="bedN" enterkeyhint="done" autocomplete="off" placeholder="Was brauchen wir noch?" aria-label="Bedarf eintragen"></div>
  <h2>Zu bestellen <small>${bd.length}</small></h2>
  ${bd.length ? `<div class="best-raster">${bd.map(bestKarte).join('')}</div><p><button class="kn" data-a="bedTeilen">Liste teilen</button></p>` : '<p class="leer">Nichts fehlt, nichts ist kaputt.</p>'}
  ${luecken.length ? `<h2>Könnte uns fehlen <small>aus dem Bestand erkannt</small></h2><div class="zug tipps">${luecken.map(x => { const w = mkWahl(x.p); return klein({ n: x.p.n, warum: x.g, p: w.best && w.best.p, bild: x.p.bild, ueber: 'Lücke' }, `<button class="kn" data-a="mkPreise" data-v="${x.l.key}">Preise</button><button class="kn haupt" data-a="mkListe" data-v="${x.l.key}">Auf die Liste</button>`); }).join('')}</div>` : ''}
  ${d.length ? `<h2>Passt dazu <small>Zubehör zu dem, was wir bestellen</small></h2><div class="zug tipps">${d.slice(0, 12).map(x => klein({ ...x, ueber: 'Zu ' + x.zu }, `${x.l ? `<a class="kn" href="${esc(x.l)}" target="_blank" rel="noopener">Ansehen</a>` : ''}<button class="kn haupt" data-a="mkListeT" data-v="${esc(x.n)}">Auf die Liste</button>`)).join('')}</div>` : ''}
  ${(() => { const aus = S.bed.filter(b => b.st === 'nein' || b.st === 'spaeter'); return aus.length ? `<details class="aus"><summary><h2>Aussortiert <small>${aus.length} · wird gerade nicht gebraucht</small></h2></summary><div class="zeilen">${aus.map(b => `<div class="zeile ohne breit2"><div class="t"><b>${esc(b.t)}</b><span>${b.st === 'spaeter' ? 'wieder ab ' + tag(b.bis) : 'nicht nötig'}${b.grund ? ' · ' + esc(b.grund) : ''}${b.wer ? ' · ' + esc(b.wer) : ''}${b.ts ? ' · ' + tag(isoTag(b.ts)) : ''}</span></div><div class="akt"><button class="kn leise" data-a="mkDoch" data-id="${b.id}">Doch bestellen</button></div></div>`).join('')}</div></details>` : ''; })()}
  <h2>Bestellt, noch nicht da <small>${best.length}</small></h2>
  <div class="zeilen">${best.map(b => zb(b, [['bedDa', 'Ist da'], ['bedOffen', 'Doch nicht', 'leise']])).join('') || '<p class="leer">Nichts unterwegs.</p>'}</div>
  ${da.length ? `<h2>Angekommen</h2><div class="zeilen">${da.map(b => zb(b, b.inv ? [] : [['bedInv', 'Ins Inventar']])).join('')}</div>` : ''}`;
}
function bPreise(k) {
  const p = mkP(k); if (!p) return; const w = mkWahl(p);
  blatt(p.n, `${p.bild ? `<div class="best-gross bild"><img alt="" src="${esc(p.bild)}"></div>` : ''}<p class="notiz" style="margin-top:12px">${esc(p.voll || p.n)}${p.warum ? '<br>' + esc(p.warum) : ''}</p>${p.hinweis_lang ? `<div class="best-warum tipp">${IC.warn}<span>${esc(p.hinweis_lang)}</span></div>` : ''}
    <h2>Preise <small>Stand ${tag(MK().stand)}</small></h2><div class="zeilen">${w.an.map(a => { const h = hInfo(a.h); return `<a class="zeile ohne preiszeile" href="${esc(a.l)}" target="_blank" rel="noopener"><div class="t"><b>${esc(h.name)}${a === w.tipp ? ' <i class="marke ok">Tipp</i>' : ''}${a === w.best && a !== w.tipp ? ' <i class="marke rent">Bestpreis</i>' : ''}</b><span>${[sterne(h), a.lief ? esc(a.lief) : '', h.rueck ? esc(h.rueck) + ' Rückgabe' : '', h.rechnung ? 'Kauf auf Rechnung' : ''].filter(Boolean).join(' · ')}</span></div><b class="num preis">${eurC(a.p)}</b></a>`; }).join('')}</div>
    ${p.gstat ? `<p class="notiz">Verglichen: ${Object.entries(p.gstat).map(([q, st]) => `${esc(q)} ${st === 'ok' ? '✓' : st === 'nicht gelistet' ? '(nicht gelistet)' : '(gesperrt)'}`).join(' · ')}</p>` : ''}
    <div class="zwei">${p.vgl_idealo ? `<a class="kn" href="${esc(p.vgl_idealo)}" target="_blank" rel="noopener">Live bei idealo</a>` : ''}${p.vgl_geizhals ? `<a class="kn" href="${esc(p.vgl_geizhals)}" target="_blank" rel="noopener">Live bei geizhals</a>` : ''}${!p.vgl_idealo && !p.vgl_geizhals && p.vergleich ? `<a class="kn" href="${esc(p.vergleich)}" target="_blank" rel="noopener">Live-Preisvergleich</a>` : ''}</div>
    ${(p.dazu || []).length ? `<h2>Passt dazu</h2><div class="zeilen">${p.dazu.map(x => `<div class="zeile ohne breit2"><div class="t"><b>${esc(x.n)}</b><span style="white-space:normal">${esc(x.warum || '')}${x.p ? ' · ' + eurC(x.p) : ''}</span></div><div class="akt">${x.l ? `<a class="kn leise" href="${esc(x.l)}" target="_blank" rel="noopener">Ansehen</a>` : ''}<button class="kn" data-a="mkListeT" data-v="${esc(x.n)}">Auf die Liste</button></div></div>`).join('')}</div>` : ''}`,
    w.best ? `<a class="kn haupt gross" href="${esc(w.best.l)}" target="_blank" rel="noopener">Für ${eurC(w.best.p)} bei ${esc(hInfo(w.best.h).name)} bestellen</a>` : '');
}
function bBestellt(k, id) {
  const n = bedarf().find(x => x.key === k); if (!n) return;
  const w = n.w, an = w.an || [];
  blatt('Als bestellt markieren', `<p style="margin-top:0"><b>${esc(n.titel)}</b>${n.q > 1 ? ', ' + n.q + ' Stück' : ''}</p>
    ${an.length ? `<label class="feld">Wo bestellt?<select id="mkH">${an.map(a => `<option value="${esc(a.h)}"${a === w.best ? ' selected' : ''}>${esc(hInfo(a.h).name)} · ${eurC(a.p)}</option>`).join('')}<option value="">Woanders</option></select></label>` : ''}
    <label class="feld">Menge<input id="mkQ" type="number" min="1" inputmode="numeric" value="${n.q}"></label>
    <label class="feld">Preis je Stück (optional)<input id="mkP" inputmode="decimal" value="${w.best ? String(w.best.p).replace('.', ',') : ''}" placeholder="z. B. 59,90"></label>`,
    `<button class="kn haupt gross" data-a="mkBestelltOk" data-v="${esc(k)}">Bestellt</button>`);
}
function bNein(k) {
  const n = bedarf().find(x => x.key === k); if (!n) return;
  const m = n.mels.find(x => BY[x.itemId]);
  blatt('Nicht bestellen?', `<p style="margin-top:0"><b>${esc(n.titel)}</b> verschwindet aus „Zu bestellen“. Es landet unten unter „Aussortiert“ und lässt sich jederzeit zurückholen.</p>
    <label class="feld">Warum? (optional)<input id="mkGrund" autocomplete="off" placeholder="z. B. brauchen wir gerade nicht" list="mkGruende"></label>
    <datalist id="mkGruende"><option value="Brauchen wir gerade nicht"><option value="Zu teuer"><option value="Leihen wir bei Bedarf"><option value="Haben wir anders gelöst"></datalist>
    ${m ? `<label class="feld kasten"><input type="checkbox" id="mkAus"> <span><b>${esc(BY[m.itemId].n)}</b> auch aus dem Bestand nehmen${m.art === 'fehlt' ? ' (bleibt verschwunden)' : ' (ist kaputt, kommt weg)'}</span></label>` : ''}`,
    `<button class="kn" data-a="mkNeinOk" data-v="${esc(k)}" data-id="spaeter">In 30 Tagen wieder zeigen</button><button class="kn haupt" data-a="mkNeinOk" data-v="${esc(k)}" data-id="nein">Nicht nötig</button>`);
}
function altKarte(x, aktiv, k) {
  const w = mkWahl(x), b = w.best, h = b && hInfo(b.h), T = { guenstiger: ['Günstiger', 'ok'], 'preis-leistung': ['Preis-Leistung', 'rent'], premium: ['Premium', 'warn'], aktuell: ['Unser Vorschlag', 'gap'] }[x.typ || 'aktuell'] || ['Alternative', 'gap'];
  return `<div class="alt${aktiv ? ' an' : ''}">${x.bild ? `<div class="bild"><img loading="lazy" alt="" src="${esc(x.bild)}"></div>` : ''}<div class="alt-t"><i class="marke ${T[1]}">${T[0]}${aktiv ? ' · gewählt' : ''}</i><b>${esc(x.n)}</b>${x.warum ? `<span>${esc(x.warum)}</span>` : ''}${x.plus || x.minus ? `<span class="pm">${x.plus ? `<em class="plus">+ ${esc(x.plus)}</em>` : ''}${x.minus ? `<em class="minus">− ${esc(x.minus)}</em>` : ''}</span>` : ''}</div>
    <div class="alt-f">${b ? `<b class="num">${eurC(b.p)}</b><small>bei ${esc(h.name)}</small>` : '<small>kein Preis gesehen</small>'}<div>${b ? `<a class="kn" href="${esc(b.l)}" target="_blank" rel="noopener">Ansehen</a>` : ''}${aktiv ? '' : `<button class="kn haupt" data-a="mkWahl" data-v="${esc(k)}" data-id="${esc(x.typ === 'aktuell' ? '' : x.n)}">Stattdessen</button>`}</div></div></div>`;
}
function bAlt(k) {
  const n = bedarf().find(x => x.key === k), p0 = n ? (n.orig || n.p) : mkP(k); if (!p0) return;
  const gew = S.bed.find(b => b.st === 'wahl' && b.mk === k), alle = [{ ...p0, typ: 'aktuell' }, ...(p0.alts || [])];
  const R = { guenstiger: 0, 'preis-leistung': 1, aktuell: 2, premium: 3 };
  blatt('Alternativen', `<p class="notiz" style="margin-top:0">Für ${esc(n ? n.titel : p0.n)}${n && n.q > 1 ? ', ' + n.q + ' Stück' : ''}. Preise sind jeweils der Bestpreis über idealo, geizhals und Amazon.</p>${p0.fazit ? `<div class="best-warum tipp">${IC.frage}<span><b>Unser Fazit</b> ${esc(p0.fazit)}</span></div>` : ''}
    <div class="alts">${alle.sort((a, b) => R[a.typ] - R[b.typ]).map(x => altKarte(x, gew ? gew.alt === x.n : x.typ === 'aktuell', k)).join('')}</div>`);
}
function bNews(i) {
  const x = (MK().news || [])[i]; if (!x) return;
  blatt(x.hersteller + ' · ' + x.titel, `${x.bild ? `<div class="best-gross bild"><img alt="" src="${esc(x.bild)}"></div>` : ''}<p class="notiz" style="margin-top:14px">${esc(x.kat)} · ${tag(x.datum)}${x.verfuegbar ? ' · ' + esc(x.verfuegbar) : ''}${x.preis ? ' · ' + eurC(x.preis) : ''}</p><p>${esc(x.satz)}</p>${x.fuer_uns ? `<div class="best-h">${IC.frage}<span><b>Für uns</b>${esc(x.fuer_uns)}</span></div>` : ''}`,
    x.quelle ? `<a class="kn gross" href="${esc(x.quelle)}" target="_blank" rel="noopener">Ganzen Artikel lesen</a>` : '');
}
function newsBand() {
  const ns = MK().news || []; if (!ns.length) return '';
  return `<h2>Neu am Markt <small>${tag(MK().stand)}</small></h2><div class="zug news">${ns.map((x, i) => `<button class="news-k" data-a="news" data-v="${i}"><div class="bild">${x.bild ? `<img loading="lazy" alt="" src="${esc(x.bild)}">` : IC[{ Kamera: 'Camera', Objektiv: 'Lens', Licht: 'Light', Ton: 'Audio', Monitor: 'Monitor' }[x.kat] || 'Accessory'] || IC.neu}</div><i>${esc(x.kat)} · ${tag(x.datum)}</i><b>${esc(x.hersteller)} ${esc(x.titel)}</b>${x.fuer_uns ? `<span>${esc(x.fuer_uns)}</span>` : ''}</button>`).join('')}</div>`;
}


/* ---------- Mieten: was wir leihen, wie oft, und ob sich Kaufen lohnt ---------- */
const mietKat = () => S.mk;
const mietAlle = () => S.miet;
const mietPreis = m => m.preis || (m.t || 1) * ((mietKat().find(k => k.id === m.g) || {}).miete || 0);
const eur = n => Math.round(n).toLocaleString('de-DE') + ' €';
let MH = 24;
const URT = { kaufen: ['Kaufen lohnt', 'ok'], pruefen: ['Prüfen', 'warn'], mieten: ['Weiter mieten', 'gap'], fehlt: ['Preis fehlt', 'gap'] };
const ST_M = { sicher: 'belegt', angebot: 'Angebot', geplant: 'geplant', ueberlegt: 'überlegt' };
function mietRechne(k) {
  const v = new Date(); v.setFullYear(v.getFullYear() - 1); const ab = ortZeit(v), h = heute();
  const al = mietAlle().filter(a => a.g === k.id).sort((a, b) => b.d.localeCompare(a.d));
  const j = al.filter(a => a.d >= ab && a.d <= h), sich = j.filter(a => a.st === 'sicher'), off = j.filter(a => a.st !== 'sicher');
  const tS = sich.reduce((s, a) => s + (a.t || 1), 0), tO = off.reduce((s, a) => s + (a.t || 1), 0);
  const kosten = sich.reduce((s, a) => s + (a.preis || (a.t || 1) * (k.miete || 0)), 0);
  const be = k.kauf && k.miete ? Math.ceil(k.kauf / k.miete) : null;
  const urteil = !be ? 'fehlt' : tS * MH / 12 >= be ? 'kaufen' : (tS + tO) * MH / 12 >= be ? 'pruefen' : 'mieten';
  return { al, j, tS, tO, kosten, be, urteil, n: sich.length, nO: off.length };
}
function vMieten() {
  const R = ['kaufen', 'pruefen', 'mieten', 'fehlt'];
  const l = mietKat().map(k => ({ k, r: mietRechne(k) })).sort((a, b) => R.indexOf(a.r.urteil) - R.indexOf(b.r.urteil) || (b.r.tS + b.r.tO) - (a.r.tS + a.r.tO));
  const ges = l.reduce((s, x) => s + x.r.kosten, 0);
  return `<h2>Mieten oder kaufen <small>letzte 12 Monate</small></h2>
  <div class="zahlen" style="grid-template-columns:repeat(3,minmax(0,1fr))">
    <button><b class="num" data-zahl="${l.filter(x => x.r.urteil === 'kaufen').length}">0</b><span><i class="pkt ok"></i>Kaufen lohnt</span></button>
    <button><b class="num" data-zahl="${l.filter(x => x.r.urteil === 'pruefen').length}">0</b><span><i class="pkt warn"></i>Prüfen</span></button>
    <button><b class="num" style="font-size:clamp(22px,5.4vw,44px);line-height:1.25">${eur(ges)}</b><span>belegte Mietkosten</span></button>
  </div>
  <p style="margin:16px 0 4px"><button class="kn haupt gross voll" data-a="mietNeu">${IC.euro} Miete eintragen</button></p>
  <div class="filter"><span style="align-self:center;font-size:13px;color:var(--mute)">Kauf soll bezahlt sein nach</span>${[12, 24, 36].map(m => `<button data-a="mietH" data-v="${m}" aria-pressed="${MH === m}">${m} Monaten</button>`).join('')}</div>
  <div class="zeilen">${l.map(({ k, r }) => `<button class="zeile ohne" data-a="mietG" data-id="${k.id}"><div class="t"><span class="marke ${URT[r.urteil][1]}">${URT[r.urteil][0]}</span><b>${esc(k.n)}</b><span>${r.n + r.nO ? `${r.n + r.nO}× gemietet · ${r.tS} belegte${r.tO ? ' + ' + r.tO + ' offene' : ''} Tage` : 'in den letzten 12 Monaten nicht gemietet'}</span></div><span class="num" style="text-align:right;font-size:13px;color:var(--mute);white-space:nowrap">${r.kosten ? eur(r.kosten) + '<br>' : ''}${k.kauf ? 'Kauf ' + eur(k.kauf) : ''}</span></button>`).join('')}</div>
  <p class="notiz">Rechenweg: Kaufpreis geteilt durch Mietpreis pro Tag ergibt die Miettage, nach denen der Kauf bezahlt ist. „Kaufen lohnt“ heißt, die belegten Miettage reichen dafür im gewählten Zeitraum. „Prüfen“ heißt, es reicht nur, wenn auch die offenen Anlässe (Angebot, geplant, überlegt) stattgefunden haben. Preise netto, Wartung und Wiederverkauf nicht eingerechnet. Startwerte aus der Auswertung vom 10.11.2026, ohne Projektnamen, weil diese Seite öffentlich ist.</p>`;
}
function bMietG(id) {
  const k = mietKat().find(x => x.id === id); if (!k) return; const r = mietRechne(k);
  const satz = r.be ? `Der Kauf (${eur(k.kauf)}) ist nach <b>${r.be} Miettagen</b> bezahlt. Bei gleichem Tempo kommt ihr in ${MH} Monaten auf ${Math.round(r.tS * MH / 12)} belegte${r.tO ? ' und ' + Math.round(r.tO * MH / 12) + ' offene' : ''} Miettage.` : 'Für eine Empfehlung fehlt der Mietpreis pro Tag oder der Kaufpreis.';
  blatt(k.n, `<div class="hinweis ${r.urteil === 'kaufen' ? '' : 'rent'}" style="${r.urteil === 'kaufen' ? 'background:var(--ok-soft)' : ''}"><p><b>${URT[r.urteil][0]}</b><br>${satz}</p></div>
    ${k.bestand ? `<p class="notiz" style="margin-top:0">Im Bestand: ${esc(k.bestand)}</p>` : ''}
    <div class="zwei-sp"><label class="feld">Miete pro Tag (€)<input id="mgM" type="number" inputmode="decimal" value="${k.miete || ''}"></label><label class="feld">Kaufpreis netto (€)<input id="mgK" type="number" inputmode="decimal" value="${k.kauf || ''}"></label></div>
    <p style="margin:10px 0 0"><button class="kn" data-a="mietPreise" data-id="${id}">Preise speichern</button></p>
    <h2 style="font-size:18px;margin-top:22px">Mietanlässe <small>${r.al.length}</small></h2>
    ${r.al.map(a => `<div class="pick" style="grid-template-columns:minmax(0,1fr) auto"><div style="min-width:0"><b>${tag(a.d)}${a.pr ? ' · ' + esc(a.pr) : ''}</b><small>${a.t || 1} ${(a.t || 1) === 1 ? 'Tag' : 'Tage'}${a.v ? ' · ' + esc(a.v) : ''} · ${ST_M[a.st] || a.st}</small></div><span class="num" style="font-size:14px">${a.preis || k.miete ? eur(a.preis || (a.t || 1) * k.miete) : ''}${!(istAdmin() || (a.wer && a.wer === S.me)) ? '' : ` <button class="kn leise" style="min-height:36px;padding:0 10px" data-a="mietWeg" data-id="${a.id}" aria-label="Eintrag löschen">✕</button>`}</span></div>`).join('') || '<p class="leer">Noch kein Anlass eingetragen.</p>'}`,
    `<button class="kn haupt gross" data-a="mietNeu" data-id="${id}">${IC.euro} Miete eintragen</button>`);
}
function bMietNeu(gid, pr) {
  if (!brauchtName(() => bMietNeu(gid, pr))) return;
  const k = gid ? mietKat().find(x => x.id === gid) : null;
  const prs = [...new Set([...S.out.map(o => o.pr), ...S.miet.map(m => m.pr)].filter(Boolean))].reverse();
  blatt('Miete eintragen', `<datalist id="mkl">${mietKat().map(x => `<option value="${esc(x.n)}">`).join('')}</datalist><datalist id="prs">${prs.map(p => `<option value="${esc(p)}">`).join('')}</datalist><datalist id="vll">${[...new Set(['Calumet', '711rent', 'LiveFRAME', 'monkey rent', ...mietAlle().map(a => a.v)].filter(Boolean))].map(v => `<option value="${esc(v)}">`).join('')}</datalist>
    <label class="feld">Was wurde gemietet?<input id="mnG" list="mkl" value="${esc(k ? k.n : '')}" placeholder="z. B. Sony 24-70 GM II" autocomplete="off"></label>
    <label class="feld">Für welches Projekt?<input id="mnP" list="prs" value="${esc(pr || '')}" autocomplete="off"></label>
    <div class="zwei-sp"><label class="feld">Datum<input id="mnD" type="date" value="${heute()}"></label><label class="feld">Miettage<input id="mnT" type="number" inputmode="numeric" min="1" value="1"></label></div>
    <div class="zwei-sp"><label class="feld">Preis gesamt (€)<input id="mnE" type="number" inputmode="decimal" placeholder="${k && k.miete ? 'sonst ' + k.miete + ' pro Tag' : 'wenn bekannt'}"></label><label class="feld">Verleiher<input id="mnV" list="vll" autocomplete="off"></label></div>`,
    `<button class="kn haupt gross" data-a="mietOk">Eintragen</button>`);
}

/* ---------- Koffer und Sets ---------- */
const setsAlle = () => S.sets;
function bSet(id, ersetzen) {
  const x = setsAlle().find(k => k.id === id); if (!x) return ersetzen ? null : toast('Dieses Set gibt es nicht');
  history.replaceState(null, '', '#/k/' + id);
  const its = x.items.map(i => BY[i]).filter(Boolean), unterwegs = S.out.filter(o => !o.zu && o.von <= heute() && x.items.includes(o.itemId));
  blatt(x.n, `<p class="tipp" style="margin:0 0 8px">${its.length} Positionen · ${its.filter(i => i.frei > 0).length} frei${unterwegs.length ? ' · ' + unterwegs.length + ' unterwegs' : ''}</p>
    ${its.map(i => `<button class="pick" style="grid-template-columns:44px minmax(0,1fr)" data-a="geraet" data-id="${i.id}">${bild(i)}<div style="min-width:0"><b>${esc(i.n)}</b><small style="display:flex;align-items:center;gap:6px">${standZeile(i)}${i.mangel ? ' · <span style="color:var(--warn)">' + esc(i.mangel) + '</span>' : ''}</small></div></button>`).join('') || '<p class="leer">Dieses Set ist leer.</p>'}
    ${istAdmin() || String(id).startsWith('k') ? `<p class="notiz"><button class="kn bad leise" data-a="setWeg" data-id="${id}">Set auflösen</button></p>` : ''}`,
    `${unterwegs.length ? `<button class="kn" data-a="setZurueck" data-id="${id}">Alles zurück</button>` : ''}<button class="kn haupt gross" data-a="setMit" data-id="${id}">${IC.raus} Alles mitnehmen</button>`, ersetzen);
  AKTIV = { f: () => bSet(id, true) };
}
let SN = null;
function bSetNeu() {
  SN = { sel: {}, q: '' };
  blatt('Neues Set', `<label class="feld" style="margin-top:0">Name<input id="snN" placeholder="z. B. Lichtkoffer 1" autocomplete="off"></label><div class="suche" style="margin-top:12px">${IC.lupe}<input id="snQ" type="search" placeholder="Gerät suchen" autocomplete="off" aria-label="Gerät suchen"></div><div id="snL"></div>`, `<button class="kn haupt gross" data-a="snOk" id="snOk">Set anlegen</button>`);
  snZeichne();
}
function snZeichne() {
  const l = leib(); if (!l || !SN) return;
  const liste = (SN.q ? suche(SN.q, IT) : [...IT].sort((a, b) => (!!SN.sel[b.id] - !!SN.sel[a.id]) || Object.keys(KAT).indexOf(a.k) - Object.keys(KAT).indexOf(b.k) || a.n.localeCompare(b.n))).slice(0, 80);
  $('#snL', l).innerHTML = liste.map(i => `<button class="pick" data-a="snPick" data-id="${i.id}" aria-pressed="${!!SN.sel[i.id]}">${bild(i)}<div style="min-width:0"><b>${esc(i.n)}</b><small>${KAT[i.k]}</small></div><span class="hak">${IC.hak}</span></button>`).join('');
  $('#snOk').textContent = Object.keys(SN.sel).length ? `Set mit ${Object.keys(SN.sel).length} Positionen anlegen` : 'Geräte antippen';
}

/* ---------- Scannen ---------- */
let SC = null;
function scStop() { if (!SC) return; clearTimeout(SC.tm); try { SC.st && SC.st.getTracks().forEach(t => t.stop()); } catch (e) {} SC = null; }
function scLies(txt) { const m = /#\/(g|k)\/([^?#\s]+)/.exec(txt || ''); return m ? { art: m[1], id: decodeURIComponent(m[2]) } : null; }
function scTreffer(txt) { if (!SC) return; const now = Date.now(); if (txt === SC.last && now - SC.lt < 2500) return; SC.last = txt; SC.lt = now; const t = scLies(txt); if (!t) return toast('Das ist kein Inventar-Code'); vibr(30); SC.cb(t); }
function scZeile(txt, ok) { const l = $('#scL'); if (l) l.insertAdjacentHTML('afterbegin', `<div class="pick" style="grid-template-columns:28px minmax(0,1fr)"><span class="hak" style="${ok ? 'background:var(--mag);box-shadow:none' : ''}">${ok ? IC.hak.replace('<svg', '<svg style="opacity:1;color:var(--on-mag)"') : ''}</span><b style="white-space:normal">${esc(txt)}</b></div>`); }
function scIds(t) { return t.art === 'k' ? ((setsAlle().find(x => x.id === t.id) || {}).items || []) : [t.id]; }
function bScan(titel, hinweis, cb, ende) {
  blatt(titel, `<div class="scan"><video id="scV" playsinline muted autoplay></video><i></i></div><p class="tipp" id="scT" style="text-align:center">${esc(hinweis)}</p><div id="scL"></div>`, `<button class="kn haupt gross" data-a="scEnde">Fertig</button>`);
  SC = { cb, ende, last: '', lt: 0, st: null, tm: 0 };
  const v = $('#scV'), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  const tick = () => { if (!SC) return;
    if (v.readyState >= 2 && v.videoWidth) { const f = Math.min(1, 640 / v.videoWidth); c.width = v.videoWidth * f | 0; c.height = v.videoHeight * f | 0; x.drawImage(v, 0, 0, c.width, c.height);
      let r = null; try { r = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' }); } catch (e) {}
      if (r && r.data) scTreffer(r.data); }
    if (SC) SC.tm = setTimeout(tick, 160); };
  const aus = t => { const e = $('#scT'); if (e) e.textContent = t; };
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return aus('Dieser Browser gibt die Kamera nicht frei.');
  navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }).then(st => { if (!SC) return st.getTracks().forEach(t => t.stop()); SC.st = st; v.srcObject = st; const pl = v.play(); pl && pl.catch(() => {}); tick(); }).catch(() => aus('Kein Kamerazugriff. Bitte in den Browser-Einstellungen für diese Seite erlauben.'));
}

/* ---------- Handlungen ---------- */
const A = {
  zu: () => zuBlatt(), schleier: (d, el, e) => { if (e.target === el) zuBlatt(); },
  tab: d => { zuBlatt(true); geh(d.tab); }, plus: () => bAktion(),
  geraet: d => bGeraet(d.id), projekt: d => bProjekt(d.v),
  filterSt: d => { F = { q: '', kat: '', st: d.v }; geh('bestand'); },
  kat: d => { F.kat = d.v; zeichne(); }, st: d => { F.st = d.v; zeichne(); },
  qLeer: () => { F.q = ''; zeichne(); $('#q').focus(); },
  befehl: () => { const c = befehl(F.q); if (!c) return; F.q = '';
    if (c.art === 'mit') bMit(c.i.id, c.pr); else if (c.art === 'defekt' || c.art === 'fehlt') bMelden(c.i.id, c.art);
    else if (c.art === 'zurueck') { S.out.filter(o => !o.zu && o.itemId === c.i.id).forEach(o => zurueck(o)); fertig(c.i.n + ' ist zurück'); }
    else if (c.art === 'ok') A.pruefOk({ id: c.i.id }); },
  mit: d => bMit(d.id, d.v), melden: d => bMelden(d.id, d.v), neu: d => bNeu(d.v), bearb: d => bNeu('', d.id), regal: d => bRegal(d.v),
  zurueckWahl: () => { const prs = [...new Set(S.out.filter(o => !o.zu && BY[o.itemId]).map(o => o.pr))];
    if (!prs.length) { zuBlatt(); return toast('Gerade ist nichts unterwegs'); }
    if (prs.length === 1) return bProjekt(prs[0]);
    blatt('Welches Projekt?', prs.map(p => projektZeile(p, S.out.filter(o => o.pr === p && !o.zu && BY[o.itemId]))).join('')); },
  imlager: d => { const o = S.out.find(x => x.id === d.id); if (!o) return; zurueck(o); zuBlatt(true); fertig(BY[o.itemId].n + ' ist im Lager'); },
  verl: d => { const o = S.out.find(x => x.id === d.id); if (!o) return; const t = new Date(); t.setDate(t.getDate() + 2); o.bis = ortZeit(t); fertig('Verlängert bis ' + tag(o.bis)); },
  zuordnen: d => { const o = S.out.find(x => x.id === d.id); if (!o) return; ZU = o.id;
    blatt('Auf welchem Projekt?', `<p style="margin-top:0"><b>${esc(BY[o.itemId].n)}</b> steht als unterwegs, aber ohne Projekt.</p><datalist id="prs">${[...new Set(S.out.map(x => x.pr).filter(Boolean))].map(p => `<option value="${esc(p)}">`).join('')}</datalist><label class="feld">Projekt<input id="zuPr" list="prs" autocomplete="off"></label><label class="feld">Wer hat es?<input id="zuWer" value="${esc(S.me)}" autocomplete="off"></label>`, `<button class="kn haupt gross" data-a="zuOk">Zuordnen</button>`); },
  zuOk: () => { const o = S.out.find(x => x.id === ZU), p = $('#zuPr').value.trim(); if (!p) return $('#zuPr').focus(); o.pr = p; o.wer = $('#zuWer').value.trim(); log(o.itemId, 'raus', 'Projekt nachgetragen', p); zuBlatt(true); fertig('Zugeordnet'); },
  erl: d => { const m = S.mel.find(x => x.id === d.id); if (!m) return;
    if (d.v === 'ausgemustert' && !confirm(`${BY[m.itemId].n}: ${m.q} Stück endgültig aus dem Bestand nehmen?`)) return;
    erledige(m, d.v); zuBlatt(true); fertig({ repariert: 'Wieder einsatzbereit', gefunden: 'Wieder da', ausgemustert: 'Aus dem Bestand genommen' }[d.v]); },
  geklaert: d => { patch(d.id, { frage: '' }); log(d.id, 'ok', 'Angabe bestätigt'); fertig('Geklärt'); },
  pruefOk: d => { if (!brauchtName(() => A.pruefOk(d))) return; patch(d.id, { z: 'ok', lc: heute() }); log(d.id, 'ok', 'am Regal geprüft'); zuBlatt(true); fertig('Geprüft'); },
  fotoG: d => fotoWahl(url => { fotoSichern(d.id, url); patch(d.id, { b: 'idb:' + d.id }); log(d.id, 'foto', 'Foto aufgenommen'); zuBlatt(true); fertig('Foto gespeichert'); bGeraet(d.id); }),
  coLuecke: d => { const f = freiIn(BY[d.id], CO.von, CO.bis); CO.sel[d.id] = Math.min(f, (CO.sel[d.id] || 0) + (+d.v || 1)); vibr(12); coZeichne(); },
  coPick: d => { const i = BY[d.id], n = CO.sel[d.id] || 0, f = freiIn(i, CO.von, CO.bis); if (!f) return; if (!n) CO.sel[d.id] = 1; else if (n < f) CO.sel[d.id] = n + 1; else delete CO.sel[d.id]; vibr(8); coZeichne(); },
  coOk: () => { const p = $('#coPr').value.trim(); if (!p) { $('#coPr').focus(); return toast('Für welches Projekt?'); }
    const n = Object.values(CO.sel).reduce((s, x) => s + x, 0); const spaeter = CO.von > heute(); nimm(CO.sel, p, S.me, CO.von, CO.bis); CO = null; zuBlatt(true); fertig(`${n} ${n === 1 ? 'Teil' : 'Teile'} ${spaeter ? 'für' : 'auf'} ${p} ${spaeter ? 'reserviert' : 'gebucht'}`); },
  coVorlage: d => { let z = 0; for (const re of VORLAGE[d.v]) { const i = IT.find(k => re.test(k.n) && !CO.sel[k.id] && freiIn(k, CO.von, CO.bis) > 0); if (i) { CO.sel[i.id] = /akku/i.test(i.n) ? Math.min(3, freiIn(i, CO.von, CO.bis)) : 1; z++; } } coZeichne(); toast(z ? z + ' Positionen vorgeschlagen, bitte anpassen' : 'Dafür ist gerade nichts frei', !!z); vibr(); },
  absagen: d => { const o = S.out.find(x => x.id === d.id); if (!o) return; o.zu = Date.now(); log(o.itemId, 'rein', 'Reservierung abgesagt', o.pr); zuBlatt(true); fertig('Reservierung abgesagt'); },
  bedOk: d => { const b = S.bed.find(x => x.id === d.id); if (b) { b.zu = Date.now(); fertig('Erledigt'); } },
  ru: (d, el) => { RU[d.id] = d.v; $$('[data-a="ru"][data-id="' + d.id + '"]').forEach(b => b.setAttribute('aria-pressed', b === el)); vibr(8); },
  ruOk: d => { let z = 0, pr = 0; for (const [id, w] of Object.entries(RU)) { const o = S.out.find(x => x.id === id); if (!o || w === 'bleibt') continue;
      zurueck(o, w === 'da' ? '' : w); z++; if (w !== 'da') { melde(o.itemId, w, o.q, 'bei der Rückgabe von ' + o.pr + ' gemeldet', '', o.pr); pr++; } }
    zuBlatt(true); fertig(z ? `${z} zurückgebucht${pr ? ', ' + pr + ' gemeldet' : ''}` : 'Nichts geändert'); },
  meArt: d => { ME.note = ($('#meNote') || {}).value || ''; if ($('#meOrt')) ME.ort = $('#meOrt').value; ME.art = d.v; ME.gewaehlt = true; if (d.v === 'gefunden') { const of = offeneFehlt(ME.id); ME.q = of.reduce((s, m) => s + m.q, 0) || 1; } meZeichne(); },
  meOrtWahl: d => { const f = $('#meOrt'); if (f) { f.value = d.v; ME.ort = d.v; } vibr(8); },
  meQ: d => { ME.note = ($('#meNote') || {}).value || ''; if ($('#meOrt')) ME.ort = $('#meOrt').value; ME.q = Math.max(1, Math.min(ME.art === 'gefunden' ? Math.max(1, offeneFehlt(ME.id).reduce((s, m) => s + m.q, 0)) : BY[ME.id].q, ME.q + +d.v)); meZeichne(); },
  meWahl: d => { ME.id = d.id; if (offeneFehlt(d.id).length && !ME.gewaehlt) { ME.art = 'gefunden'; ME.q = offeneFehlt(d.id).reduce((s, m) => s + m.q, 0); } meZeichne(); }, meAnders: () => { ME.id = ''; meZeichne(); },
  meFoto: () => fotoWahl(url => { ME.note = ($('#meNote') || {}).value || ''; ME.foto = url; meZeichne(); }),
  meOk: () => { const i = BY[ME.id]; if (!i) return; const note = $('#meNote').value.trim(); let fk = '';
    if (ME.art === 'gefunden') { const ort = ($('#meOrt').value || '').trim(), fest = $('#meOrtNeu').checked; let rest = ME.q;
      for (const m of offeneFehlt(i.id)) { if (rest <= 0) break; if (m.q <= rest) { rest -= m.q; erledige(m, 'gefunden'); } else { m.q -= rest; rest = 0; } }
      patch(i.id, { z: 'ok', lc: heute(), ...(ort && fest ? { ort } : {}) });
      log(i.id, 'ok', 'gefunden' + (ort ? ', lag in ' + ort : '') + (note ? ': ' + note : ''));
      ME = null; zuBlatt(true); fertig(i.n + ' ist wieder da'); return; }
    if (ME.foto) { fk = 'm' + uid(); fotoSichern(fk, ME.foto); }
    const offen = S.out.find(o => !o.zu && o.itemId === i.id);
    melde(i.id, ME.art, ME.q, note, fk, offen ? offen.pr : '');
    const txt = `${ME.art === 'fehlt' ? 'FEHLT' : 'DEFEKT'}: ${i.n}${ME.q > 1 ? ' (' + ME.q + ' Stück)' : ''}${note ? '. ' + note : ''} Gemeldet von ${S.me}. ${location.origin + location.pathname}#/g/${i.id}`;
    ME = null; zuBlatt(true); fertig();
    blatt('Gemeldet', `<div class="pruef" style="padding:10px 0 4px"><div style="width:72px;height:72px;margin:0 auto;border-radius:50%;background:var(--ok-soft);color:var(--ok);display:grid;place-items:center">${IC.hak.replace('<svg', '<svg width="36" height="36"')}</div><h4>${esc(i.n)}</h4><p>Steht jetzt unter „Zu erledigen“.</p></div>`, `<button class="kn" data-a="zu">Fertig</button><button class="kn haupt" data-a="teilen" data-v="${esc(txt)}">Weitersagen</button>`); },
  teilen: d => teilen(d.v),
  neFoto: () => fotoWahl(url => { NE.foto = url; $('#neFoto').innerHTML = `<div class="bild foto"><img src="${url}" alt=""></div><button class="kn" data-a="neFoto">${IC.foto} Anderes Foto</button>`; }),
  plusEins: d => { const i = BY[d.id]; patch(d.id, { q: i.q + 1 }); log(d.id, 'ok', 'Menge auf ' + (i.q + 1) + ' erhöht'); zuBlatt(true); fertig(i.n + ': jetzt ' + (i.q + 1) + ' Stück'); },
  neOk: () => { if (!brauchtName(() => {})) return; const n = $('#neN').value.trim(), k = $('#neK').value; if (!n) return $('#neN').focus(); if (!k) { $('#neK').focus(); return toast('Kategorie wählen'); }
    const o = { n, k, q: Math.max(1, parseInt($('#neQ').value) || 1), sn: $('#neSn').value.trim(), m: $('#neM').value.trim(), ort: $('#neOrt').value.trim(), eig: $('#neEig').value, notiz: $('#neNotiz').value.trim() };
    let id = NE.id;
    if (id) { patch(id, o); log(id, 'ok', 'Angaben geändert'); }
    else { id = 'n' + uid(); S.items[id] = { id, z: 'ok', lc: heute(), ang: Date.now() }; patch(id, o); log(id, 'ok', 'neu angelegt'); }
    if (NE.foto) { fotoSichern(id, NE.foto); patch(id, { b: 'idb:' + id }); }
    const neu = !NE.id; NE = null; zuBlatt(true); if (neu && S.inv.start) patch(id, { ivd: Date.now() }); fertig(neu ? n + ' angelegt' : 'Gespeichert');
    if (NACH_NEU) { const k = NACH_NEU; NACH_NEU = null; if (neu) { IV = { kat: k, ids: [], n: 0, st: 0, mangel: [], lastOrt: IV ? IV.lastOrt : '' }; blatt(KAT[k], '<div class="pruef" id="ivIn"></div>'); ivEnde(k); } } },
  archiv: d => { if (!confirm('Wirklich aus dem Bestand nehmen?')) return; patch(d.id, { arch: true }); log(d.id, 'aus', 'aus dem Bestand genommen'); zuBlatt(true); fertig('Entfernt'); },
  rgQ: d => { RG.q = Math.max(0, RG.q + +d.v); rgZeichne(); }, rgWeiter: () => rgWeiter(),
  rgOk: () => { const i = BY[RG.ids[RG.n]];
    if (RG.q === 0) melde(i.id, 'fehlt', i.q, 'bei der Regalprüfung nicht gefunden');
    else if (RG.q !== i.q) { patch(i.id, { q: RG.q }); log(i.id, 'ok', `Menge von ${i.q} auf ${RG.q} korrigiert`); }
    patch(i.id, { z: 'ok', lc: heute(), frage: '' }); log(i.id, 'ok', 'am Regal geprüft'); save(); rechne(); zeichne(); vibr(); rgWeiter(); },
  rgDef: () => { const i = BY[RG.ids[RG.n]]; melde(i.id, 'defekt', 1, 'bei der Regalprüfung aufgefallen'); patch(i.id, { z: 'ok', lc: heute() }); save(); rechne(); zeichne(); toast('Als defekt gemeldet', true); rgWeiter(); },
  rgFoto: () => { const i = BY[RG.ids[RG.n]]; fotoWahl(url => { fotoSichern(i.id, url); patch(i.id, { b: 'idb:' + i.id }); log(i.id, 'foto', 'Foto aufgenommen'); save(); rechne(); zeichne(); if (RG.modus === 'foto') rgWeiter(); else rgZeichne(); toast('Foto gespeichert', true); }); },
  rgSn: () => { const v = $('#rgSn').value.trim(); if (!v) return $('#rgSn').focus(); const i = BY[RG.ids[RG.n]]; patch(i.id, { sn: v }); log(i.id, 'ok', 'Seriennummer eingetragen'); save(); rechne(); zeichne(); vibr(); rgWeiter(); },
  name: () => { const alt = S.me; S.me = ''; brauchtName(() => {}); S.me = alt; $('#ichN').value = alt; },
  nameOk: () => { const v = $('#ichN').value.trim(); if (!v) return $('#ichN').focus(); S.me = v; try { localStorage.setItem('mfinv.name', v); } catch (e) {}
    if (DB && S.mail && S.team.some(x => x.id === S.mail)) teamSchreiben(S.mail, { name: v });
    zuBlatt(true); zeichne(); seitenleiste(); const f = NACH; NACH = null; f && f(); },
  export: async () => { if (!istAdmin()) return;
    const keys = [...Object.values(S.items).map(i => i.b && i.b.startsWith('idb:') ? i.b.slice(4) : ''), ...S.mel.map(m => m.foto)].filter(Boolean);
    toast('Sicherung wird zusammengestellt');
    await Promise.all(keys.filter(k => !FOTO.has(k)).map(k => DB.foto(k).then(d => d && fotoLokal(k, d)).catch(() => {})));
    datei('mainfilm-inventar-sicherung-' + heute() + '.json', JSON.stringify({ v: 2, art: 'sicherung', stand: heute(), von: S.me, items: Object.values(S.items), werte: S.werte, out: S.out, mel: S.mel, ev: S.ev, bed: S.bed, sets: S.sets, mietkat: S.mk, miet: S.miet, inv: S.inv, fotos: keys.filter(k => FOTO.has(k)).map(k => [k, FOTO.get(k)]) }), 'application/json'); },
  import: () => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => { const r = new FileReader(); r.onload = () => { let d; try { d = JSON.parse(r.result); } catch (e) { return toast('Die Datei lässt sich nicht lesen'); }
      if (d && d.S && d.S.init) return altZeigen(d.S, d.fotos || []); // Sicherung aus der Zeit vor der gemeinsamen Liste
      einspielen(d); };
      r.readAsText(inp.files[0]); };
    inp.click(); },
  csv: () => datei('mainfilm-bestand-' + heute() + '.csv', '﻿' + ['Name;Kategorie;Menge;Zustand;Frei;Modell;Seriennummer;Standort;Gehört;Zuletzt geprüft', ...IT.map(i => [i.n, KAT[i.k], i.q, ST[i.st][0], i.frei, i.m || '', i.sn || '', i.ort || '', i.eig || '', i.lc || ''].map(x => '"' + String(x).replace(/"/g, '""') + '"').join(';'))].join('\n'), 'text/csv'),
  csvWerte: () => { if (!istAdmin()) return; datei('mainfilm-werte-' + heute() + '.csv', '﻿' + ['Name;Kategorie;Menge;Neupreis pro Stück;Neuwert;Preisart;Quelle;Zustand;Modell;Seriennummer', ...[...IT].sort((a, b) => Object.keys(KAT).indexOf(a.k) - Object.keys(KAT).indexOf(b.k) || a.n.localeCompare(b.n)).map(i => { const w = S.werte[i.id] || {}; return [i.n, KAT[i.k], i.q, w.p ? String(w.p).replace('.', ',') : '', w.p ? String(Math.round(w.p * i.q * 100) / 100).replace('.', ',') : '', WART[w.art] || '', w.quelle || '', i.zust ? ZU_L[i.zust] : ST[i.st][0], i.m || '', i.sn || ''].map(x => '"' + String(x).replace(/"/g, '""') + '"').join(';'); })].join('\n'), 'text/csv'); },
  versicherung: () => { if (!istAdmin()) return; versicherungsliste(); },
  wKat: d => { WF.kat = d.v; zeichne(); },
  wOhne: () => { WF.ohne = !WF.ohne; zeichne(); },
  abmelden: () => { if (!confirm('Abmelden? Die Kopie der Daten auf diesem Gerät wird gelöscht. Nicht abgeschickte Änderungen gehen verloren, wenn gerade kein Netz da ist.')) return; DB.abmelden(); },
  wertBearb: d => bWert(d.id),
  wertOk: d => { const p = parseFloat(String($('#wP').value).replace(',', '.')); if (!(p >= 0)) return $('#wP').focus();
    S.werte[d.id] = { p: Math.round(p * 100) / 100, art: $('#wArt').value, quelle: $('#wQu').value.trim(), url: $('#wUrl').value.trim(), am: Date.now(), von: S.me };
    log(d.id, 'ok', 'Neupreis auf ' + eurc(p) + ' gesetzt'); zuBlatt(true); fertig('Preis gespeichert'); bGeraet(d.id); },
  teamNeu: () => blatt('Person freischalten', `<label class="feld" style="margin-top:0">E-Mail<input id="tmM" type="email" inputmode="email" autocomplete="off" placeholder="name@mainfilm.de"></label><label class="feld">Name<input id="tmN" autocomplete="off" placeholder="Vorname"></label><div class="wahl" style="margin-top:14px"><button data-a="tmR" data-v="team" aria-pressed="true">Team</button><button data-a="tmR" data-v="admin" aria-pressed="false">Admin</button></div><p class="notiz">Die Person öffnet danach die App, tippt auf „Zum ersten Mal hier“ und legt mit dieser E-Mail ihr Passwort fest.</p>`, `<button class="kn haupt gross" data-a="tmOk">Freischalten</button>`),
  tmR: (d, el) => $$('[data-a="tmR"]').forEach(b => b.setAttribute('aria-pressed', b === el)),
  tmOk: () => { const m = $('#tmM').value.trim().toLowerCase(), n = $('#tmN').value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) { $('#tmM').focus(); return toast('Bitte eine gültige E-Mail'); }
    if (S.team.some(x => x.id === m && x.aktiv !== false)) return toast('Diese E-Mail ist schon freigeschaltet');
    const r = ($('[data-a="tmR"][aria-pressed="true"]') || {}).dataset.v || 'team';
    teamSchreiben(m, { rolle: r, aktiv: true, name: n, seit: Date.now(), von: S.mail }, true); zuBlatt(true); toast((n || m) + ' ist freigeschaltet', true); },
  teamRolle: d => { const x = S.team.find(t => t.id === d.id); if (!x || x.id === S.mail) return; teamSchreiben(x.id, { rolle: x.rolle === 'admin' ? 'team' : 'admin' }); },
  teamAktiv: d => { const x = S.team.find(t => t.id === d.id); if (!x || x.id === S.mail) return; if (x.aktiv !== false && !confirm((x.name || x.id) + ' sperren? Die Person kann die App dann nicht mehr öffnen.')) return; teamSchreiben(x.id, { aktiv: x.aktiv === false }); },
  altAn: () => { const a = altStand(); if (a) altZeigen(a.O, []); },
  altOk: () => { altUebernehmen(); },
  altWeg: () => { if (!confirm('Diese Einträge nicht übernehmen? Sie bleiben als Sicherung im Browser liegen, werden aber nicht mehr angeboten.')) return; try { localStorage.setItem('mfinv.v1.erledigt', String(Date.now())); } catch (e) {} ALT = null; zuBlatt(true); zeichne(); },
  tAn: () => torSenden('an'), tNeu: () => torZeigen('neu'), tLogin: () => torZeigen('an'), tVergessen: () => torSenden('vergessen'), tReg: () => torSenden('neu'),
  tPruef: async () => { $('#tFehler').textContent = ''; try { await DB.neuLaden(); } catch (e) { $('#tFehler').textContent = fehlerText(e); } },
  tNochmal: async () => { try { await DB.bestaetigungSenden(); toast('E-Mail ist unterwegs', true); } catch (e) { $('#tFehler').textContent = fehlerText(e); } },
  tAb: () => DB.abmelden(),
  tEinrichten: async () => { const n = $('#tName').value.trim(); if (!n) return $('#tName').focus(); $('#tFehler').textContent = ''; try { await DB.einrichten(S.mail, n); anmeldung(DB.nutzer()); } catch (e) { $('#tFehler').textContent = fehlerText(e); } },
  tNeuLaden: () => location.reload(),
  etiketten: () => { const base = location.origin + location.pathname + '#/g/'; let e = $('.etiketten'); if (!e) { e = document.createElement('div'); e.className = 'etiketten'; document.body.appendChild(e); }
    e.innerHTML = setsAlle().map(x => { const q = qrcode(0, 'M'); q.addData(location.origin + location.pathname + '#/k/' + x.id); q.make(); return `<div class="etikett">${q.createSvgTag({ cellSize: 2, margin: 0, scalable: true })}<div>${esc(x.n)}<small>Set · ${x.items.length} Positionen</small><small>Mainfilm</small></div></div>`; }).join('') + IT.map(i => { const q = qrcode(0, 'M'); q.addData(base + i.id); q.make(); return `<div class="etikett">${q.createSvgTag({ cellSize: 2, margin: 0, scalable: true })}<div>${esc(i.n)}<small>${KAT[i.k]}${i.sn ? ' · ' + esc(i.sn) : ''}</small><small>Mainfilm</small></div></div>`; }).join('');
    setTimeout(() => window.print(), 80); },
};

Object.assign(A, {
  inventur: d => bInventur(d.v), ivSchluss: () => { zuBlatt(); geh('inventur'); },
  ivQ: d => { const i = BY[IV.ids[IV.n]]; IV.q = Math.max(0, IV.q + +d.v); ivZeichne(); },
  ivZurueck: () => { if (IV.sub) IV.sub = null; else if (IV.st > 0) IV.st--; ivZeichne(); },
  ivA: d => { const i = BY[IV.ids[IV.n]]; if (!i) return; const sc = IV.sub || ivSchritte(i)[IV.st], v = d.v;
    const fehltMeld = q => { if (q > 0) melde(i.id, 'fehlt', q, 'bei der Bestandsaufnahme nicht gefunden'); };
    if (sc === 'da') {
      if (v === 'ja') return ivNext();
      if (v === 'schnell') { IV.zust = 'top'; return ivFertig(); }
      if (v === 'teil') { IV.sub = 'menge'; IV.q = Math.max(0, i.q - 1); return ivZeichne(); }
      if (v === 'nein') { fehltMeld(i.q - i.fehlt); return ivFertig(); }
      if (v === 'weg') { if (!confirm(i.n + ' endgültig aus dem Bestand nehmen?')) return; patch(i.id, { arch: true }); log(i.id, 'aus', 'bei der Bestandsaufnahme ausgebucht'); return ivFertig(); }
      if (v === 'spaeter') return ivWeiter();
    }
    if (sc === 'menge') { if (v === 'fehlen') fehltMeld(i.q - IV.q - i.fehlt); else if (IV.q !== i.q) { if (IV.q === 0) { patch(i.id, { arch: true }); log(i.id, 'aus', 'Menge 0, ausgebucht'); return ivFertig(); } patch(i.id, { q: IV.q }); log(i.id, 'ok', `Menge von ${i.q} auf ${IV.q} korrigiert`); }
      save(); rechne(); if (IV.q === 0) return ivFertig(); return ivNext(); }
    if (sc === 'zust') { IV.zust = v; if (v === 'eing' || v === 'defekt') { IV.sub = 'was'; return ivZeichne(); } return ivNext(); }
    if (sc === 'was') { const note = $('#ivNote').value.trim(); let fk = ''; if (IV.foto) { fk = 'm' + uid(); fotoSichern(fk, IV.foto); }
      if (IV.zust === 'defekt') { if (!i.def) melde(i.id, 'defekt', 1, note || 'bei der Bestandsaufnahme als defekt erfasst', fk); } else IV.mangel.push(note || 'eingeschränkt');
      save(); rechne(); return ivNext(); }
    if (/^f\d/.test(sc)) { if (v === 'nein') { const c = fragenFuer(i)[+sc.slice(1)].nein;
        if (c.kauf && !S.bed.some(b => b.t === c.kauf && b.st !== 'da')) S.bed.push({ id: uid(), t: c.kauf, wer: S.me, ts: Date.now(), st: 'offen', grund: 'Bestandsaufnahme', zu: null });
        if (c.mangel) { IV.mangel.push(c.mangel); if (IV.zust === 'top' || IV.zust === 'ok') IV.zust = 'eing'; } }
      return ivNext(); }
    if (sc === 'ort') { if (v === 'weiter') { const o = $('#ivOrtN').value.trim(); if (o) { patch(i.id, { ort: o }); IV.lastOrt = o; } } return ivNext(); }
    if (sc === 'sn') { if (v === 'weiter') { const o = $('#ivSnN').value.trim(); if (!o) return $('#ivSnN').focus(); patch(i.id, { sn: o }); } return ivNext(); }
    if (sc === 'foto') return ivNext();
    if (sc === 'nutz') { patch(i.id, { nutz: v }); return ivNext(); }
  },
  ivOrt: d => { const i = BY[IV.ids[IV.n]]; patch(i.id, { ort: d.v }); IV.lastOrt = d.v; ivNext(); },
  ivFoto: () => { const i = BY[IV.ids[IV.n]]; fotoWahl(url => { fotoSichern(i.id, url); patch(i.id, { b: 'idb:' + i.id }); save(); rechne(); ivNext(); }); },
  ivWasFoto: () => fotoWahl(url => { const n = $('#ivNote').value; IV.foto = url; ivZeichne(); $('#ivNote').value = n; }),
  ivNeu: d => { bNeu(''); NACH_NEU = d.v; NE.k = d.v; NE.auto = false; $('#neK').value = d.v; },
  ivReset: () => { if (!istAdmin() || !confirm('Neue Bestandsaufnahme für alle beginnen? Antworten und Zustände bleiben erhalten.')) return; for (const i of Object.values(S.items)) delete i.ivd; S.inv = { start: heute() }; fertig('Neue Runde'); },
  ausHol: d => { if (!brauchtName(() => A.ausHol(d))) return; const a = S.items[d.id]; if (!a) return;
    patch(a.id, { arch: false, z: 'ok', lc: heute(), ivd: Date.now() }); log(a.id, 'ok', d.v === 'fehlt' ? 'wieder im Bestand, wird gesucht' : 'wieder im Bestand');
    save(); rechne(); if (d.v === 'fehlt') melde(a.id, 'fehlt', a.q, 'war ausgebucht, wird gesucht'); fertig(d.v === 'fehlt' ? 'Als fehlend eingetragen' : 'Wieder im Bestand'); },
  alleAufgaben: () => blatt('Braucht dich', `<div class="zeilen">${aufgaben().map(a => `<div class="zeile breit"><button data-a="${a.oeffne ? a.oeffne[0] : 'geraet'}" data-id="${a.i.id}" data-v="${a.oeffne ? esc(a.oeffne[1]) : ''}" aria-label="${esc(a.titel || a.i.n)}">${bild(a.i)}</button><div class="t"><span class="marke ${a.m[1]}">${a.m[0]}</span><b>${esc(a.titel || a.i.n)}</b><span style="white-space:normal">${esc(a.t)}</span></div><div class="akt">${a.k.map((k, n) => `<button class="kn ${n ? 'leise' : ''}" data-a="${k[0]}" data-id="${k[2]}" data-v="${k[3] || ''}">${k[1]}</button>`).join('')}</div></div>`).join('')}</div>`),
  ivBericht: () => { const done = IT.filter(erfasst).length; const L = (t, l) => l.length ? `\n${t}: ${l.join(', ')}` : '';
    teilen(`Mainfilm Inventar, Stand ${tag(heute())}: ${done} von ${IT.length} Positionen erfasst.` + L('Fehlt', IT.filter(i => i.fehlt).map(i => i.n)) + L('Defekt', IT.filter(i => i.def).map(i => i.n)) + L('Eingeschränkt', IT.filter(i => i.mangel).map(i => i.n + ' (' + i.mangel + ')')) + L('Neu', IT.filter(i => S.neu.some(n => n.id === i.id)).map(i => i.n)) + L('Kann weg', IT.filter(i => i.nutz === 'weg').map(i => i.n)) + L('Zu besorgen', S.bed.filter(b => b.st === 'offen').map(b => b.t))); },
  bedBest: d => { const b = S.bed.find(x => x.id === d.id); if (b) { b.st = 'bestellt'; b.ts = Date.now(); fertig('Als bestellt markiert'); } },
  bedOffen: d => { const b = S.bed.find(x => x.id === d.id); if (b) { b.st = 'offen'; fertig(); } },
  bedWeg: d => { S.bed = S.bed.filter(x => x.id !== d.id); fertig('Gestrichen'); },
  bedDa: d => { const b = S.bed.find(x => x.id === d.id); if (!b) return; b.st = 'da'; b.zu = Date.now(); fertig('Angekommen');
    const m = b.mel && S.mel.find(x => x.id === b.mel && !x.zu), alt = m && BY[m.itemId];
    if (alt) return blatt('Angekommen', `<p style="margin-top:0"><b>${esc(b.t)}</b> ist da. Es war als Ersatz für <b>${esc(alt.n)}</b> bestellt (${m.art === 'fehlt' ? 'fehlte' : 'defekt'}).</p><p class="notiz">„Ersetzt“ schließt die Meldung, der Bestand ist wieder vollständig. Ist es ein anderes Modell, lieber als neues Gerät eintragen und das alte unter Meldungen ausmustern.</p>`, `<button class="kn" data-a="bedInv" data-id="${b.id}">Neues Gerät</button><button class="kn haupt" data-a="bedErsetzt" data-id="${b.id}">Ersetzt</button>`);
    blatt('Angekommen', `<p style="margin-top:0"><b>${esc(b.t)}</b> ist da. Soll es als Gerät ins Inventar?</p>`, `<button class="kn" data-a="zu">Nein</button><button class="kn haupt" data-a="bedInv" data-id="${b.id}">Ins Inventar</button>`); },
  bedInv: d => { const b = S.bed.find(x => x.id === d.id); if (!b) return; b.inv = 1; save(); bNeu(b.t.replace(/, \d+ Stück$/, '')); },
  bedTeilen: () => teilen(`Zu bestellen, Mainfilm Equipment (Preise vom ${tag(MK().stand)}):\n` + bedarf().map(n => '• ' + n.titel + (n.q > 1 ? ', ' + n.q + ' Stück' : '') + (n.w.best ? ` · ${eurC(n.w.best.p)} bei ${hInfo(n.w.best.h).name}: ${n.w.best.l}` : '')).join('\n')),
  mkPreise: d => bPreise(d.v),
  mkSuche: d => window.open('https://geizhals.de/?fs=' + encodeURIComponent(d.v), '_blank', 'noopener'),
  mkBestellt: d => { if (!brauchtName(() => A.mkBestellt(d))) return; bBestellt(d.v, d.id); },
  mkBestelltOk: d => { const n = bedarf().find(x => x.key === d.v); if (!n) return zuBlatt(true);
    const q = Math.max(1, +($('#mkQ') || {}).value || n.q), hs = $('#mkH') ? $('#mkH').value : '', an = (n.w.an || []).find(a => a.h === hs);
    const pr = parseFloat(String(($('#mkP') || {}).value || '').replace(/\./g, '').replace(',', '.'));
    const zus = { st: 'bestellt', ts: Date.now(), mk: n.key, h: hs || '', l: an ? an.l : '', p: pr > 0 ? eurC(pr) + (q > 1 ? ' je Stück' : '') : '' };
    if (n.beds.length) n.beds.forEach((b, j) => Object.assign(b, zus, !j && n.mels[0] && !b.mel ? { mel: n.mels[0].id } : {}));
    else S.bed.push({ id: uid(), t: n.titel + (q > 1 ? ', ' + q + ' Stück' : ''), wer: S.me, zu: null, grund: ART[n.art][0] + (n.i ? ': ' + n.i.n : ''), mel: n.mels[0] ? n.mels[0].id : '', ...zus });
    zuBlatt(true); fertig('Als bestellt markiert'); },
  mkListe: d => { const p = mkP(d.v); if (!p || !brauchtName(() => A.mkListe(d))) return; S.bed.push({ id: uid(), t: p.n, mk: p.key, wer: S.me, ts: Date.now(), st: 'offen', zu: null, grund: 'Vorschlag' }); zuBlatt(true); fertig('Auf der Liste'); },
  mkListeT: d => { if (!brauchtName(() => A.mkListeT(d))) return; S.bed.push({ id: uid(), t: d.v, wer: S.me, ts: Date.now(), st: 'offen', zu: null, grund: 'Passt dazu' }); zuBlatt(true); fertig('Auf der Liste'); },
  news: d => bNews(+d.v),
  mkNein: d => bNein(d.v),
  mkNeinOk: d => { const n = bedarf().find(x => x.key === d.v); if (!n || !brauchtName(() => A.mkNeinOk(d))) return;
    const grund = ($('#mkGrund') || {}).value || '', st = d.id, t = new Date(); t.setDate(t.getDate() + 30);
    const zus = { st, grund: grund.trim(), wer: S.me, ts: Date.now(), bis: st === 'spaeter' ? ortZeit(t) : '' };
    if (n.beds.length) n.beds.forEach(b => Object.assign(b, zus, { vorher: 'offen', mk: n.key }));
    else S.bed.push({ id: uid(), t: n.titel, mk: n.key, mel: n.mels[0] ? n.mels[0].id : '', zu: null, ...zus });
    const m = $('#mkAus') && $('#mkAus').checked && n.mels.find(x => BY[x.itemId]); if (m) erledige(m, 'ausgemustert');
    zuBlatt(true); fertig(st === 'spaeter' ? 'Kommt in 30 Tagen wieder' : m ? 'Aussortiert und aus dem Bestand genommen' : 'Aussortiert'); },
  mkDoch: d => { const b = S.bed.find(x => x.id === d.id); if (!b) return; if (b.vorher === 'offen') Object.assign(b, { st: 'offen', bis: '', vorher: '' }); else S.bed = S.bed.filter(x => x.id !== b.id); fertig('Wieder auf „Zu bestellen“'); },
  mkAlt: d => bAlt(d.v),
  mkWahl: d => { S.bed = S.bed.filter(b => !(b.st === 'wahl' && b.mk === d.v)); if (d.id) S.bed.push({ id: uid(), t: 'Wahl: ' + d.id, st: 'wahl', mk: d.v, alt: d.id, wer: S.me, ts: Date.now(), zu: null }); zuBlatt(true); fertig(d.id ? 'Alternative gewählt' : 'Zurück zum Vorschlag'); },
  bedErsetzt: d => { const b = S.bed.find(x => x.id === d.id), m = b && S.mel.find(x => x.id === b.mel && !x.zu); if (!m) return zuBlatt(true); erledige(m, m.art === 'fehlt' ? 'gefunden' : 'repariert'); log(m.itemId, 'ok', 'durch Neukauf ersetzt'); b.inv = 1; zuBlatt(true); fertig('Bestand wieder vollständig'); },
});

Object.assign(A, {
  wochenblatt: () => bWochenblatt(), wbTeilen: () => teilen(wochenText()), wbDruck: () => wochenDruck(),
  plW: d => { PLW = +d.v === 0 ? 0 : PLW + +d.v; zeichne(true); },
  packen: () => bPacken(), pkSatz: d => { bPacken(d.v); pkMachen(); }, pkSelbst: () => { PK = null; bMit(); },
  pkMachen: () => pkMachen(), pkZurueck: () => { pkLesen(); const s = PK.satz; bPacken(s); },
  pkQ: d => { pkLesen(); const i = BY[d.id]; PK.sel[d.id] = Math.max(1, Math.min(freiIn(i, PK.von, PK.bis), (PK.sel[d.id] || 0) + +d.v)); vibr(8); pkZeichne(); },
  pkWeg: d => { pkLesen(); delete PK.sel[d.id]; vibr(8); pkZeichne(); },
  pkDazu: d => { pkLesen(); const z = PK.v.zeilen.find(x => x.id === d.id); PK.sel[d.id] = Math.min(freiIn(BY[d.id], PK.von, PK.bis), (z && z.q) || 1); vibr(8); pkZeichne(); },
  pkLuecke: d => { pkLesen(); PK.sel[d.id] = (PK.sel[d.id] || 0) + (+d.v || 1); vibr(12); toast(BY[d.id].n + ' dazu', true); pkZeichne(); },
  pkSuche: () => bPkSuche(), pkFertigSuche: () => pkZeichne(true),
  pkToggle: d => { if (PK.sel[d.id]) delete PK.sel[d.id]; else PK.sel[d.id] = 1; vibr(8); pkSucheZeichne(); },
  pkOk: () => pkBuchen(),
  einpacken: d => bEinpacken(d.v),
  pkHaken: d => { const o = S.out.find(x => x.id === d.id); if (!o) return; if (o.pk) { delete o.pk; delete o.pkWer; } else { o.pk = Date.now(); o.pkWer = S.me; } vibr(o.pk ? 14 : 6); save(); rechne(); bEinpacken(o.pr, true); },
  pkAlles: d => { const ls = packOffen(d.v), rest = ls.filter(o => !o.pk); if (rest.length && !confirm(`${rest.length} ${rest.length === 1 ? 'Teil ist' : 'Teile sind'} noch nicht abgehakt. Trotzdem fertig?`)) return;
    for (const o of ls) log(o.itemId, 'ok', o.pk ? 'eingepackt' : 'nicht abgehakt beim Packen', o.pr); zuBlatt(true); fertig(rest.length ? 'Gepackt, ' + rest.length + ' offen' : 'Alles im Koffer'); },
  mietH: d => { MH = +d.v; zeichne(); }, mietG: d => bMietG(d.id), mietNeu: d => bMietNeu(d.id, d.v),
  mietPreise: d => { const k = S.mk.find(x => x.id === d.id); if (!k) return; k.miete = +$('#mgM').value || 0; k.kauf = +$('#mgK').value || 0; save(); zeichne(); bMietG(d.id); toast('Preise gespeichert', true); },
  mietWeg: d => { const m = S.miet.find(x => x.id === d.id); if (!m || !confirm('Diesen Mietanlass löschen?')) return; S.miet = S.miet.filter(x => x.id !== d.id); save(); zeichne(); bMietG(m.g); },
  mietOk: () => { const n = $('#mnG').value.trim(); if (!n) return $('#mnG').focus(); const t = Math.max(1, parseInt($('#mnT').value) || 1), preis = +$('#mnE').value || 0;
    let k = mietKat().find(x => norm(x.n) === norm(n)); if (!k) { k = { id: 'm' + uid(), n, kat: '', miete: preis ? Math.round(preis / t) : 0, kauf: 0 }; S.mk.push(k); }
    S.miet.push({ id: uid(), g: k.id, d: $('#mnD').value || heute(), t, v: $('#mnV').value.trim(), pr: $('#mnP').value.trim(), preis, st: 'sicher', wer: S.me });
    zuBlatt(true); fertig('Miete eingetragen'); },
  set: d => bSet(d.id), setNeu: () => bSetNeu(),
  setMit: d => { const x = setsAlle().find(k => k.id === d.id); if (!x) return; if (!brauchtName(() => A.setMit(d))) return; bMit(); for (const id of x.items) { const i = BY[id]; if (!i) continue; const f = freiIn(i, CO.von, CO.bis); if (f > 0) CO.sel[id] = f; } coZeichne(); },
  setZurueck: d => { const x = setsAlle().find(k => k.id === d.id); if (!x) return; let n = 0; for (const o of S.out) if (!o.zu && o.von <= heute() && x.items.includes(o.itemId)) { zurueck(o); n++; } zuBlatt(true); fertig(n + ' zurück im Lager'); },
  setWeg: d => { if (!confirm('Dieses Set auflösen? Die Geräte bleiben im Bestand.')) return; S.sets = S.sets.filter(k => k.id !== d.id); zuBlatt(true); fertig('Set aufgelöst'); },
  snPick: d => { if (SN.sel[d.id]) delete SN.sel[d.id]; else SN.sel[d.id] = 1; vibr(8); snZeichne(); },
  snOk: () => { const n = $('#snN').value.trim(); if (!n) return $('#snN').focus(); const items = Object.keys(SN.sel); if (!items.length) return toast('Mindestens ein Gerät antippen'); const id = 'k' + uid(); S.sets.push({ id, n, items }); SN = null; zuBlatt(true); fertig('Set angelegt'); bSet(id); },
  coSet: d => { const x = setsAlle().find(k => k.id === d.id); if (!x) return; let z = 0; for (const id of x.items) { const i = BY[id]; if (!i) continue; const f = freiIn(i, CO.von, CO.bis); if (f > 0) { CO.sel[id] = f; z++; } } coZeichne(); toast(z ? z + ' Positionen aus ' + x.n : 'Davon ist gerade nichts frei', !!z); vibr(); },
  scEnde: () => { const e = SC && SC.ende; scStop(); zuBlatt(true); e && e(); },
  scan: () => bScan('Scannen', 'Kamera auf einen Geräte- oder Koffer-Code halten', t => t.art === 'k' ? bSet(t.id) : bGeraet(t.id)),
  coScan: () => { CO.pr = $('#coPr').value;
    bScan('Packen scannen', 'Jedes Teil scannen, das mitkommt', t => { for (const id of scIds(t)) { const i = BY[id]; if (!i) { scZeile('Unbekannter Code'); continue; } const f = freiIn(i, CO.von, CO.bis);
        if (f <= 0) scZeile(i.n + ': belegt oder nicht da'); else { CO.sel[id] = t.art === 'k' ? f : Math.min(f, (CO.sel[id] || 0) + 1); scZeile(i.n + (CO.sel[id] > 1 ? ' × ' + CO.sel[id] : ''), true); } } },
      () => bMit(null, CO.pr, true)); },
  ruScan: d => { const p = d.v, got = new Set();
    bScan('Rückgabe scannen', 'Jedes Teil scannen, das zurück ist', t => { for (const id of scIds(t)) { const o = S.out.find(x => !x.zu && x.pr === p && x.itemId === id && !got.has(x.id));
        if (!o) scZeile((BY[id] ? BY[id].n : 'Unbekannter Code') + ': nicht offen auf diesem Projekt'); else { got.add(o.id); scZeile(BY[id].n, true); } } },
      () => { let n = 0; for (const o of S.out) if (got.has(o.id)) { zurueck(o); n++; } const rest = S.out.filter(o => !o.zu && o.pr === p).length; fertig(n ? `${n} zurück${rest ? ', ' + rest + ' noch offen' : ', alles da'}` : ''); bProjekt(p); }); },
});
let ZU = null;
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const f = A[el.dataset.a]; if (f) f(el.dataset, el, e); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { F.q = t.value; const cmd = befehl(F.q); let l = IT; if (F.kat) l = l.filter(i => i.k === F.kat); if (F.st) l = l.filter(i => F.st === 'foto' ? !i.b : i.st === F.st);
    const CT = { mit: 'Mitnehmen', defekt: 'Defekt melden', fehlt: 'Fehlt melden', zurueck: 'Zurückbuchen', ok: 'Als geprüft bestätigen' };
    $('#cmd').innerHTML = cmd ? `<button class="befehl" data-a="befehl"><i>${CT[cmd.art]}</i><span>${esc(cmd.i.n)}${cmd.pr ? ' · ' + esc(cmd.pr) : ''}</span></button>` : '';
    $('#raster').innerHTML = raster(cmd ? [cmd.i] : suche(F.q, l)); }
  else if (t.id === 'wQ') { WF.q = t.value; let l = WF.kat ? IT.filter(i => i.k === WF.kat) : IT; $('#wL').innerHTML = werteZeilen(WF.q ? suche(WF.q, l) : l); }
  else if (t.id === 'pkSatz' && PK) { PK.satz = t.value; clearTimeout(PK.tm); PK.tm = setTimeout(() => { const e = $('#pkErk'); if (e && PK) { PK.c = t.value.trim() ? DENKEN.verstehe(t.value, heute(), projektListe()) : null; e.innerHTML = erkanntZeile(PK.c); } }, 160); }
  else if (t.id === 'pkQ' && PK) { PK.suche = t.value; pkSucheZeichne(); }
  else if (t.id === 'pkPr' && PK) PK.pr = t.value.trim();
  else if ((t.id === 'pkVon' || t.id === 'pkBis') && PK) { pkLesen(); if (t.id === 'pkVon' && PK.bis < PK.von) PK.bis = PK.von; pkZeichne(); }
  else if (t.id === 'coQ') { CO.q = t.value; coZeichne(); }
  else if (t.id === 'coVon' || t.id === 'coBis') { CO.von = $('#coVon').value || heute(); CO.bis = $('#coBis').value; if (CO.bis && CO.bis < CO.von) { CO.bis = CO.von; $('#coBis').value = CO.von; } coZeichne(); }
  else if (t.id === 'meQ') { ME.suche = t.value; $('#meListe').innerHTML = suche(ME.suche, IT).slice(0, 40).map(k => `<button class="pick" data-a="meWahl" data-id="${k.id}">${bild(k)}<div style="min-width:0"><b>${esc(k.n)}</b><small>${KAT[k.k]}</small></div><span></span></button>`).join(''); }
  else if (t.id === 'neN') neTipp();
  else if (t.id === 'snQ') { SN.q = t.value; snZeichne(); }
  else if (t.id === 'neK') NE.auto = false;
});
document.addEventListener('change', e => { if (e.target.id === 'stSel') { F.st = e.target.value; zeichne(); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') zuBlatt();
  if (e.key === 'Enter' && e.target.id === 'q') { const c = befehl(F.q); if (c) A.befehl(); }
  if (e.key === 'Enter' && e.target.id === 'ichN') A.nameOk();
  if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'pkSatz') { e.preventDefault(); pkMachen(); }
  if (e.key === 'Enter' && e.target.id === 'bedN' && e.target.value.trim()) { if (!brauchtName(() => {})) return; S.bed.push({ id: uid(), t: e.target.value.trim(), wer: S.me, ts: Date.now(), st: 'offen', zu: null }); fertig('Notiert'); const f = $('#bedN'); f && f.focus(); }
});
function weg() {
  const h = location.hash.replace(/^#\/?/, '');
  if (h.startsWith('g/')) { VIEW = 'bestand'; zeichne(); bGeraet(decodeURIComponent(h.slice(2))); }
  else if (h.startsWith('k/')) { VIEW = 'bestand'; zeichne(); bSet(decodeURIComponent(h.slice(2))); }
  else if (['heute', 'bestand', 'inventur', 'einkauf', 'mieten', 'projekte', 'mehr', 'werte', 'planung'].includes(h)) geh(h, true);
  else geh('heute', true);
}
window.addEventListener('hashchange', weg);
let BREIT = matchMedia('(min-width:1000px)').matches;
window.addEventListener('resize', () => { const b = matchMedia('(min-width:1000px)').matches; if (b !== BREIT) { BREIT = b; if (VIEW === 'planung') zeichne(true); } });

/* ---------- Grundbestand oder Sicherung in eine leere Datenbank ---------- */
function einspielen(d, still) {
  if (!d || d.v !== 2 || !Array.isArray(d.items)) return toast('Das ist keine Inventar-Sicherung');
  if (!istAdmin()) return toast('Nur Admins spielen einen Grundbestand ein');
  if (Object.keys(S.items).length) return toast('Die Datenbank ist nicht leer. Einspielen geht nur in eine leere Datenbank.');
  if (!still && !confirm(`Grundbestand einspielen: ${d.items.filter(i => !i.arch).length} Positionen, ${(d.mel || []).length} Meldungen, ${(d.miet || []).length} Mietanlässe. Weiter?`)) return;
  for (const i of d.items) S.items[i.id] = i;
  S.werte = d.werte || {}; S.out = d.out || []; S.mel = d.mel || []; S.ev = (d.ev || []).map(e => e.id ? e : { ...e, id: 'e' + e.ts + Math.random().toString(36).slice(2, 6) });
  S.bed = d.bed || []; S.sets = d.sets || []; S.mk = d.mietkat || []; S.miet = d.miet || []; S.inv = d.inv || { start: '' };
  for (const [k, v] of d.fotos || []) fotoSichern(k, v);
  log('', 'ok', 'Grundbestand eingespielt (' + (d.stand || '') + ')'); fertig('Grundbestand eingespielt'); geh('heute');
}
// Nur in lokalen Testkopien (dort liegt der Grundbestand als window.GB): Einspielen ohne Dateiauswahl
if (window.GB) window.MF_TEST = { einspielen: () => einspielen(window.GB, true), stand: () => ({ items: Object.keys(S.items).length, werte: Object.keys(S.werte).length, mel: S.mel.length, out: S.out.length, miet: S.miet.length, mk: S.mk.length, bed: S.bed.length, sets: S.sets.length, team: S.team.length, rolle: S.rolle, bereit: BEREIT }) };


/* ---------- Wochenblatt: der Stand der Woche für den Chef, zum Teilen oder als PDF ---------- */
function wochenDaten() {
  const h = heute(), d = new Date(h + 'T12:00'), mo = plusT(h, -((d.getDay() + 6) % 7)), so = plusT(mo, 6), naechste = plusT(so, 7);
  const kw = (() => { const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const t = x.getUTCDay() || 7; x.setUTCDate(x.getUTCDate() + 4 - t); const j = new Date(Date.UTC(x.getUTCFullYear(), 0, 1)); return Math.ceil(((x - j) / 864e5 + 1) / 7); })();
  const P = projektSpannen().filter(p => p.b >= mo && p.a <= naechste).sort((a, b) => a.a.localeCompare(b.a));
  const tage30 = Array.from({ length: 30 }, (_, k) => plusT(h, k - 29)), eng = auslastung(tage30).filter(r => r.eng);
  const ueber = S.out.filter(o => !o.zu && o.bis && o.bis < h && BY[o.itemId]);
  const def = IT.filter(i => i.def), feh = IT.filter(i => i.fehlt);
  const v4 = plusT(h, -28), miet4 = S.miet.filter(m => m.d >= v4 && m.d <= h && m.st === 'sicher'), mk4 = miet4.reduce((s, m) => s + mietPreis(m), 0);
  const kauf = mietKat().map(k => ({ k, r: mietRechne(k) })).filter(x => x.r.urteil === 'kaufen' || x.r.urteil === 'pruefen');
  const offenB = S.bed.filter(b => b.st === 'offen'), best = S.bed.filter(b => b.st === 'bestellt');
  return { kw, mo, so, naechste, P, eng, ueber, def, feh, miet4, mk4, kauf, offenB, best, erf: IT.filter(erfasst).length };
}
function bWochenblatt() {
  const w = wochenDaten();
  const L = (t, l) => l.length ? `<h2 style="font-size:16px">${t} <small>${l.length}</small></h2><ul class="verlauf">${l.map(x => `<li><div>${x}</div></li>`).join('')}</ul>` : '';
  blatt(`Wochenblatt KW ${w.kw}`, `<p class="tipp" style="margin:0 0 10px">${tag(w.mo)} bis ${tag(w.so)}, mit Ausblick auf die nächste Woche</p>
    <div class="zahlen" style="grid-template-columns:repeat(3,minmax(0,1fr))"><button><b class="num">${w.P.length}</b><span>Projekte</span></button><button><b class="num">${w.ueber.length + w.def.length + w.feh.length}</b><span>offene Probleme</span></button><button><b class="num" style="font-size:clamp(20px,5vw,30px)">${eur(w.mk4)}</b><span>Miete, 4 Wochen</span></button></div>
    ${L('Projekte', w.P.map(p => `<b>${esc(p.pr)}</b> · ${p.a === p.b ? tag(p.a) : tag(p.a) + ' bis ' + tag(p.b)}${p.eigen ? ' · ' + p.eigen + ' eigene Teile' : ''}${p.miet.length ? ' · ' + p.miet.length + ' gemietet' : ''}`))}
    ${L('Überfällig', w.ueber.map(o => `<b>${esc(BY[o.itemId].n)}</b> · ${esc(o.pr)} · seit ${tag(o.bis)}${o.wer ? ' · ' + esc(o.wer) : ''}`))}
    ${L('Defekt', w.def.map(i => `<b>${esc(i.n)}</b>${i.def > 1 ? ' · ' + i.def + ' Stück' : ''} · ${esc((S.mel.find(m => !m.zu && m.itemId === i.id && m.art !== 'fehlt') || {}).note || '')}`))}
    ${L('Fehlt', w.feh.map(i => `<b>${esc(i.n)}</b>${i.fehlt > 1 ? ' · ' + i.fehlt + ' Stück' : ''}`))}
    ${L('Engpässe, letzte 30 Tage', w.eng.map(r => `<b>${esc(r.i.n)}</b> · an ${r.eng} ${r.eng === 1 ? 'Tag' : 'Tagen'} mehr gebraucht, als im Bestand`))}
    ${L('Gemietet, letzte 4 Wochen', w.miet4.map(m => `<b>${esc((S.mk.find(k => k.id === m.g) || {}).n || 'Miete')}</b> · ${esc(m.pr || '')} · ${mietPreis(m) ? eur(mietPreis(m)) : 'Preis fehlt'}`))}
    ${L('Kaufen statt mieten', w.kauf.map(x => `<b>${esc(x.k.n)}</b> · ${URT[x.r.urteil][0]} · ${x.r.tS} belegte Miettage in 12 Monaten, Kauf ${eur(x.k.kauf)}`))}
    ${L('Einkauf', [...w.offenB.map(b => `<b>${esc(b.t)}</b> · zu besorgen`), ...w.best.map(b => `<b>${esc(b.t)}</b> · bestellt ${b.ts ? tag(isoTag(b.ts)) : ''}`)])}
    <p class="notiz">Inventur: ${w.erf} von ${IT.length} Positionen erfasst.</p>`,
    `<button class="kn" data-a="wbTeilen">Als Text teilen</button><button class="kn haupt gross" data-a="wbDruck">Als PDF</button>`);
}
function wochenText() {
  const w = wochenDaten(), Z = (t, l) => l.length ? `\n\n${t}\n` + l.map(x => '• ' + x).join('\n') : '';
  return `Mainfilm Equipment, Wochenblatt KW ${w.kw} (${tag(w.mo)} bis ${tag(w.so)})` +
    Z('Projekte', w.P.map(p => `${p.pr}: ${p.a === p.b ? tag(p.a) : tag(p.a) + ' bis ' + tag(p.b)}${p.eigen ? ', ' + p.eigen + ' eigene Teile' : ''}${p.miet.length ? ', ' + p.miet.length + ' gemietet' : ''}`)) +
    Z('Überfällig', w.ueber.map(o => `${BY[o.itemId].n} (${o.pr}, seit ${tag(o.bis)})`)) + Z('Defekt', w.def.map(i => i.n)) + Z('Fehlt', w.feh.map(i => i.n)) +
    Z('Engpässe, letzte 30 Tage', w.eng.map(r => `${r.i.n}: ${r.eng} ${r.eng === 1 ? 'Tag' : 'Tage'}`)) + `\n\nMiete letzte 4 Wochen: ${eur(w.mk4)}` +
    Z('Kaufen statt mieten', w.kauf.map(x => `${x.k.n}: ${URT[x.r.urteil][0]}`)) + Z('Einkauf', [...w.offenB.map(b => b.t + ' (zu besorgen)'), ...w.best.map(b => b.t + ' (bestellt)')]) +
    `\n\nInventur: ${w.erf} von ${IT.length} erfasst.`;
}
function wochenDruck() {
  const w = wochenDaten(); let e = $('.liste'); if (!e) { e = document.createElement('div'); e.className = 'liste'; document.body.appendChild(e); }
  const T = (t, kopf, l) => l.length ? `<h2>${t} <span>${l.length}</span></h2><table><thead><tr>${kopf.map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>${l.map(z => `<tr>${z.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
  e.innerHTML = `<header><div><small>Mainfilm · Equipment</small><h1>Wochenblatt KW ${w.kw}</h1></div><div class="r"><b>${tag(w.mo)} bis ${tag(w.so)} ${new Date().getFullYear()}</b><br>Stand ${tag(heute())}</div></header>
    <div class="summen"><div><span>Projekte</span><b>${w.P.length}</b></div><div><span>Offene Probleme</span><b>${w.ueber.length + w.def.length + w.feh.length}</b></div><div><span>Miete, 4 Wochen</span><b>${eurc(w.mk4)}</b></div></div>
    ${T('Projekte', ['Projekt', 'Zeitraum', 'Eigene Teile', 'Gemietet'], w.P.map(p => [esc(p.pr), p.a === p.b ? tag(p.a) : tag(p.a) + ' bis ' + tag(p.b), p.eigen || '–', p.miet.length || '–']))}
    ${T('Überfällig', ['Gerät', 'Projekt', 'Fällig seit', 'Wer'], w.ueber.map(o => [esc(BY[o.itemId].n), esc(o.pr), tag(o.bis), esc(o.wer || '')]))}
    ${T('Defekt und fehlend', ['Gerät', 'Was', 'Menge', ''], [...w.def.map(i => [esc(i.n), 'defekt', i.def, '']), ...w.feh.map(i => [esc(i.n), 'fehlt', i.fehlt, ''])])}
    ${T('Engpässe, letzte 30 Tage', ['Gerät', 'Tage', 'Im Bestand', ''], w.eng.map(r => [esc(r.i.n), r.eng, r.i.q, '']))}
    ${T('Kaufen statt mieten', ['Gerät', 'Urteil', 'Belegte Miettage', 'Kaufpreis'], w.kauf.map(x => [esc(x.k.n), URT[x.r.urteil][0], x.r.tS, eur(x.k.kauf)]))}
    ${T('Einkauf', ['Was', 'Stand', '', ''], [...w.offenB.map(b => [esc(b.t), 'zu besorgen', '', '']), ...w.best.map(b => [esc(b.t), 'bestellt', '', ''])])}
    <footer>Inventur: ${w.erf} von ${IT.length} Positionen erfasst. Erstellt mit dem Mainfilm Inventar.</footer>`;
  document.body.dataset.druck = 'liste'; setTimeout(() => window.print(), 80);
}

/* ---------- Team ---------- */
function teamSchreiben(mail, felder, neu) {
  const alt = S.team.find(x => x.id === mail);
  const daten = neu || !alt ? { ...felder } : felder;
  DB.schreiben([{ c: 'team', id: mail, typ: neu || !alt ? 'set' : 'upd', data: daten }]);
  empfang('team', [{ typ: 'mod', id: mail, data: { ...(neu ? {} : alt || {}), ...felder, id: mail } }]);
  if (mail === S.mail && felder.name) S.me = felder.name;
}

/* ---------- Neupreis eines Geräts (nur Admins) ---------- */
function bWert(id) {
  const i = BY[id] || S.items[id]; if (!i || !istAdmin()) return; const w = S.werte[id] || {};
  blatt('Neupreis', `<p style="margin-top:0"><b>${esc(i.n)}</b>${i.q > 1 ? ' · ' + i.q + ' Stück' : ''}</p>
    <label class="feld">Neupreis pro Stück in Euro, brutto<input id="wP" inputmode="decimal" value="${w.p != null ? String(w.p).replace('.', ',') : ''}" placeholder="z. B. 249,00"></label>
    <label class="feld">Art<select id="wArt">${Object.entries(WART).map(([k, l]) => `<option value="${k}" ${(w.art || 'eigen') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="feld">Quelle<input id="wQu" value="${esc(w.quelle || '')}" placeholder="z. B. Thomann, Rechnung 2025" autocomplete="off"></label>
    <label class="feld">Link<input id="wUrl" type="url" value="${esc(w.url || '')}" placeholder="https://" autocomplete="off"></label>
    ${w.notiz ? `<p class="notiz">${esc(w.notiz)}</p>` : ''}${w.am ? `<p class="notiz">Zuletzt geändert ${tag(isoTag(w.am))}${w.von ? ' von ' + esc(w.von) : ''}</p>` : ''}`,
    `<button class="kn haupt gross" data-a="wertOk" data-id="${id}">Speichern</button>`);
}

/* ---------- Versicherungsliste zum Drucken oder als PDF ---------- */
function versicherungsliste() {
  const s = werteSumme(); let e = $('.liste'); if (!e) { e = document.createElement('div'); e.className = 'liste'; document.body.appendChild(e); }
  const gr = Object.keys(KAT).map(k => [k, IT.filter(i => i.k === k).sort((a, b) => a.n.localeCompare(b.n))]).filter(([, l]) => l.length);
  const z = i => { const w = S.werte[i.id] || {}; return `<tr><td><b>${esc(i.n)}</b>${i.m ? `<br><span>${esc(i.m)}</span>` : ''}</td><td>${esc(i.sn || '')}</td><td class="r">${i.q}</td><td class="r">${w.p ? eurc(w.p) : '–'}</td><td class="r">${w.p ? eurc(w.p * i.q) : '–'}</td><td>${i.zust ? ZU_L[i.zust] : i.st === 'defekt' ? 'Defekt' : 'in Ordnung'}${w.art === 'richtwert' || /Richtwert/.test(w.quelle || '') ? '<br><span>Wert geschätzt</span>' : ''}</td></tr>`; };
  e.innerHTML = `<header><div><small>Mainfilm · Equipment</small><h1>Bestandsliste für die Versicherung</h1></div><div class="r"><b>Stand ${tag(heute())} ${new Date().getFullYear()}</b><br>${IT.length} Positionen · ${IT.reduce((n, i) => n + i.q, 0)} Stück</div></header>
    <div class="summen"><div><span>Neuwert gesamt</span><b>${eurc(s.ges)}</b></div><div><span>davon ohne Defektes</span><b>${eurc(s.ohne)}</b></div></div>
    ${gr.map(([k, l]) => `<h2>${KAT[k]} <span>${eurc(l.reduce((n, i) => n + ((S.werte[i.id] || {}).p || 0) * i.q, 0))}</span></h2><table><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"><col class="c5"><col class="c6"></colgroup><thead><tr><th>Gerät</th><th>Seriennummer</th><th class="r">Menge</th><th class="r">Neupreis</th><th class="r">Summe</th><th>Zustand</th></tr></thead><tbody>${l.map(z).join('')}</tbody></table>`).join('')}
    <footer>Neupreise brutto pro Stück, Stand ${tag(heute())} ${new Date().getFullYear()}. „Wert geschätzt“ heißt: nach einem vergleichbaren Produkt angesetzt, Quelle in der App beim Gerät. Erstellt mit dem Mainfilm Inventar.</footer>`;
  document.body.dataset.druck = 'liste'; setTimeout(() => window.print(), 80);
}
window.addEventListener('afterprint', () => { delete document.body.dataset.druck; });

/* ---------- Einträge aus der Zeit vor der gemeinsamen Liste (Gerätespeicher mfinv.v1) ---------- */
let ALT = null;
function altStand() {
  if (!BEREIT || !S.rolle || !Object.keys(S.items).length) return null;
  try { if (localStorage.getItem('mfinv.v1.erledigt')) return null; } catch (e) { return null; }
  let O; try { O = JSON.parse(localStorage.getItem('mfinv.v1')); } catch (e) {} if (!O || !O.init) return null;
  if (!ALT || ALT.O !== O) ALT = altPlan(O);
  return ALT.n ? ALT : null;
}
function altPlan(O) {
  const P = { O, items: [], neu: [], out: [], mel: [], melZu: [], ev: [], bed: [], bedSt: [], miet: [], mk: [], mkp: [], sets: [], ivd: [], fotos: [] };
  const nameIdx = {}; for (const i of Object.values(S.items)) nameIdx[norm(i.n)] = i.id;
  for (const [id, pa] of Object.entries(O.it || {})) { const i = S.items[id]; if (!i) continue; const f = {};
    for (const [k, v] of Object.entries(pa)) if (stab(v) !== stab(i[k]) && !(v === '' && i[k] === undefined)) f[k] = v;
    if (Object.keys(f).length) P.items.push({ id, f }); }
  for (const n of O.neu || []) if (!S.items[n.id] && !nameIdx[norm(n.n)]) P.neu.push(n);
  const ids = new Set(Object.keys(S.items)); for (const n of P.neu) ids.add(n.id);
  for (const o of O.out || []) if (!String(o.id).startsWith('s-') && !S.out.some(x => x.id === o.id) && ids.has(o.itemId)) P.out.push(o);
  for (const m of O.mel || []) { const s = S.mel.find(x => x.id === m.id);
    if (!s && !/^(s-|k-)/.test(String(m.id)) && ids.has(m.itemId)) P.mel.push(m); else if (s && !s.zu && m.zu) P.melZu.push(m); }
  for (const e of O.ev || []) if (ids.has(e.itemId) && !S.ev.some(x => x.ts === e.ts && x.itemId === e.itemId && x.txt === e.txt)) P.ev.push(e);
  const STU = ['offen', 'bestellt', 'da'];
  for (const b of O.bed || []) { const s = S.bed.find(x => x.id === b.id);
    if (!s && !String(b.id).startsWith('s-')) P.bed.push(b); else if (s && STU.indexOf(b.st) > STU.indexOf(s.st)) P.bedSt.push(b); }
  const mkMap = {}; for (const k of O.mk || []) { const da = S.mk.find(x => x.id === k.id || norm(x.n) === norm(k.n)); if (da) mkMap[k.id] = da.id; else P.mk.push(k); }
  for (const m of O.miet || []) if (!S.miet.some(x => x.id === m.id)) P.miet.push({ ...m, g: mkMap[m.g] || m.g });
  for (const [id, pr] of Object.entries(O.mkp || {})) { const k = S.mk.find(x => x.id === id); if (k && ((pr.miete && pr.miete !== k.miete) || (pr.kauf && pr.kauf !== k.kauf))) P.mkp.push({ id, ...pr }); }
  for (const x of O.sets || []) if (!S.sets.some(y => y.id === x.id || norm(y.n) === norm(x.n))) P.sets.push(x);
  for (const id of Object.keys((O.inv || {}).done || {})) if (S.items[id] && !S.items[id].ivd && !P.ivd.includes(id)) P.ivd.push(id);
  P.n = P.items.length + P.neu.length + P.out.length + P.mel.length + P.melZu.length + P.ev.length + P.bed.length + P.bedSt.length + P.miet.length + P.mk.length + P.mkp.length + P.sets.length + P.ivd.length;
  const T = [[P.out.length, 'Buchung', 'Buchungen'], [P.mel.length + P.melZu.length, 'Meldung', 'Meldungen'], [P.items.length, 'Geräteänderung', 'Geräteänderungen'], [P.neu.length, 'neues Gerät', 'neue Geräte'], [P.bed.length + P.bedSt.length, 'Einkauf', 'Einkäufe'], [P.miet.length + P.mk.length + P.mkp.length, 'Mietangabe', 'Mietangaben'], [P.sets.length, 'Set', 'Sets'], [P.ivd.length, 'Inventur-Häkchen', 'Inventur-Häkchen'], [P.ev.length, 'Verlaufszeile', 'Verlaufszeilen']].filter(x => x[0]);
  P.text = T.map(x => x[0] + ' ' + (x[0] === 1 ? x[1] : x[2])).join(', ');
  return P;
}
function altZeigen(O, fotos) {
  ALT = altPlan(O); ALT.fotos = fotos || [];
  if (!ALT.n) { try { localStorage.setItem('mfinv.v1.erledigt', String(Date.now())); } catch (e) {} ALT = null; zeichne(); return toast('Alles davon steht schon in der gemeinsamen Liste', true); }
  const nm = id => esc((S.items[id] || ALT.neu.find(n => n.id === id) || {}).n || id);
  const L = (t, l) => l.length ? `<h2 style="font-size:16px">${t} <small>${l.length}</small></h2><ul class="verlauf">${l.slice(0, 40).map(x => `<li><div>${x}</div></li>`).join('')}${l.length > 40 ? `<li><div>und ${l.length - 40} weitere</div></li>` : ''}</ul>` : '';
  blatt('Vom Gerät übernehmen', `<p style="margin-top:0">Diese Einträge wurden auf diesem Gerät gemacht, bevor es die gemeinsame Liste gab. Was schon drinsteht, ist herausgefiltert.</p>
    ${L('Geräteänderungen', ALT.items.map(x => `<b>${nm(x.id)}</b>: ${esc(Object.entries(x.f).map(([k, v]) => ({ q: 'Menge', n: 'Name', ort: 'Standort', sn: 'Seriennummer', notiz: 'Notiz', zust: 'Zustand', mangel: 'Mangel', arch: 'ausgebucht', nutz: 'Einsatz', eig: 'Gehört', m: 'Modell', k: 'Kategorie', b: 'Foto', frage: 'Rückfrage', z: 'geprüft', lc: 'geprüft am' }[k] || k) + ' → ' + (typeof v === 'boolean' ? (v ? 'ja' : 'nein') : k === 'zust' ? (ZU_L[v] || v) : k === 'b' ? 'eigenes Foto' : String(v))).join(', '))}`))}
    ${L('Neue Geräte', ALT.neu.map(n => `<b>${esc(n.n)}</b> · ${KAT[n.k] || ''}${n.q > 1 ? ' · ' + n.q + ' Stück' : ''}`))}
    ${L('Buchungen', ALT.out.map(o => `<b>${nm(o.itemId)}</b> · ${esc(o.pr || 'ohne Projekt')} · ${tag(o.von)}${o.zu ? ', zurück' : ', noch unterwegs'}`))}
    ${L('Meldungen', [...ALT.mel.map(m => `<b>${nm(m.itemId)}</b> · ${m.art === 'fehlt' ? 'fehlt' : 'defekt'}${m.zu ? ', erledigt' : ''}${m.note ? ' · ' + esc(m.note) : ''}`), ...ALT.melZu.map(m => `<b>${nm(m.itemId)}</b> · als ${esc(m.wie || 'erledigt')} abgeschlossen`)])}
    ${L('Einkauf', [...ALT.bed.map(b => `<b>${esc(b.t)}</b> · ${esc(b.st)}`), ...ALT.bedSt.map(b => `<b>${esc(b.t)}</b> · jetzt ${esc(b.st)}`)])}
    ${L('Mieten', [...ALT.mk.map(k => `<b>${esc(k.n)}</b> · neues Mietgerät`), ...ALT.miet.map(m => `<b>${esc((S.mk.find(k => k.id === m.g) || ALT.mk.find(k => k.id === m.g) || {}).n || 'Mietgerät')}</b> · ${tag(m.d)}${m.pr ? ' · ' + esc(m.pr) : ''}`), ...ALT.mkp.map(p => `<b>${esc((S.mk.find(k => k.id === p.id) || {}).n)}</b> · Preise geändert`)])}
    ${L('Sets', ALT.sets.map(x => `<b>${esc(x.n)}</b> · ${x.items.length} Positionen`))}
    ${ALT.ivd.length || ALT.ev.length ? `<p class="notiz">${[ALT.ivd.length ? (ALT.ivd.length === 1 ? 'Ein Gerät bekommt' : ALT.ivd.length + ' Geräte bekommen') + ' das Inventur-Häkchen' : '', ALT.ev.length ? (ALT.ev.length === 1 ? 'eine Zeile geht' : ALT.ev.length + ' Zeilen gehen') + ' in den Verlauf' : ''].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase())}.</p>` : ''}`,
    `<button class="kn" data-a="altWeg">Nicht übernehmen</button><button class="kn haupt gross" data-a="altOk">Übernehmen</button>`);
}
function altUebernehmen() {
  const P = ALT; if (!P) return;
  for (const x of P.items) patch(x.id, x.f);
  for (const n of P.neu) { const { id, ...r } = n; S.items[id] = { id, ...r, ang: r.ang || Date.now() }; }
  for (const o of P.out) S.out.push({ ...o });
  for (const m of P.mel) S.mel.push({ ...m });
  for (const m of P.melZu) { const s = S.mel.find(x => x.id === m.id); if (s) { s.zu = m.zu; s.wie = m.wie || 'erledigt'; } }
  for (const e of P.ev) S.ev.push({ ...e, id: e.id || 'a' + e.ts.toString(36) + Math.random().toString(36).slice(2, 6) });
  S.ev.sort((a, b) => a.ts - b.ts);
  for (const b of P.bed) S.bed.push({ ...b });
  for (const b of P.bedSt) { const s = S.bed.find(x => x.id === b.id); if (s) Object.assign(s, { st: b.st, zu: b.zu || s.zu || null, inv: b.inv || s.inv || 0 }); }
  for (const k of P.mk) S.mk.push({ ...k });
  for (const m of P.miet) S.miet.push({ ...m });
  for (const p of P.mkp) { const k = S.mk.find(x => x.id === p.id); if (k) { if (p.miete) k.miete = p.miete; if (p.kauf) k.kauf = p.kauf; } }
  for (const x of P.sets) S.sets.push({ ...x });
  for (const id of P.ivd) patch(id, { ivd: (P.O.inv.done[id] > 1 ? P.O.inv.done[id] : Date.now()) });
  // Fotos, auf die sich die übernommenen Einträge beziehen
  const fk = new Set([...P.items.map(x => x.f.b), ...P.neu.map(n => n.b), ...P.mel.map(m => m.foto ? 'idb:' + m.foto : '')].filter(b => b && b.startsWith('idb:')).map(b => b.slice(4)));
  const extra = new Map(P.fotos || []); for (const k of fk) { const v = FOTO.get(k) || extra.get(k); if (v) fotoSichern(k, v); }
  if (!S.me && P.O.me) S.me = P.O.me;
  try { localStorage.setItem('mfinv.v1.erledigt', String(Date.now())); } catch (e) {}
  const n = P.n; ALT = null; zuBlatt(true); fertig(n + ' Einträge übernommen');
}

/* ---------- Anmeldung ---------- */
const FEHLER = {
  'auth/invalid-credential': 'E-Mail oder Passwort stimmt nicht.', 'auth/wrong-password': 'E-Mail oder Passwort stimmt nicht.', 'auth/user-not-found': 'E-Mail oder Passwort stimmt nicht.',
  'auth/email-already-in-use': 'Für diese E-Mail gibt es schon ein Konto. Bitte anmelden.', 'auth/weak-password': 'Das Passwort braucht mindestens 6 Zeichen.',
  'auth/invalid-email': 'Diese E-Mail-Adresse ist ungültig.', 'auth/missing-password': 'Bitte ein Passwort eingeben.', 'auth/too-many-requests': 'Zu viele Versuche. Bitte ein paar Minuten warten.',
  'auth/network-request-failed': 'Keine Verbindung. Bitte Netz prüfen.', 'permission-denied': 'Keine Berechtigung.', 'unavailable': 'Keine Verbindung zur Datenbank.'
};
const fehlerText = e => FEHLER[e && e.code] || (e && e.message) || 'Das hat nicht geklappt.';
let TOR = 'an';
function tor(html) {
  let t = $('#tor'); if (!t) { t = document.createElement('div'); t.id = 'tor'; document.body.appendChild(t); }
  document.body.classList.add('tor-offen'); zuBlatt(true);
  t.innerHTML = `<div class="tor-k"><div class="logo"><small>Mainfilm · Equipment</small>Inventar</div>${html}</div>`;
  const f = t.querySelector('input'); if (f && matchMedia('(pointer:fine)').matches) setTimeout(() => f.focus(), 60);
}
function torWeg() { document.body.classList.remove('tor-offen'); const t = $('#tor'); if (t) t.remove(); }
function torZeigen(modus, mail) {
  TOR = modus; const m = esc(mail || ($('#tMail') || {}).value || localStorage.getItem('mfinv.mail') || '');
  if (modus === 'laden') return tor(`<p class="tor-laden"><span class="puls"></span>${esc(mail || 'Inventar lädt')}</p>`);
  if (modus === 'fehler') return tor(`<h1 class="titel">Keine Verbindung</h1><p>${esc(mail)}</p><button class="kn haupt gross voll" data-a="tNeuLaden">Nochmal versuchen</button>`);
  if (modus === 'an' || modus === 'neu') return tor(`<h1 class="titel">${modus === 'an' ? 'Anmelden' : 'Erstes Mal'}</h1>
    ${modus === 'neu' ? '<p>Lege dein Passwort fest. Das geht mit der E-Mail, die ein Admin für dich freigeschaltet hat.</p>' : ''}
    <form onsubmit="return false"><label class="feld">E-Mail<input id="tMail" type="email" inputmode="email" autocomplete="username" autocapitalize="off" value="${m}"></label>
    <label class="feld">Passwort<input id="tPw" type="password" autocomplete="${modus === 'an' ? 'current-password' : 'new-password'}" enterkeyhint="go"></label>
    ${modus === 'neu' ? '<label class="feld">Passwort wiederholen<input id="tPw2" type="password" autocomplete="new-password" enterkeyhint="go"></label>' : ''}
    <p class="tor-fehler" id="tFehler" role="alert"></p>
    <button class="kn haupt gross voll" data-a="${modus === 'an' ? 'tAn' : 'tReg'}">${modus === 'an' ? 'Anmelden' : 'Konto anlegen'}</button></form>
    <div class="tor-unten">${modus === 'an' ? '<button class="kn leise voll" data-a="tNeu">Zum ersten Mal hier? Passwort festlegen</button><button class="kn leise voll" data-a="tVergessen">Passwort vergessen</button>' : '<button class="kn leise voll" data-a="tLogin">Ich habe schon ein Passwort</button>'}</div>`);
  if (modus === 'bestaetigen') return tor(`<h1 class="titel">Fast fertig</h1><p>Wir haben dir eine E-Mail an <b>${m}</b> geschickt. Tipp auf den Link darin und komm dann hierher zurück.</p><p class="tor-fehler" id="tFehler" role="alert"></p>
    <button class="kn haupt gross voll" data-a="tPruef">Ich habe bestätigt</button><div class="tor-unten"><button class="kn leise voll" data-a="tNochmal">E-Mail nochmal schicken</button><button class="kn leise voll" data-a="tAb">Andere E-Mail</button></div>`);
  if (modus === 'einrichten') return tor(`<h1 class="titel">Willkommen</h1><p>Die Datenbank ist neu. Du bist die erste Person und wirst Admin: Du schaltest danach das Team frei und spielst den Grundbestand ein.</p>
    <label class="feld">Dein Vorname<input id="tName" autocomplete="given-name" value="${esc(S.me || localStorage.getItem('mfinv.name') || '')}"></label><p class="tor-fehler" id="tFehler" role="alert"></p>
    <button class="kn haupt gross voll" data-a="tEinrichten">Als Admin einrichten</button><div class="tor-unten"><button class="kn leise voll" data-a="tAb">Abmelden</button></div>`);
  if (modus === 'gesperrt') return tor(`<h1 class="titel">Noch nicht freigeschaltet</h1><p><b>${m}</b> steht noch nicht auf der Teamliste${mail === 'gesperrt' ? ' oder wurde gesperrt' : ''}. Ein Admin schaltet dich unter Mehr › Team frei, danach hier nochmal prüfen.</p><p class="tor-fehler" id="tFehler" role="alert"></p>
    <button class="kn haupt gross voll" data-a="tPruef">Nochmal prüfen</button><div class="tor-unten"><button class="kn leise voll" data-a="tAb">Abmelden</button></div>`);
}
async function torSenden(was) {
  const f = $('#tFehler'), mail = ($('#tMail').value || '').trim().toLowerCase(), pw = ($('#tPw') || {}).value || ''; f.textContent = '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { $('#tMail').focus(); f.textContent = 'Bitte deine E-Mail eingeben.'; return; }
  try { localStorage.setItem('mfinv.mail', mail); } catch (e) {}
  const kn = $$('#tor .kn'); kn.forEach(b => b.disabled = true);
  try {
    if (was === 'vergessen') { await DB.passwortVergessen(mail); f.textContent = ''; toast('Link zum Zurücksetzen ist unterwegs an ' + mail, true); }
    else if (was === 'neu') { if (pw.length < 6) throw { code: 'auth/weak-password' }; if (pw !== $('#tPw2').value) throw { message: 'Die beiden Passwörter sind nicht gleich.' }; await DB.registrieren(mail, pw); }
    else { if (!pw) throw { code: 'auth/missing-password' }; await DB.anmelden(mail, pw); }
  } catch (e) { f.textContent = fehlerText(e); }
  kn.forEach(b => b.disabled = false);
}
let ANM_LAUF = 0;
async function anmeldung(u) {
  const lauf = ++ANM_LAUF;
  if (!u) { BEREIT = false; return torZeigen('an'); }
  if (!u.ok) { S.mail = u.mail; return torZeigen('bestaetigen', u.mail); }
  if (BEREIT && S.mail === u.mail) return;
  S.mail = u.mail; try { localStorage.setItem('mfinv.mail', u.mail); } catch (e) {}
  torZeigen('laden', 'Anmeldung wird geprüft');
  let m = null, cache = null;
  try { cache = JSON.parse(localStorage.getItem('mfinv.ich') || 'null'); } catch (e) {}
  try { m = await DB.mitglied(u.mail); } catch (e) { m = cache && cache.mail === u.mail ? cache : undefined; }
  if (lauf !== ANM_LAUF) return;
  if (m === undefined) return torZeigen('fehler', 'Beim ersten Öffnen braucht die App Netz. Danach geht sie auch ohne.');
  if (!m || m.aktiv === false) {
    let setup = true; try { setup = await DB.setupDa(); } catch (e) {}
    try { localStorage.removeItem('mfinv.ich'); } catch (e) {}
    return torZeigen(setup ? 'gesperrt' : 'einrichten', m ? 'gesperrt' : u.mail);
  }
  try { localStorage.setItem('mfinv.ich', JSON.stringify({ ...m, mail: u.mail })); } catch (e) {}
  S.rolle = m.rolle; S.me = m.name || localStorage.getItem('mfinv.name') || '';
  torZeigen('laden', 'Bestand wird geladen');
  await DB.abonnieren({ admin: m.rolle === 'admin' }, empfang, e => { if (e && e.code === 'permission-denied') { BEREIT = false; torZeigen('gesperrt', 'gesperrt'); } });
  if (lauf !== ANM_LAUF) return;
  BEREIT = true; torWeg(); seitenleiste(); rechne(); weg();
  if (!S.me) brauchtName(() => {});
}
function seitenleiste() {
  $('#seite').innerHTML = `<div class="logo"><small>Mainfilm · Equipment</small>Inventar</div>
    <nav>${[['heute', 'Start', 'heute'], ['bestand', 'Geräte', 'bestand'], ['planung', 'Planung', 'planung'], ['projekte', 'Projekte', 'projekte']].map(([k, l, ic]) => `<button data-a="tab" data-tab="${k}">${IC[ic]}${l}</button>`).join('')}
    <span class="trenner">Pflege</span>${[['inventur', 'Inventur', 'regal'], ['einkauf', 'Bestellen', 'neu'], ['mieten', 'Mieten oder kaufen', 'euro'], ...(istAdmin() ? [['werte', 'Werte', 'schild']] : []), ['mehr', 'Mehr', 'mehr']].map(([k, l, ic]) => `<button data-a="tab" data-tab="${k}">${IC[ic]}${l}</button>`).join('')}</nav>
    <button class="kn haupt voll" data-a="scan" style="margin-top:20px">${IC.scan} Scannen</button>
    <button class="ich" id="ichS" data-a="name" aria-label="Name ändern"></button>`;
  $('#unten').innerHTML = [['heute', 'Start'], ['bestand', 'Geräte'], ['planung', 'Planung'], ['mehr', 'Mehr']].map(([k, l]) => `<button data-a="tab" data-tab="${k}">${IC[k]}${l}</button>`).join('');
  $$('#seite [data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === VIEW));
  $$('#unten [data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === (['inventur', 'einkauf', 'mieten', 'werte'].includes(VIEW) ? 'mehr' : VIEW === 'projekte' ? 'planung' : VIEW)));
  const iS = $('#ichS'); if (iS) iS.innerHTML = S.me ? `<i>${esc(S.me.trim()[0].toUpperCase())}</i><b>${esc(S.me)}</b>` : 'Wer bist du?';
}
// Fremde Änderung: neu rechnen und zeichnen, ohne jemandem das Feld unter dem Finger wegzuziehen
let SPAETER = false;
function auffrischen() {
  if (!BEREIT) return;
  rechne();
  const f = document.activeElement, tippt = f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName);
  if (tippt && $('#view').contains(f)) {
    if (f.id === 'q') { const cmd = befehl(F.q); let l = IT; if (F.kat) l = l.filter(i => i.k === F.kat); if (F.st) l = l.filter(i => F.st === 'foto' ? !i.b : i.st === F.st); $('#raster').innerHTML = raster(cmd ? [cmd.i] : suche(F.q, l)); }
    else SPAETER = true;
  } else { const y = window.scrollY; zeichne(true); window.scrollTo(0, y); }
  if (AKTIV && $('.schleier:not([data-weg])')) { const imBlatt = tippt && f.closest('.schleier'); if (AKTIV.sicher || !imBlatt) AKTIV.f(); }
}
document.addEventListener('focusout', () => setTimeout(() => { if (SPAETER && !(document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) { SPAETER = false; const y = window.scrollY; zeichne(true); window.scrollTo(0, y); } }, 50));

/* ---------- Gerätespeicher statt Datenbank: Vorschau und Tests ohne Firebase ----------
   Hält alles in localStorage (mfinv.v2) und verbindet Tabs über einen BroadcastChannel, damit sich zwei
   Tabs wie zwei Geräte verhalten. Ein Grundbestand in window.GB (nur in Testkopien) wird beim ersten Start geladen. */
function lokalDB() {
  const K = 'mfinv.v2', kanal = 'BroadcastChannel' in window ? new BroadcastChannel('mfinv') : null;
  let st; try { st = JSON.parse(localStorage.getItem(K)); } catch (e) {}
  if (!st) st = { c: {}, ich: null };
  const sp = () => { try { localStorage.setItem(K, JSON.stringify({ c: st.c })); } catch (e) { toast('Speicher im Browser ist voll'); } };
  let anm = () => {}, cb = null, adm = false;
  // Wer angemeldet ist, gilt je Tab: so lassen sich zwei Personen in zwei Tabs simulieren
  const ICH = 'mfinv.lokal.ich'; st.ich = sessionStorage.getItem(ICH);
  const spIch = () => { if (st.ich) sessionStorage.setItem(ICH, st.ich); else sessionStorage.removeItem(ICH); };
  const NAMEN = ['items', 'werte', 'out', 'mel', 'ev', 'bed', 'miet', 'mietkat', 'sets', 'team', 'meta'];
  const db = {
    modus: 'lokal',
    nutzer: () => st.ich ? { mail: st.ich, ok: true } : null,
    beiAnmeldung(f) { anm = f; setTimeout(() => f(db.nutzer()), 0); },
    beiStatus() {},
    async anmelden(mail) { st.ich = mail; spIch(); anm(db.nutzer()); },
    async registrieren(mail) { st.ich = mail; spIch(); anm(db.nutzer()); },
    async passwortVergessen() {}, async bestaetigungSenden() {},
    async neuLaden() { anm(db.nutzer()); },
    async abmelden() { st.ich = null; spIch(); location.reload(); },
    async mitglied(mail) { const t = (st.c.team || {})[mail]; return t ? { ...t } : null; },
    async setupDa() { return !!(st.c.meta || {}).setup; },
    async einrichten(mail, name) {
      if ((st.c.meta || {}).setup) throw { code: 'permission-denied' };
      st.c.team = st.c.team || {}; st.c.team[mail] = { rolle: 'admin', aktiv: true, name, seit: Date.now() };
      st.c.meta = { ...(st.c.meta || {}), setup: { am: Date.now(), von: mail } }; sp();
    },
    async abonnieren(opt, f) {
      cb = f; adm = !!opt.admin;
      if (window.GB && !Object.keys(st.c.items || {}).length && adm) { /* Testkopie: Grundbestand vorbelegen */
        const g = window.GB; st.c.items = Object.fromEntries(g.items.map(i => [i.id, i])); st.c.werte = g.werte;
        for (const [n, l] of [['out', g.out], ['mel', g.mel], ['bed', g.bed], ['sets', g.sets], ['mietkat', g.mietkat], ['miet', g.miet]]) st.c[n] = Object.fromEntries((l || []).map(r => [r.id, r]));
        st.c.meta = { ...(st.c.meta || {}), inv: g.inv }; sp();
      }
      for (const n of NAMEN) if (n !== 'werte' || adm) f(n, Object.entries(st.c[n] || {}).map(([id, data]) => ({ typ: 'add', id, data })));
    },
    schreiben(ops) {
      const raus = {};
      for (const o of ops) {
        const m = st.c[o.c] = st.c[o.c] || {};
        if (o.typ === 'del') delete m[o.id];
        else if (o.typ === 'set') m[o.id] = o.data;
        else { const d = m[o.id] = m[o.id] || {}; for (const [k, v] of Object.entries(o.data)) { if (v && v.loesch) delete d[k]; else d[k] = v; } }
        (raus[o.c] = raus[o.c] || []).push({ typ: o.typ === 'del' ? 'del' : 'mod', id: o.id, data: m[o.id] });
      }
      sp(); if (kanal) kanal.postMessage(raus);
    },
    async foto(k) { return FOTO.get(k) || null; },
    fotoSchreiben() {}
  };
  if (kanal) kanal.onmessage = e => { for (const [c, l] of Object.entries(e.data)) if (cb && (c !== 'werte' || adm)) cb(c, l); };
  return db;
}

/* ---------- Netzanzeige ---------- */
function netzStatus(s) {
  const e = $('#netz'); if (!e) return;
  const t = !s.online ? (s.wartend ? `Offline · ${s.wartend} ${s.wartend === 1 ? 'Änderung wartet' : 'Änderungen warten'}` : 'Offline') : s.wartend ? 'Wird gesendet' : '';
  e.textContent = t; e.hidden = !t; e.className = 'netz' + (s.online ? '' : ' aus');
}

/* ---------- Start ---------- */
(async () => {
  await idbAuf(); await fotosLaden();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  torZeigen('laden', 'Inventar lädt');
  const cfg = (window.MF_CONFIG || {}).firebase;
  try { DB = cfg && cfg.apiKey ? await (await import('./cloud.js?v=' + (window.MF_VERSION || ''))).verbinde(cfg) : lokalDB(); }
  catch (e) { console.error(e); return torZeigen('fehler', 'Die Datenbank ist nicht erreichbar. Beim ersten Öffnen braucht die App Netz.'); }
  DB.beiStatus(netzStatus);
  window.addEventListener('mf-schreibfehler', e => toast('Nicht gespeichert: ' + fehlerText(e.detail)));
  DB.beiAnmeldung(anmeldung);
})();
})();
