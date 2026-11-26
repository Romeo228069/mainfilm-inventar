/* Mainfilm Inventar · Denkmodul (Stufe 2, 26.11.2026)
   Versteht einen Satz wie „Interview morgen, zwei Kameras, draußen“, stellt daraus eine Packliste aus dem echten Bestand
   zusammen und prüft eine Auswahl auf Vollständigkeit (Akkus, Adapter, Stative, Kabel, Kopfhörer …).
   Reine Funktionen ohne Oberfläche und ohne Netz. Eingabe: Bestand B = { items, frei(item, von, bis), verlauf, miet, heute }.
   Läuft im Browser (window.DENKEN) und in node (Tests in pruefung/denken_test.mjs). */
(function (wurzel) {
'use strict';
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
const ZAHL = { ein: 1, eine: 1, einer: 1, einen: 1, einem: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, funf: 5, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10 };
const zahl = w => /^\d+$/.test(w) ? +w : ZAHL[w] || 0;
const ZW = '(\\d+|ein|eine|einen|zwei|zwo|drei|vier|funf|fuenf|sechs|sieben|acht)';
const ortTag = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const plusTage = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return ortTag(d); };
const WT = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
const MON = ['januar', 'februar', 'marz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];

/* ---------- 1. Satz verstehen ---------- */
const ARTEN = [
  ['podcast', 'Podcast', /podcast|videocast/],
  ['interview', 'Interview', /interview|talking ?head|gesprach|statement|o-?ton|testimonial|mitarbeiterstimme/],
  ['drohne', 'Drohne', /drohne|luftaufnahme|luftbild|aerial|von oben/],
  ['social', 'Social', /social|reel|tiktok|instagram|\binsta\b|story|shorts|hochkant|9 ?zu ?16|handy/],
  ['event', 'Event', /event|messe|konferenz|kongress|gala|feier|aftermovie|veranstaltung|verleihung|party|hochzeit|festival|tagung|keynote|buhne/],
  ['image', 'Imagefilm', /imagefilm|image|werbung|werbespot|spot|commercial|kampagne|produkt|food|packshot|musikvideo|kurzfilm|szenisch|doku|recruiting|kochvideo/]
];
function verstehe(satz, heute, projekte) {
  const roh = String(satz || '').trim(), s = ' ' + norm(roh).replace(/[,;!?]+/g, ' $& ').replace(/\.(?=\s|$)/g, '. ') + ' ';
  const h = heute || ortTag(new Date());
  const c = { satz: roh, art: '', kameras: 0, personen: 0, draussen: false, drinnen: false, nacht: false, bewegt: false, monitor: false, allein: false, ton: true, tage: 1, von: h, bis: '', pr: '', erkannt: [] };
  for (const [k, lb, re] of ARTEN) if (re.test(s)) { c.art = k; c.erkannt.push([lb, 'art']); break; }
  // Datum
  let von = '';
  if (/\bheute\b|\bjetzt\b|\bgleich\b/.test(s)) von = h;
  else if (/\bubermorgen\b|\buebermorgen\b/.test(s)) von = plusTage(h, 2);
  else if (/\bmorgen\b/.test(s)) von = plusTage(h, 1);
  else {
    const wt = s.match(/\b(nachsten |kommenden |am )?(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/);
    if (wt) { const ziel = WT.indexOf(wt[2]), jetzt = new Date(h + 'T12:00').getDay(); let n = (ziel - jetzt + 7) % 7; if (n === 0) n = 7; if (wt[1] && wt[1].startsWith('nachsten') && n < 7 && /nachste woche/.test(s)) n += 7; von = plusTage(h, n); }
    const dm = s.match(/\b(\d{1,2})\.(\d{1,2})\.?(\d{2,4})?\b/) || null;
    const dw = s.match(/\b(\d{1,2})\.? (januar|februar|marz|april|mai|juni|juli|august|september|oktober|november|dezember)\b/);
    if (dm || dw) { const t = +(dm ? dm[1] : dw[1]), m = dm ? +dm[2] : MON.indexOf(dw[2]) + 1; let j = dm && dm[3] ? +dm[3] : +h.slice(0, 4); if (j < 100) j += 2000;
      let d = `${j}-${String(m).padStart(2, '0')}-${String(t).padStart(2, '0')}`; if (!(dm && dm[3]) && d < h) d = `${j + 1}${d.slice(4)}`; if (m >= 1 && m <= 12 && t >= 1 && t <= 31) von = d; }
    if (!von && /nachste woche|kommende woche/.test(s)) { const jetzt = new Date(h + 'T12:00').getDay(); von = plusTage(h, ((1 - jetzt + 7) % 7) || 7); }
    if (!von) { const ig = s.match(new RegExp('\\bin ' + ZW + ' tag')); if (ig) von = plusTage(h, zahl(ig[1])); }
  }
  if (von) { c.von = von; c.erkannt.push([von === h ? 'heute' : von, 'datum']); }
  const dt = s.match(new RegExp('\\b' + ZW + ' ?(dreh)?tag(e|en)?\\b')); if (dt && !/\bin (\d+|zwei|drei) tag/.test(s)) c.tage = Math.max(1, Math.min(14, zahl(dt[1])));
  if (/ganze woche|eine woche/.test(s)) c.tage = 5;
  const bis = s.match(/\bbis (montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|\d{1,2}\.\d{1,2}\.?)/);
  if (bis) { const sub = verstehe(bis[1], c.von); if (sub.von > c.von) c.tage = Math.round((new Date(sub.von) - new Date(c.von)) / 864e5) + 1; }
  c.bis = plusTage(c.von, c.tage - 1); if (c.tage > 1) c.erkannt.push([c.tage + ' Drehtage', 'dauer']);
  // Kameras und Personen
  const km = s.match(new RegExp('\\b' + ZW + ' ?(kameras?|cams?|bodys?|bodies|kamerawinkel|perspektiven)\\b'));
  if (km) c.kameras = zahl(km[1]); else if (/multicam|mehrkamera|zweikamera|2-?kamera/.test(s)) c.kameras = 2;
  const pm = s.match(new RegExp('\\b' + ZW + ' ?(personen|leute|gaste|gesprachspartner\\w*|sprecher\\w*|protagonist\\w*|interviewpartner\\w*|menschen)\\b'));
  if (pm) c.personen = zahl(pm[1]);
  if (!c.kameras) c.kameras = c.art === 'podcast' ? 2 : c.art === 'drohne' ? 0 : 1;
  if (!c.personen) c.personen = c.art === 'podcast' ? 2 : c.art === 'interview' ? 1 : 0;
  if (c.kameras) c.erkannt.push([c.kameras + (c.kameras === 1 ? ' Kamera' : ' Kameras'), 'kameras']);
  if (c.personen) c.erkannt.push([c.personen + (c.personen === 1 ? ' Person' : ' Personen'), 'personen']);
  // Umgebung und Umstände
  c.draussen = /drau(ss|s)en|\baussen\b|outdoor|im freien|strasse|\bpark\b|wald|stadion|baustelle|garten|dach|rooftop|strand/.test(s);
  c.drinnen = /drinnen|\binnen\b|indoor|studio|buro|halle|\bsaal\b|zuhause|wohnung|kuche|restaurant|hotel|office/.test(s);
  c.nacht = /nacht|abend|dunkel|nachts|abends|low ?light/.test(s);
  c.bewegt = /gimbal|bewegt|walk|begleit|mitlauf|tracking|fahrt|run and gun|handheld|schulter/.test(s);
  c.monitor = /kunde|kundin|agentur|regie|monitor|client|abnahme vor ort|zuschauen|chef schaut/.test(s);
  c.allein = /allein|alleine|solo|ein-?mann|one ?man|kompakt|leicht|rucksack|klein(es)? (team|setup)/.test(s);
  if (/ohne ton|kein ton|nur bild|b-?roll|schnittbilder/.test(s)) c.ton = false;
  for (const [k, lb] of [['draussen', 'draußen'], ['drinnen', 'drinnen'], ['nacht', 'abends'], ['bewegt', 'in Bewegung'], ['monitor', 'Kunde schaut zu'], ['allein', 'allein, kompakt']]) if (c[k]) c.erkannt.push([lb, k]);
  if (!c.ton) c.erkannt.push(['ohne Ton', 'ton']);
  // Projekt: „für …“ bis zum nächsten Komma, Groß- und Kleinschreibung aus der Eingabe
  const pr = roh.match(/\b(?:für|fuer|projekt|dreh für)\s+([^,;\n]+)/i);
  if (pr) c.pr = pr[1].replace(/\s+(morgen|heute|übermorgen|am \S+|ab \S+|mit .*|draußen|drinnen)$/i, '').trim();
  if (!c.pr && projekte && projekte.length) { // ein schon bekanntes Projekt im Satz wiederfinden
    let best = '', bs = 0;
    for (const p of projekte) { const w = norm(p).split(/\s+/).filter(x => x.length > 2); const tr = w.filter(x => s.includes(' ' + x)).length; const sc = w.length ? tr / w.length : 0; if (tr && sc > bs && (sc >= .5 || tr >= 2)) { bs = sc; best = p; } }
    if (best) c.pr = best;
  }
  if (c.pr) c.erkannt.push([c.pr, 'projekt']);
  return c;
}

/* ---------- 2. Packvorschlag ---------- */
// Jede Rolle sucht in Reihenfolge der Vorliebe. Muster gehen gegen „Name Modell“ in Kleinbuchstaben ohne Akzente.
const R = {
  fx3: /\bfx3\b/, a7s: /a7s/, bmpcc: /pocket cinema|bmpcc 6k pro(?! cage)/, iphone: /iphone 16|iphone 13/, rig: /smartphone rig/,
  mavic: /mavic 3/, mini: /mini 3 pro/,
  l1635: /sony 16-35/, l2470: /canon 24-70/, l70200: /canon 70-200/, sigma: /sigma 18-35/, fish: /8-15 mm/, mb: /metabones/,
  stativ: /videostativ/, gimbal: /rs 4/, easyrig: /easyrig/,
  npfz: /akku np-fz100/, ladefz: /ladegerat np-fz100/, bmakku: /^bmpcc akku/, vm98: /v-mount akku 98 wh micro/, vm150: /v-mount akku 150/, vmplatte: /smallrig v-mount platte/,
  cagefx3: /cage fur fx3/, cagea7s: /alpha s cage/, cagebm: /bmpcc 6k pro cage/,
  wpro: /wireless pro/, wgo: /wireless go/, rodelink: /rodelink/, lav: /lav mic/, igo: /interview go/,
  mkh: /mkh 8070/, ntg: /ntg5/, boom: /boom pole/, boomsup: /boom support/, rycote: /rycote/, xlrlang: /^xlr lang/, xlrkurz: /^xlr kurz/, xlrkit: /sony xlr kit/,
  tascam: /tascam/, mdr: /mdr-7506/, dt770: /dt 770/, tc: /timecode adapter/, walkie: /walkie/,
  a300: /300d/, a80: /aputure 80c|storm 80c/, ace: /ace 25c/, t2c: /t2c/, molus: /molus/, sb120: /softbox 120/, sb90: /ns90p/, laterne: /china ball/,
  cstand: /c-stand lang/, cstandk: /c-stand kurz/, alu: /^alu-stativ/, stahl: /stahlstativ/, sand: /sandsack/, flag: /^flag/, floppy: /^floppy/, gobo: /gobohead/,
  trommel: /kabeltrommel/, schuko: /schuko/,
  nd: /nd-filter variabel 82/, nd64: /nd64/, mist: /pro-mist/, bloom: /cinebloom/,
  trans: /dji transmission/, shinobi: /shinobi/, sumo: /sumo 19/, npf: /np-f750/,
  klappe: /filmklappe/, ssd: /ssd extern/
};
function vorschlag(c, B) {
  const heu = (i) => norm(i.n + ' ' + (i.m || ''));
  const items = B.items.filter(i => !i.arch);
  const genutzt = {}, zeilen = [], fehlt = [];
  const frei = i => Math.max(0, B.frei(i, c.von, c.bis) - (genutzt[i.id] || 0));
  const finde = (re, kat) => items.filter(i => re.test(heu(i)) && (!kat || i.k === kat));
  // nimm: holt bis zu n Stück aus den Mustern der Reihe nach; gibt die genommenen Geräte zurück
  function nimm(rolle, muster, n, grund, opt, kat) {
    if (n <= 0) return [];
    const raus = []; let rest = n;
    for (const re of [].concat(muster)) {
      for (const i of finde(re, kat)) { if (rest <= 0) break; const f = frei(i); if (f <= 0) continue; const q = Math.min(f, rest); genutzt[i.id] = (genutzt[i.id] || 0) + q; rest -= q; raus.push(i); const da = zeilen.find(z => z.id === i.id && z.rolle === rolle && !!z.opt === !!opt); if (da) da.q += q; else zeilen.push({ rolle, id: i.id, q, grund, opt: !!opt }); }
      if (rest <= 0) break;
    }
    if (rest > 0 && !opt) { const vorbild = finde([].concat(muster)[0], kat)[0]; fehlt.push({ rolle, n: rest, grund, was: vorbild ? vorbild.n : rolle, miete: mieteFuer(B, vorbild ? vorbild.n : rolle), belegt: vorbild ? !!vorbild : false }); }
    return raus;
  }
  const art = c.art || 'interview';
  const kompakt = c.allein;
  // Kameras
  let bodies = [];
  if (art === 'drohne') { nimm('Drohne', [R.mavic, R.mini], 1, 'Luftaufnahmen', false, 'Camera'); nimm('Drohne', R.mini, 1, 'zweite Drohne als Reserve', true, 'Camera'); }
  if (art === 'social' && !/kamera|fx3|a7s|sony/.test(norm(c.satz))) { nimm('Kamera', R.iphone, 1, 'Social: hochkant mit dem iPhone', false, 'Camera'); nimm('Kamera', R.rig, 1, 'Rig mit Licht und Ton fürs iPhone'); }
  else if (c.kameras) bodies = nimm('Kamera', [R.fx3, R.a7s, R.bmpcc], c.kameras, c.kameras > 1 ? c.kameras + ' Kameras' : 'Hauptkamera', false, 'Camera');
  const sony = bodies.filter(b => R.fx3.test(heu(b)) || R.a7s.test(heu(b))), bm = bodies.filter(b => R.bmpcc.test(heu(b)));
  // Akkus, Käfige, Laden
  if (sony.length) { nimm('Strom', R.npfz, Math.min(6, sony.length * (2 + Math.min(2, c.tage - 1))), `${sony.length * 2 + (c.tage > 1 ? sony.length : 0)} Akkus für ${sony.map(b => b.n).join(' und ')}`); nimm('Strom', R.ladefz, 1, c.tage > 1 ? 'Laden über Nacht' : 'Laden zwischendurch', c.tage < 2); }
  for (const b of sony) nimm('Kamera-Support', R.fx3.test(heu(b)) ? R.cagefx3 : R.cagea7s, 1, 'Käfig für ' + b.n, true);
  if (bm.length) { nimm('Strom', R.bmakku, bm.length * 2, 'Akkus für die Pocket'); nimm('Strom', R.vm98, bm.length, 'V-Mount für längere Laufzeit', true); nimm('Kamera-Support', R.cagebm, bm.length, 'Käfig für die Pocket', true); }
  // Objektive: Sony nativ zuerst, Canon EF über den einen Metabones-Adapter
  const lensplan = { interview: [R.l2470, R.l1635], podcast: [R.l2470, R.l1635, R.sigma], event: [R.l1635, R.l2470, R.l70200], image: [R.l1635, R.l2470, R.sigma, R.l70200], social: [], drohne: [] }[art] || [R.l2470, R.l1635];
  const nLens = art === 'event' || art === 'image' ? Math.max(2, bodies.length) : bodies.length;
  const lenses = [];
  for (const re of lensplan) { if (lenses.length >= nLens) break; const l = nimm('Objektiv', re, 1, art === 'event' ? 'Weit, Standard und Tele' : bodies.length > 1 ? 'eine Brennweite je Kamera' : 'Standardzoom'); lenses.push(...l); }
  if (art === 'image') nimm('Objektiv', R.fish, 1, 'für besondere Perspektiven', true);
  const ef = lenses.filter(l => /canon|sigma/.test(heu(l)));
  if (ef.length && sony.length) nimm('Objektiv', R.mb, 1, 'Canon-Objektive an der Sony');
  // Halten
  if (art !== 'drohne' && art !== 'social') {
    const nSt = kompakt ? 1 : (c.bewegt && art === 'event') ? Math.max(1, bodies.length - 1) : bodies.length;
    nimm('Kamera-Support', R.stativ, nSt, nSt > 1 ? 'ein Stativ je Kamera' : 'Stativ');
  }
  if (c.bewegt || art === 'event') nimm('Kamera-Support', R.gimbal, 1, c.bewegt ? 'Aufnahmen in Bewegung' : 'für bewegte Bilder auf dem Event', !c.bewegt);
  // Ton
  if (c.ton && art !== 'drohne') {
    if (art === 'interview' || art === 'podcast') {
      const p = Math.max(1, c.personen);
      const funk = nimm('Ton', R.wpro, 1, 'Funk für bis zu 2 Personen');
      if (p > 2 || !funk.length) nimm('Ton', R.rodelink, funk.length ? p - 2 : p, 'Funk für weitere Personen');
      nimm('Ton', R.lav, p, p > 1 ? `ein Lav je Person` : 'Ansteckmikro');
      if (!kompakt) { nimm('Ton', [R.mkh, R.ntg], 1, 'Richtmikro als zweite Spur'); nimm('Ton', R.boom, 1, 'Angel fürs Richtmikro'); nimm('Ton', R.xlrlang, 1, 'Kabel Angel zum Recorder'); }
      if (c.draussen) nimm('Ton', R.rycote, 1, 'Windschutz für draußen');
      if (bodies.length > 1 || art === 'podcast') { nimm('Ton', R.tascam, 1, 'separater Recorder bei mehreren Kameras'); if (sony.length > 1) nimm('Ton', R.tc, 1, 'Timecode für den Schnitt', true); }
      else if (sony.length && !kompakt) nimm('Ton', R.xlrkit, 1, 'XLR direkt in die Kamera');
    } else if (art === 'event') { nimm('Ton', R.wgo, 1, 'Funk für Reden und Stimmen'); nimm('Ton', R.lav, 1, 'Ansteckmikro dazu'); nimm('Ton', R.ntg, 1, 'Kameramikro für Atmo', true); if (sony.length) nimm('Ton', R.xlrkit, 1, 'XLR fürs Kameramikro', true); }
    else if (art === 'social') nimm('Ton', R.wgo, 1, 'Funk fürs Handy');
    else if (art === 'image') { nimm('Ton', R.ntg, 1, 'Atmo und O-Ton', true); }
    nimm('Ton', [R.mdr, R.dt770], 1, 'Ton abhören');
  }
  // Licht
  const lichtNoetig = art === 'interview' || art === 'podcast' || art === 'image' || c.nacht || (c.drinnen && art !== 'event');
  if (lichtNoetig && !(c.draussen && !c.nacht && art !== 'image')) {
    const L = [];
    if (kompakt) { L.push(...nimm('Licht', [R.a80, R.ace], 1, 'ein kompaktes Hauptlicht')); nimm('Licht', R.ace, 1, 'kleines Akkulicht als Aufheller', true); }
    else {
      L.push(...nimm('Licht', [R.a300, R.molus], 1, 'Hauptlicht')); nimm('Licht', R.sb120, 1, 'weich machen');
      L.push(...nimm('Licht', [R.a80, R.ace], 1, 'Aufheller')); nimm('Licht', R.sb90, 1, 'Softbox für den Aufheller', true);
      L.push(...nimm('Licht', R.t2c, 1, 'Kante oder Hintergrund'));
      if (art === 'podcast' || art === 'image') L.push(...nimm('Licht', [R.a300, R.molus], 1, art === 'podcast' ? 'zweites Hauptlicht für den Gast' : 'zweites großes Licht'));
      if (art === 'image') { nimm('Grip', [R.flag, R.floppy], 2, 'Licht formen', true); nimm('Grip', R.gobo, 2, 'Köpfe für Flags', true); }
    }
    const gross = L.filter(l => /300d|molus/.test(heu(l))).length, klein = L.length - gross;
    if (gross) { nimm('Grip', R.cstand, gross, 'C-Stand je großem Licht'); nimm('Grip', R.sand, gross, 'Sandsack je C-Stand'); }
    if (klein) nimm('Grip', [R.alu, R.cstandk], klein, 'Stativ je kleinem Licht');
    const netz = L.filter(l => !/ace 25c/.test(heu(l))).length;
    if (netz) { nimm('Strom', R.trommel, 1, 'Strom am Set'); nimm('Strom', R.schuko, netz, 'ein Kabel je Licht'); }
  }
  // Filter, Monitor, Kleinkram
  if (c.draussen && art !== 'drohne') { nimm('Filter', R.nd, 1, 'Belichtung bei Tageslicht'); nimm('Filter', R.nd64, 1, 'für pralle Sonne', true); }
  if (art === 'image') nimm('Filter', [R.mist, R.bloom], 1, 'weicherer Look', true);
  if (c.monitor) { nimm('Monitor', R.trans, 1, 'Bild kabellos zum Kunden'); nimm('Monitor', [R.shinobi, R.sumo], 1, 'Monitor für den Kunden'); nimm('Strom', R.npf, 2, 'Akkus für den Monitor'); }
  else if ((art === 'image' || art === 'podcast') && !kompakt) nimm('Monitor', R.shinobi, 1, 'Fokus und Belichtung prüfen', true);
  if (bodies.length > 1 || art === 'image') nimm('Zubehör', R.klappe, 1, 'Anlegen im Schnitt', true);
  if (art === 'event' && !kompakt) nimm('Ton', R.walkie, 1, 'Absprache im Team', true);
  // Gelernt: was bei ähnlichen Drehs dabei war
  gelernt(c, B, zeilen, genutzt, frei);
  return { zeilen, fehlt, hinweise: pruefe(Object.fromEntries(zeilen.filter(z => !z.opt).map(z => [z.id, z.q])), B, c) };
}
function mieteFuer(B, name) {
  if (!B.miet || !name) return null;
  const w = norm(name).split(/[\s,]+/).filter(x => x.length > 1 && !/^(mit|und|fur|der|die|das)$/.test(x));
  let best = null, bs = 0;
  for (const k of B.miet) { if (!k.miete) continue; const kn = norm(k.n); const s = w.filter(x => kn.includes(x)).length; if (s > bs) { bs = s; best = k; } }
  return bs >= Math.min(2, w.length) ? best : null;
}
function gelernt(c, B, zeilen, genutzt, frei) {
  if (!B.verlauf || !B.verlauf.length) return;
  const proj = {}; for (const o of B.verlauf) if (o.pr) (proj[o.pr] = proj[o.pr] || new Set()).add(o.itemId);
  const drin = new Set(zeilen.map(z => z.id)), wort = c.art ? ARTEN.find(a => a[0] === c.art)[2] : null;
  const zaehl = {}, quelle = {};
  for (const [p, ids] of Object.entries(proj)) {
    const gleich = [...ids].filter(i => drin.has(i)).length, passtArt = wort && wort.test(norm(p));
    if (gleich < 2 && !passtArt) continue;
    for (const i of ids) if (!drin.has(i)) { zaehl[i] = (zaehl[i] || 0) + 1; (quelle[i] = quelle[i] || []).push(p); }
  }
  const nach = Object.entries(zaehl).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 5);
  for (const [id, n] of nach) { const i = B.items.find(x => x.id === id); if (!i || frei(i) <= 0) continue; genutzt[id] = (genutzt[id] || 0) + 1; zeilen.push({ rolle: 'Gelernt', id, q: 1, grund: `bei ${n} ähnlichen Drehs dabei`, opt: true, quelle: quelle[id].slice(-3) }); }
}

/* ---------- 3. Auswahl prüfen ---------- */
// Wenn A dabei ist, braucht es meist B. „pro“ zählt je Stück von A, „min“ ist die Untergrenze insgesamt.
const BRAUCHT = [
  { wenn: /\bfx3\b|a7s/, kat: 'Camera', was: 'Akkus', such: [R.npfz], pro: 2, schwer: 'hoch' },
  { wenn: /\bfx3\b|a7s/, kat: 'Camera', was: 'ein Ladegerät', such: [R.ladefz], min: 1, schwer: 'mittel', nurMehrtag: true },
  { wenn: R.bmpcc, kat: 'Camera', was: 'Akkus', such: [R.bmakku, R.vm98, R.vm150], pro: 2, schwer: 'hoch' },
  { wenn: R.mkh, was: 'eine Angel', such: [R.boom], min: 1, schwer: 'mittel' },
  { wenn: /mkh 8070|ntg5/, was: 'ein XLR-Kabel oder XLR-Eingang', such: [R.xlrlang, R.xlrkurz, R.xlrkit], min: 1, schwer: 'hoch' },
  { wenn: /rodelink/, was: 'Ansteckmikros', such: [R.lav], min: 1, schwer: 'hoch' },
  { wenn: /wireless|rodelink|mkh|ntg5|tascam|zoom h5|interview go|lav mic/, was: 'Kopfhörer', such: [R.mdr, R.dt770], min: 1, schwer: 'mittel' },
  { wenn: /300d|molus/, was: 'einen C-Stand', such: [R.cstand, R.stahl, R.cstandk], pro: 1, schwer: 'hoch' },
  { wenn: /c-stand/, was: 'Sandsäcke', such: [R.sand], pro: 1, schwer: 'mittel' },
  { wenn: /300d|molus|aputure 80c|storm 80c|t2c/, was: 'Strom am Set', such: [R.trommel], min: 1, schwer: 'mittel' },
  { wenn: /softbox 120|ns90p/, was: 'ein Licht mit Bowens-Anschluss', such: [R.a300, R.molus, R.a80], min: 1, schwer: 'hoch' },
  { wenn: /ninja ultra|shinobi|shogun/, was: 'NP-F-Akkus', such: [R.npf], pro: 2, schwer: 'mittel' },
  { wenn: /dji transmission/, was: 'einen Monitor', such: [R.shinobi, R.sumo, /ninja ultra/], min: 1, schwer: 'mittel' },
  { wenn: R.boom, was: 'ein Richtmikro', such: [R.mkh, R.ntg], min: 1, schwer: 'hoch' }
];
function pruefe(sel, B, c) {
  const items = Object.fromEntries(B.items.map(i => [i.id, i])), heu = i => norm(i.n + ' ' + (i.m || ''));
  const ids = Object.keys(sel).filter(id => items[id]), raus = [];
  const anzahl = (re, kat) => ids.filter(id => re.test(heu(items[id])) && (!kat || items[id].k === kat)).reduce((s, id) => s + sel[id], 0);
  const von = c && c.von, bis = c && c.bis, tage = (c && c.tage) || 1;
  const kandidat = (such, n) => { for (const re of such) for (const i of B.items) if (!i.arch && re.test(heu(i))) { const f = B.frei ? B.frei(i, von, bis) - (sel[i.id] || 0) : i.q; if (f > 0) return { id: i.id, n: i.n, q: Math.min(f, n) }; } return null; };
  for (const r of BRAUCHT) {
    if (!r.was) continue; if (r.nurMehrtag && tage < 2) continue;
    const ausl = ids.filter(id => r.wenn.test(heu(items[id])) && (!r.kat || items[id].k === r.kat)); if (!ausl.length) continue;
    const n = ausl.reduce((s, id) => s + sel[id], 0), soll = r.pro ? r.pro * n : (r.min || 1);
    const hat = r.such.reduce((s, re) => s + anzahl(re), 0); if (hat >= soll) continue;
    const k = kandidat(r.such, soll - hat);
    raus.push({ schwer: r.schwer, text: `${ausl.map(id => items[id].n).slice(0, 2).join(' und ')} ${ausl.length > 1 || n > 1 ? 'brauchen' : 'braucht'} ${r.was}`, fehlt: soll - hat, add: k, kein: !k });
  }
  // EF-Objektive an Sony: nur ein Metabones-Adapter
  const sonyN = anzahl(/\bfx3\b|a7s/, 'Camera'), bmN = anzahl(R.bmpcc, 'Camera'), efN = anzahl(/canon (24-70|70-200)|canon ef|sigma 18-35/, 'Lens'), mbN = anzahl(R.mb);
  if (sonyN && efN && !bmN && mbN < Math.min(efN, sonyN)) { const k = kandidat([R.mb], 1); raus.push({ schwer: 'hoch', text: mbN ? `${efN} Canon-Objektive, aber nur ein Metabones-Adapter` : 'Canon-Objektive an der Sony brauchen den Metabones-Adapter', fehlt: 1, add: mbN ? null : k, kein: !k || !!mbN }); }
  // Stative je Kamera
  const kam = anzahl(/\bfx3\b|a7s|pocket cinema/, 'Camera'), st = anzahl(R.stativ) + anzahl(R.gimbal) + anzahl(R.easyrig);
  if (kam > 1 && st < kam) { const k = kandidat([R.stativ], kam - st); raus.push({ schwer: 'mittel', text: `${kam} Kameras, ${st ? 'aber nur ' + st : 'aber kein'} Stativ`, fehlt: kam - st, add: k, kein: !k }); }
  // Speicherkarten stehen nicht im Inventar
  if (kam || anzahl(/mavic|mini 3 pro|gopro|insta360/, 'Camera')) raus.push({ schwer: 'hinweis', text: 'Speicherkarten stehen nicht im Inventar. Genug leere Karten dabei?', karten: true });
  if (anzahl(/mavic|mini 3 pro/, 'Camera')) raus.push({ schwer: 'hinweis', text: 'Die Drohnenakkus stehen nicht einzeln im Inventar. Alle geladen?' });
  return raus.sort((a, b) => ['hoch', 'mittel', 'hinweis'].indexOf(a.schwer) - ['hoch', 'mittel', 'hinweis'].indexOf(b.schwer));
}

const DENKEN = { verstehe, vorschlag, pruefe, norm, version: 1 };
if (typeof module === 'object' && module.exports) module.exports = DENKEN; else wurzel.DENKEN = DENKEN;
})(typeof window !== 'undefined' ? window : globalThis);
