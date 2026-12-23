/* CGE SOLAM · Contrôle qualité des levés GNSS */
(function () {
'use strict';
var $ = function (id) { return document.getElementById(id); };
var state = { csv: null, rows: [], header: null, map: {}, dxf: null, csvName: '', dxfName: '' };
var FIELDS = [
  ['name', 'Matricule', /^(name|nom|point|pt|matricule|id|pointid|point_id|numero|num|no)$/i],
  ['e', 'X / Est', /^(x|e|est|east|easting|grid_east|coord_x)$/i],
  ['n', 'Y / Nord', /^(y|n|nord|north|northing|grid_north|coord_y)$/i],
  ['z', 'Z / Altitude', /^(z|h|alt|altitude|elev|elevation|height|ortho|cote)$/i],
  ['code', 'Code', /^(code|codes|description|desc|feature|attribut)$/i],
  ['sol', 'Solution', /^(solution|sol|status|statut|fix|quality|qualite|solution_type|soltype|mode)$/i],
  ['hp', 'Précision H', /^(hrms|hsdv|h_prec|hprec|hz_prec|precision_h|hacc|sigma_h|h_rms|horizontal_precision)$/i],
  ['vp', 'Précision V', /^(vrms|vsdv|v_prec|vprec|precision_v|vacc|sigma_v|v_rms|vertical_precision)$/i],
  ['pdop', 'PDOP', /^(pdop)$/i],
  ['sats', 'Satellites', /^(sats|sat|satellites|nsat|nb_sat|sv|svs)$/i],
  ['ant', 'Hauteur antenne', /^(ant|anth|antenna|antenna_height|antheight|hauteur_antenne|ht_antenne|ant_h|ah|pole|hi)$/i],
  ['date', 'Date', /^(date|time|datetime|heure|timestamp|date_time)$/i]
];
var DEFAULT_CODES = 'BAT, CLO, BOR, REG, POT, ARB, VOI, TAL, TN, MUR, PORT, AXE, FOS, CAN';

// ---------- persistence ----------
var PKEYS = ['refPts', 'codes', 'codeLayer', 'tH', 'tV', 'tPdop', 'tSat', 'tCtlH', 'tCtlV', 'tOut', 'tDxf', 'tSearch', 'dCtrl', 'dEpsg'];
function save() { try { var o = {}; PKEYS.forEach(function (k) { o[k] = $(k).value; }); localStorage.setItem('gp-qc-params', JSON.stringify(o)); } catch (e) {} }
function load() { try { var o = JSON.parse(localStorage.getItem('gp-qc-params') || 'null'); if (o) PKEYS.forEach(function (k) { if (o[k] != null) $(k).value = o[k]; }); } catch (e) {} if (!$('codes').value) $('codes').value = DEFAULT_CODES; }
PKEYS.forEach(function (k) { $(k).addEventListener('change', save); });
load();

// ---------- helpers ----------
function num(s) { if (s == null) return NaN; s = String(s).trim().replace(/\s/g, ''); if (s === '') return NaN; if (/^-?\d+,\d+$/.test(s)) s = s.replace(',', '.'); return Number(s); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function f(x, d) { return isFinite(x) ? x.toFixed(d) : '—'; }
function fr(x, d) { return isFinite(x) ? x.toFixed(d).replace('.', ',') : '—'; }
function pill(v) { var m = { C: ['ok', 'Conforme'], NC: ['ko', 'Non conforme'], R: ['warn', 'Réserve'], NE: ['na', 'Non évalué'] }[v]; return '<span class="pill ' + m[0] + '">' + m[1] + '</span>'; }
function median(a) { var b = a.slice().sort(function (x, y) { return x - y; }); var n = b.length; if (!n) return NaN; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; }

// ---------- file inputs ----------
function wireDrop(dropId, inputId, cb) {
  var d = $(dropId), i = $(inputId);
  d.addEventListener('click', function () { i.click(); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); i.click(); } });
  d.addEventListener('dragover', function (e) { e.preventDefault(); d.classList.add('has'); });
  d.addEventListener('dragleave', function () { if (!d.dataset.loaded) d.classList.remove('has'); });
  d.addEventListener('drop', function (e) { e.preventDefault(); var fl = e.dataTransfer.files[0]; if (fl) readFile(fl, cb); });
  i.addEventListener('change', function () { if (i.files[0]) readFile(i.files[0], cb); });
}
function readFile(file, cb) {
  if (cb === loadDxf && /\.dwg$/i.test(file.name)) {
    $('dxfInfo').textContent = 'Lecture du DWG… (le lecteur se charge la première fois, 8 Mo)';
    file.arrayBuffer().then(function (buf) { return window.gpDwgAudit(buf); }).then(function (res) { loadDxf(null, file.name, res); }).catch(function (e) { $('dxfInfo').textContent = 'DWG illisible : ' + (e && e.message || e) + '. Enregistrez-le en DXF depuis AutoCAD.'; });
    return;
  }
  var r = new FileReader(); r.onload = function () { cb(String(r.result), file.name); }; r.readAsText(file); }
wireDrop('dropCsv', 'fileCsv', loadCsv);
wireDrop('dropDxf', 'fileDxf', loadDxf);

// ---------- CSV ----------
function splitLine(line, d) {
  var out = [], cur = '', q = false;
  for (var i = 0; i < line.length; i++) { var c = line[i];
    if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
    else if (c === d && !q) { out.push(cur); cur = ''; } else cur += c; }
  out.push(cur); return out.map(function (s) { return s.trim(); });
}
function loadCsv(text, name) {
  var lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(function (l) { return l.trim() !== '' && !/^\s*(#|\/\/)/.test(l); });
  if (!lines.length) { $('csvInfo').textContent = 'Fichier vide.'; return; }
  var cands = [';', '\t', ',', ' '], best = ',', bestN = 0;
  cands.forEach(function (d) { var n = splitLine(lines[0], d).length; var n2 = lines[1] ? splitLine(lines[1], d).length : n; if (n > 1 && n === n2 && n > bestN) { best = d; bestN = n; } });
  if (best === ' ') lines = lines.map(function (l) { return l.trim().replace(/\s+/g, ' '); });
  var rows = lines.map(function (l) { return splitLine(l, best); });
  var first = rows[0], numericCount = first.filter(function (c) { return isFinite(num(c)); }).length;
  var header = numericCount < Math.ceil(first.length / 2) ? first : null;
  if (header) rows = rows.slice(1);
  state.rows = rows; state.header = header; state.csvName = name;
  var ncol = Math.max.apply(null, rows.map(function (r) { return r.length; }));
  var cols = []; for (var i = 0; i < ncol; i++) cols.push(header ? header[i] : 'Colonne ' + (i + 1));
  // auto map
  var map = {};
  FIELDS.forEach(function (fd) { map[fd[0]] = -1; if (header) header.forEach(function (h, i) { var k = String(h).trim().replace(/[\s\-\.]+/g, '_'); if (map[fd[0]] < 0 && fd[2].test(k)) map[fd[0]] = i; }); });
  if (!header) { map.name = 0; map.e = 1; map.n = 2; map.z = 3; if (ncol > 4) map.code = 4; }
  state.map = map;
  var mr = $('mapRow'); mr.innerHTML = '';
  FIELDS.forEach(function (fd) {
    var w = document.createElement('div');
    var id = 'map-' + fd[0];
    var opts = '<option value="-1">— absente —</option>' + cols.map(function (c, i) { return '<option value="' + i + '"' + (map[fd[0]] === i ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('');
    w.innerHTML = '<label class="lbl" for="' + id + '">' + fd[1] + '</label><select id="' + id + '">' + opts + '</select>';
    mr.appendChild(w);
    w.querySelector('select').addEventListener('change', function (e) { state.map[fd[0]] = +e.target.value; });
  });
  var prev = '<tr>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr>' + rows.slice(0, 4).map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('');
  $('csvPrev').innerHTML = prev;
  $('mapBox').classList.remove('hide');
  var d = $('dropCsv'); d.classList.add('has'); d.dataset.loaded = '1'; d.innerHTML = '<strong>' + esc(name) + '</strong><br>' + rows.length + ' points · cliquer pour changer';
  $('csvInfo').textContent = header ? 'En-tête détecté. Vérifiez la correspondance des colonnes.' : 'Pas d\u2019en-tête : ordre supposé Matricule, X, Y, Z, Code. Vérifiez ci-dessous.';
}

// ---------- DXF ----------
function parseDxf(text) {
  var L = text.split(/\r?\n/), pairs = [];
  for (var i = 0; i + 1 < L.length; i += 2) pairs.push([parseInt(L[i].trim(), 10), L[i + 1].replace(/\s+$/, '')]);
  var res = { units: null, ents: [], pts: [], layers: {} };
  var sec = null, i2 = 0;
  function ent(start) { var e = { type: pairs[start][1], g: [] }, k = start + 1; while (k < pairs.length && pairs[k][0] !== 0) { e.g.push(pairs[k]); k++; } return [e, k]; }
  while (i2 < pairs.length) {
    var p = pairs[i2];
    if (p[0] === 0 && p[1] === 'SECTION') { sec = pairs[i2 + 1] ? pairs[i2 + 1][1] : null; i2 += 2; continue; }
    if (p[0] === 0 && p[1] === 'ENDSEC') { sec = null; i2++; continue; }
    if (sec === 'HEADER' && p[0] === 9 && p[1] === '$INSUNITS') { res.units = parseInt(pairs[i2 + 1][1], 10); i2 += 2; continue; }
    if (sec === 'ENTITIES' && p[0] === 0) { var r = ent(i2); res.ents.push(r[0]); i2 = r[1]; continue; }
    i2++;
  }
  // build point-like features
  var lastInsert = null, poly = null;
  res.ents.forEach(function (e) {
    var g = function (c) { for (var j = 0; j < e.g.length; j++) if (e.g[j][0] === c) return e.g[j][1]; return null; };
    var all = function (c) { return e.g.filter(function (x) { return x[0] === c; }).map(function (x) { return x[1]; }); };
    var layer = g(8) || '0'; res.layers[layer] = (res.layers[layer] || 0) + 1;
    var t = e.type;
    if (t === 'POINT' || t === 'INSERT') {
      var pt = { x: num(g(10)), y: num(g(20)), z: num(g(30) || '0'), layer: layer, kind: t === 'POINT' ? 'point' : 'bloc', name: null, explicit: true };
      res.pts.push(pt); lastInsert = t === 'INSERT' ? pt : null;
    } else if (t === 'ATTRIB' && lastInsert) {
      var tag = (g(2) || '').toUpperCase(), val = g(1);
      if (/^(NOM|NAME|MATRICULE|PT|POINT|NUM|ID|NO|PTNUM)$/.test(tag) || (!lastInsert.name && val && !isFinite(num(val)))) lastInsert.name = val;
      if (/^(ALT|Z|ALTITUDE|ELEV|COTE)$/.test(tag) && isFinite(num(val))) lastInsert.attrZ = num(val);
    } else if (t === 'SEQEND') { lastInsert = null; poly = null; }
    else if (t === 'LINE') {
      res.pts.push({ x: num(g(10)), y: num(g(20)), z: num(g(30) || '0'), layer: layer, kind: 'ligne' });
      res.pts.push({ x: num(g(11)), y: num(g(21)), z: num(g(31) || '0'), layer: layer, kind: 'ligne' });
    } else if (t === 'LWPOLYLINE') {
      var xs = all(10), ys = all(20), el = num(g(38) || '0');
      for (var k = 0; k < xs.length; k++) res.pts.push({ x: num(xs[k]), y: num(ys[k]), z: el, layer: layer, kind: 'polyligne' });
    } else if (t === 'POLYLINE') { poly = layer; }
    else if (t === 'VERTEX') { res.pts.push({ x: num(g(10)), y: num(g(20)), z: num(g(30) || '0'), layer: poly || layer, kind: 'polyligne' }); }
  });
  res.pts = res.pts.filter(function (p) { return isFinite(p.x) && isFinite(p.y); });
  return res;
}
var UNITS = { 0: 'non précisées', 1: 'pouces', 2: 'pieds', 4: 'millimètres', 5: 'centimètres', 6: 'mètres', 7: 'kilomètres' };
function loadDxf(text, name, res) {
  try { state.dxf = res || parseDxf(text); } catch (e) { $('dxfInfo').textContent = 'Lecture impossible : ce fichier ne semble pas être un DXF texte.'; return; }
  state.dxfName = name;
  var d = $('dropDxf'); d.classList.add('has'); d.dataset.loaded = '1';
  var nExp = state.dxf.pts.filter(function (p) { return p.explicit; }).length;
  d.innerHTML = '<strong>' + esc(name) + '</strong><br>' + nExp + ' points et blocs · ' + state.dxf.pts.length + ' sommets au total · cliquer pour changer';
  $('dxfInfo').textContent = 'Unités déclarées : ' + (UNITS[state.dxf.units] || (state.dxf.units == null ? 'non précisées' : 'code ' + state.dxf.units)) + ' · calques : ' + Object.keys(state.dxf.layers).length;
}

// ---------- spatial grid ----------
function Grid(pts, cell) { this.c = cell; this.m = new Map(); var self = this; pts.forEach(function (p, i) { var k = Math.floor(p.x / cell) + ':' + Math.floor(p.y / cell); if (!self.m.has(k)) self.m.set(k, []); self.m.get(k).push(i); }); this.pts = pts; }
Grid.prototype.near = function (x, y, r) { var out = [], c = this.c, gx = Math.floor(x / c), gy = Math.floor(y / c), s = Math.ceil(r / c); for (var i = gx - s; i <= gx + s; i++) for (var j = gy - s; j <= gy + s; j++) { var a = this.m.get(i + ':' + j); if (a) for (var k = 0; k < a.length; k++) { var p = this.pts[a[k]], d = Math.hypot(p.x - x, p.y - y); if (d <= r) out.push([a[k], d]); } } return out; };

// ---------- run ----------
$('btnRun').addEventListener('click', run);
function run() {
  save();
  if (!state.rows.length) { $('runMsg').textContent = 'Chargez d\u2019abord le levé GNSS.'; return; }
  var m = state.map;
  if (m.e < 0 || m.n < 0) { $('runMsg').textContent = 'Indiquez au moins les colonnes X et Y.'; return; }
  $('runMsg').textContent = '';
  var P = state.rows.map(function (r, i) {
    var g = function (k) { return m[k] >= 0 ? r[m[k]] : undefined; };
    return { i: i, name: m.name >= 0 ? String(g('name')) : String(i + 1), e: num(g('e')), n: num(g('n')), z: num(g('z')), code: m.code >= 0 ? String(g('code') || '').trim() : '', sol: g('sol'), hp: num(g('hp')), vp: num(g('vp')), pdop: num(g('pdop')), sats: num(g('sats')), ant: num(g('ant')), date: g('date') };
  }).filter(function (p) { return isFinite(p.e) && isFinite(p.n); });
  var T = { H: +$('tH').value, V: +$('tV').value, pdop: +$('tPdop').value, sat: +$('tSat').value, ctlH: +$('tCtlH').value, ctlV: +$('tCtlV').value, out: +$('tOut').value, dxf: +$('tDxf').value, search: +$('tSearch').value };
  // precision unit: if median > 0.5 assume cm or mm already? assume metres if values < 1
  var hpVals = P.map(function (p) { return p.hp; }).filter(isFinite), unitP = median(hpVals) < 0.5 ? 100 : 1; // to cm
  var refs = $('refPts').value.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { var a = l.split(/[;\t,]/).map(function (s) { return s.trim(); }); return { name: a[0], e: num(a[1]), n: num(a[2]), z: num(a[3]) }; }).filter(function (r) { return r.name && isFinite(r.e) && isFinite(r.n); });
  var refNames = new Set(refs.map(function (r) { return r.name.toUpperCase(); }));
  var detail = P.filter(function (p) { return !refNames.has(p.name.toUpperCase()); });
  var codes = new Set($('codes').value.split(/[,;\n\r]+/).map(function (s) { return s.trim().toUpperCase(); }).filter(Boolean));
  var C = [], D = [];
  function add(o) { C.push(o); }
  function defect(pt, ctl, val) { D.push({ pt: pt, ctl: ctl, val: val }); }

  // 1 solution
  if (m.sol >= 0) {
    var notFix = detail.filter(function (p) { var s = String(p.sol || '').toLowerCase().trim(); if (/float|flott/.test(s)) return true; if (/fix/.test(s)) return false; if (s === '4') return false; return true; });
    notFix.forEach(function (p) { defect(p.name, 'Solution non fixe', esc(p.sol || 'vide')); });
    var pct = detail.length ? 100 * (detail.length - notFix.length) / detail.length : 100;
    add({ id: 'G1', nom: 'Solution fixée', el: 'Précision de position · absolue', mes: 'Part des points de détail en solution fixe', meth: 'Interne, exhaustive', res: fr(pct, 1) + ' % (' + notFix.length + ' hors solution fixe)', seuil: '100 %', v: notFix.length ? 'NC' : 'C', blq: true });
  } else add({ id: 'G1', nom: 'Solution fixée', el: 'Précision de position · absolue', mes: 'Part des points en solution fixe', meth: 'Interne, exhaustive', res: 'Colonne absente du fichier', seuil: '100 %', v: 'NE', blq: true });

  function precCheck(id, nom, key, seuil, lab) {
    if (m[key] < 0) { add({ id: id, nom: nom, el: 'Précision de position · absolue', mes: lab, meth: 'Interne, exhaustive', res: 'Colonne absente du fichier', seuil: '≤ ' + fr(seuil, 1) + ' cm', v: 'NE', blq: true }); return; }
    var bad = detail.filter(function (p) { return isFinite(p[key]) && p[key] * unitP > seuil + 1e-9; });
    bad.forEach(function (p) { defect(p.name, nom, fr(p[key] * unitP, 1) + ' cm'); });
    var mx = Math.max.apply(null, detail.map(function (p) { return p[key] * unitP; }).filter(isFinite));
    add({ id: id, nom: nom, el: 'Précision de position · absolue', mes: lab, meth: 'Interne, exhaustive', res: 'Max ' + fr(mx, 1) + ' cm · ' + bad.length + ' point(s) au-delà', seuil: '≤ ' + fr(seuil, 1) + ' cm', v: bad.length ? 'NC' : 'C', blq: true });
  }
  precCheck('G2', 'Précision horizontale estimée', 'hp', T.H, 'Précision horizontale annoncée par le récepteur');
  precCheck('G3', 'Précision verticale estimée', 'vp', T.V, 'Précision verticale annoncée par le récepteur');

  // 4 geometry
  if (m.pdop >= 0 || m.sats >= 0) {
    var badG = detail.filter(function (p) { return (isFinite(p.pdop) && p.pdop > T.pdop) || (isFinite(p.sats) && p.sats < T.sat); });
    badG.forEach(function (p) { defect(p.name, 'Géométrie satellitaire', 'PDOP ' + fr(p.pdop, 1) + ' · ' + (isFinite(p.sats) ? p.sats : '—') + ' sat.'); });
    add({ id: 'G4', nom: 'Géométrie satellitaire', el: 'Précision de position · absolue', mes: 'PDOP maximal et satellites minimum', meth: 'Interne, exhaustive', res: badG.length + ' point(s) hors seuil', seuil: 'PDOP ≤ ' + fr(T.pdop, 1) + ' · ≥ ' + T.sat + ' sat.', v: badG.length ? 'R' : 'C', blq: false });
  } else add({ id: 'G4', nom: 'Géométrie satellitaire', el: 'Précision de position · absolue', mes: 'PDOP et satellites', meth: 'Interne, exhaustive', res: 'Colonnes absentes', seuil: 'PDOP ≤ ' + fr(T.pdop, 1) + ' · ≥ ' + T.sat + ' sat.', v: 'NE', blq: false });

  // 5 control points
  var ctlRows = [];
  if (refs.length) {
    var byName = {}; P.forEach(function (p) { (byName[p.name.toUpperCase()] = byName[p.name.toUpperCase()] || []).push(p); });
    var nBad = 0, nMeas = 0;
    refs.forEach(function (r) {
      var ms = byName[r.name.toUpperCase()] || [];
      if (!ms.length) { ctlRows.push({ name: r.name, st: 'Non mesurée' }); return; }
      ms.forEach(function (p) { nMeas++; var dh = Math.hypot(p.e - r.e, p.n - r.n) * 100, dz = isFinite(r.z) && isFinite(p.z) ? (p.z - r.z) * 100 : NaN; var bad = dh > T.ctlH + 1e-9 || (isFinite(dz) && Math.abs(dz) > T.ctlV + 1e-9); if (bad) { nBad++; defect(p.name, 'Point de contrôle', 'Δplan ' + fr(dh, 1) + ' cm · Δz ' + fr(dz, 1) + ' cm'); } ctlRows.push({ name: r.name, de: (p.e - r.e) * 100, dn: (p.n - r.n) * 100, dh: dh, dz: dz, st: bad ? 'NC' : 'C' }); });
    });
    var missing = ctlRows.filter(function (c) { return c.st === 'Non mesurée'; }).length;
    add({ id: 'G5', nom: 'Points de contrôle', el: 'Précision de position · absolue', mes: 'Écart en plan et en altitude sur bornes connues', meth: 'Externe, ' + refs.length + ' borne(s) de référence', res: nMeas + ' mesure(s) · ' + nBad + ' hors tolérance' + (missing ? ' · ' + missing + ' borne(s) non mesurée(s)' : ''), seuil: '≤ ' + fr(T.ctlH, 1) + ' cm en plan · ≤ ' + fr(T.ctlV, 1) + ' cm en altitude', v: nBad ? 'NC' : (nMeas ? (missing ? 'R' : 'C') : 'NC'), blq: true });
  } else add({ id: 'G5', nom: 'Points de contrôle', el: 'Précision de position · absolue', mes: 'Écart sur bornes connues', meth: 'Externe', res: 'Aucune borne de référence saisie', seuil: '≤ ' + fr(T.ctlH, 1) + ' cm · ≤ ' + fr(T.ctlV, 1) + ' cm', v: 'NE', blq: true });

  // 6 duplicates
  var seen = {}, dups = [];
  P.forEach(function (p) { var k = p.name.toUpperCase(); if (seen[k] && !refNames.has(k)) dups.push(p.name); seen[k] = 1; });
  dups.forEach(function (n) { defect(n, 'Matricule en double', ''); });
  add({ id: 'G6', nom: 'Doublons de matricule', el: 'Cohérence logique · conceptuelle', mes: 'Matricules en double (hors bornes de contrôle)', meth: 'Interne, exhaustive', res: dups.length + '', seuil: '0', v: dups.length ? 'NC' : 'C', blq: true });

  // 7 codes
  if (m.code >= 0) {
    var badC = detail.filter(function (p) { return !codes.has(p.code.toUpperCase().split(/[\s_\-\.]/)[0]); });
    badC.forEach(function (p) { defect(p.name, 'Code hors liste', esc(p.code || 'vide')); });
    add({ id: 'G7', nom: 'Codes valides', el: 'Cohérence logique · de domaine', mes: 'Points dont le code est hors de la liste du cabinet', meth: 'Interne, exhaustive', res: badC.length + '', seuil: '0', v: badC.length ? 'NC' : 'C', blq: true });
  } else add({ id: 'G7', nom: 'Codes valides', el: 'Cohérence logique · de domaine', mes: 'Codes hors liste', meth: 'Interne, exhaustive', res: 'Colonne absente', seuil: '0', v: 'NE', blq: true });

  // 8 antenna
  if (m.ant >= 0) {
    var chg = []; for (var a = 1; a < P.length; a++) if (isFinite(P[a].ant) && isFinite(P[a - 1].ant) && Math.abs(P[a].ant - P[a - 1].ant) > 1e-6) chg.push(P[a]);
    chg.forEach(function (p, k) { defect(p.name, 'Changement de hauteur d\u2019antenne', fr(p.ant, 3) + ' m'); });
    add({ id: 'G8', nom: 'Hauteur d\u2019antenne', el: 'Cohérence logique · de domaine', mes: 'Changements de hauteur en cours de levé', meth: 'Interne, exhaustive', res: chg.length + ' changement(s) à justifier', seuil: '0 non justifié', v: chg.length ? 'R' : 'C', blq: true });
  } else add({ id: 'G8', nom: 'Hauteur d\u2019antenne', el: 'Cohérence logique · de domaine', mes: 'Changements de hauteur', meth: 'Interne', res: 'Colonne absente', seuil: '0 non justifié', v: 'NE', blq: true });

  // 9 outliers
  var zp = detail.filter(function (p) { return isFinite(p.z); }), outl = [];
  if (zp.length >= 5) {
    var gr = new Grid(zp.map(function (p) { return { x: p.e, y: p.n }; }), 20);
    zp.forEach(function (p, idx) {
      var nb = gr.near(p.e, p.n, 30).filter(function (x) { return x[0] !== idx; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 8);
      if (nb.length < 3) return; var md = median(nb.map(function (x) { return zp[x[0]].z; }));
      if (Math.abs(p.z - md) > T.out) { outl.push(p); defect(p.name, 'Altitude aberrante', 'z ' + fr(p.z, 3) + ' m · médiane voisins ' + fr(md, 3) + ' m'); }
    });
    add({ id: 'G9', nom: 'Altitudes aberrantes', el: 'Cohérence logique · conceptuelle', mes: 'Écart à la médiane des 8 voisins (rayon 30 m)', meth: 'Interne, exhaustive', res: outl.length + ' point(s)', seuil: '0, ou justifié (> ' + fr(T.out, 2) + ' m)', v: outl.length ? 'R' : 'C', blq: false });
  } else add({ id: 'G9', nom: 'Altitudes aberrantes', el: 'Cohérence logique · conceptuelle', mes: 'Écart aux voisins', meth: 'Interne', res: 'Trop peu de points avec altitude', seuil: '0', v: 'NE', blq: false });

  // 10 parasites
  var para = P.filter(function (p) { return /test|essai|tmp|temp|xxx|bidon/i.test(p.name + ' ' + p.code); });
  para.forEach(function (p) { defect(p.name, 'Point parasite probable', esc(p.code)); });
  add({ id: 'G10', nom: 'Points parasites', el: 'Exhaustivité · excédent', mes: 'Points de test ou d\u2019essai laissés dans le levé', meth: 'Interne, exhaustive', res: para.length + '', seuil: '0', v: para.length ? 'R' : 'C', blq: false });

  // 11 coverage
  add({ id: 'G11', nom: 'Couverture de l\u2019emprise', el: 'Exhaustivité · omission', mes: 'Part de l\u2019emprise commandée couverte', meth: 'Externe (emprise du devis)', res: 'Emprise non fournie à l\u2019outil', seuil: '100 %', v: 'NE', blq: true });

  // DXF coherence
  var dx = state.dxf, dxfStats = null;
  if (dx) {
    var unitsOk = dx.units === 6 || dx.units === 0 || dx.units == null;
    var allp = dx.pts, gr2 = new Grid(allp, Math.max(T.search, 0.5));
    var exNamed = {}; allp.forEach(function (p, i) { if (p.name) exNamed[String(p.name).toUpperCase()] = i; });
    var missingP = [], moved = [], zdiff = [], z0 = [], used = new Set(), layerBad = [];
    var cl = {}; $('codeLayer').value.split(/\r?\n/).forEach(function (l) { var a = l.split('='); if (a.length === 2 && a[0].trim()) cl[a[0].trim().toUpperCase()] = a[1].trim().toUpperCase(); });
    // extent check
    var inExt = P.some(function (p) { return gr2.near(p.e, p.n, Math.max(T.search, 5)).length; });
    detail.forEach(function (p) {
      var j = exNamed[p.name.toUpperCase()], d;
      if (j != null) d = Math.hypot(allp[j].x - p.e, allp[j].y - p.n);
      else { var nb = gr2.near(p.e, p.n, T.search).sort(function (a, b) { return a[1] - b[1]; }); if (!nb.length) { missingP.push(p); defect(p.name, 'Absent du plan', 'aucun objet à moins de ' + fr(T.search, 2) + ' m'); return; } j = nb[0][0]; d = nb[0][1]; }
      used.add(j); var q = allp[j];
      if (d * 1000 > T.dxf + 1e-9) { moved.push(p); defect(p.name, 'Déplacé dans le plan', fr(d * 1000, 1) + ' mm'); }
      var qz = isFinite(q.attrZ) ? q.attrZ : q.z;
      if (isFinite(p.z) && Math.abs(p.z) > 0.001) {
        if (!isFinite(qz) || Math.abs(qz) < 1e-9) { z0.push(p); defect(p.name, 'Altitude nulle dans le plan', 'terrain ' + fr(p.z, 3) + ' m · plan 0'); }
        else if (Math.abs(qz - p.z) * 1000 > T.dxf + 1e-9) { zdiff.push(p); defect(p.name, 'Altitude modifiée dans le plan', 'Δz ' + fr((qz - p.z) * 1000, 1) + ' mm'); }
      }
      var want = cl[p.code.toUpperCase()]; if (want && q.layer.toUpperCase() !== want) { layerBad.push(p); defect(p.name, 'Calque incohérent avec le code', esc(p.code) + ' → ' + esc(q.layer) + ' (attendu ' + esc(want) + ')'); }
    });
    var added = [];
    var gRaw = new Grid(P.map(function (p) { return { x: p.e, y: p.n }; }), Math.max(T.search, 0.5));
    allp.forEach(function (q) { if (q.explicit && !gRaw.near(q.x, q.y, T.search).length) { added.push(q); defect(q.name || ('(' + fr(q.x, 3) + ' ; ' + fr(q.y, 3) + ')'), 'Ajouté dans le plan sans origine terrain', esc(q.layer)); } });
    add({ id: 'P1', nom: 'Système et unités du plan', el: 'Cohérence logique · de format', mes: 'Unités en mètres, plan dans l\u2019emprise du levé', meth: 'Interne', res: 'Unités : ' + (UNITS[dx.units] || 'code ' + dx.units) + ' · ' + (inExt ? 'plan superposé au levé' : 'plan hors de l\u2019emprise du levé'), seuil: 'Mètres · même emprise', v: unitsOk && inExt ? 'C' : 'NC', blq: true });
    add({ id: 'P2', nom: 'Points conservés', el: 'Exhaustivité · omission', mes: 'Points terrain absents du plan', meth: 'Externe (données brutes), exhaustive', res: missingP.length + ' / ' + detail.length, seuil: '0, ou justifié', v: missingP.length ? 'NC' : 'C', blq: true });
    add({ id: 'P3', nom: 'Points ajoutés', el: 'Exhaustivité · excédent', mes: 'Points ou blocs du plan sans origine terrain', meth: 'Externe, exhaustive', res: added.length + '', seuil: '0, ou justifié', v: added.length ? 'NC' : 'C', blq: true });
    add({ id: 'P4', nom: 'Positions inchangées', el: 'Précision de position · absolue', mes: 'Écart en plan entre point terrain et point du plan', meth: 'Externe, exhaustive', res: moved.length + ' point(s) déplacé(s)', seuil: '≤ ' + fr(T.dxf, 1) + ' mm', v: moved.length ? 'NC' : 'C', blq: true });
    add({ id: 'P5', nom: 'Altitudes inchangées', el: 'Précision de position · absolue', mes: 'Écart en altitude, altitudes nulles dans le plan', meth: 'Externe, exhaustive', res: zdiff.length + ' modifiée(s) · ' + z0.length + ' à Z = 0', seuil: '≤ ' + fr(T.dxf, 1) + ' mm · aucun Z = 0', v: zdiff.length || z0.length ? 'NC' : 'C', blq: true });
    add({ id: 'P6', nom: 'Code et calque', el: 'Exactitude thématique · classification', mes: 'Points dont le calque ne correspond pas au code', meth: 'Externe, exhaustive', res: Object.keys(cl).length ? layerBad.length + '' : 'Correspondance code → calque non saisie', seuil: '0', v: Object.keys(cl).length ? (layerBad.length ? 'R' : 'C') : 'NE', blq: false });
    var l0 = dx.layers['0'] || 0;
    add({ id: 'P7', nom: 'Objets sur le calque 0', el: 'Cohérence logique · conceptuelle', mes: 'Objets dessinés sur le calque 0', meth: 'Interne, exhaustive', res: l0 + '', seuil: '0', v: l0 ? 'R' : 'C', blq: false });
  }

  render(C, D, ctlRows, P, detail, refs, unitP);
}

// ---------- render ----------
function render(C, D, ctl, P, detail, refs, unitP) {
  var blkNC = C.some(function (c) { return c.blq && c.v === 'NC'; });
  var anyR = C.some(function (c) { return c.v === 'R' || (!c.blq && c.v === 'NC'); });
  var neBlk = C.filter(function (c) { return c.blq && c.v === 'NE'; }).length;
  var v = blkNC ? ['ko', 'Non conforme', 'Au moins un contrôle bloquant est en défaut : rien ne part avant reprise.'] : anyR || neBlk ? ['warn', 'Conforme avec réserves', (anyR ? 'Des contrôles non bloquants sont à justifier. ' : '') + (neBlk ? neBlk + ' contrôle(s) bloquant(s) non évalué(s) faute de données.' : '')] : ['ok', 'Conforme', 'Tous les contrôles sont conformes.'];
  var vd = $('verdict'); vd.className = 'verdict ' + v[0];
  vd.innerHTML = '<span class="big">' + v[1] + '</span><span>' + v[2] + '</span>';
  var now = new Date();
  $('repSub').textContent = 'Contrôle du ' + now.toLocaleDateString('fr-FR') + ' à ' + now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '';
  var e = P.map(function (p) { return p.e; }), n = P.map(function (p) { return p.n; });
  var meta = [['Dossier', $('dDossier').value || '—'], ['Client', $('dClient').value || '—'], ['Chantier', $('dChantier').value || '—'], ['Technicien', $('dTech').value || '—'], ['Contrôleur', $('dCtrl').value || '—'], ['Système de coordonnées', $('dEpsg').selectedOptions[0].text], ['Levé', state.csvName + ' · ' + P.length + ' points (' + detail.length + ' de détail, ' + (P.length - detail.length) + ' de contrôle)'], ['Emprise du levé', 'X ' + fr(Math.min.apply(null, e), 2) + ' à ' + fr(Math.max.apply(null, e), 2) + ' · Y ' + fr(Math.min.apply(null, n), 2) + ' à ' + fr(Math.max.apply(null, n), 2)], ['Plan', state.dxf ? state.dxfName : 'non fourni'], ['Unité des précisions', unitP === 100 ? 'mètres dans le fichier, converties en cm' : 'centimètres dans le fichier']];
  $('repMeta').innerHTML = meta.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('');
  $('tblChecks').innerHTML = '<tr><th>Contrôle</th><th>Élément · sous-élément</th><th>Mesure</th><th>Méthode</th><th>Résultat</th><th>Niveau accepté</th><th>Verdict</th></tr>' + C.map(function (c) { return '<tr><td><strong>' + c.nom + '</strong><br><span class="muted">' + c.id + (c.blq ? ' · bloquant' : '') + '</span></td><td>' + c.el + '</td><td>' + c.mes + '</td><td>' + c.meth + '</td><td>' + c.res + '</td><td>' + c.seuil + '</td><td>' + pill(c.v) + '</td></tr>'; }).join('');
  $('defSub').textContent = D.length ? D.length + ' défaut(s) à reprendre ou à justifier.' : 'Aucun défaut détecté.';
  $('tblDefects').innerHTML = D.length ? '<tr><th>Point</th><th>Contrôle</th><th>Valeur constatée</th></tr>' + D.map(function (d) { return '<tr><td><strong>' + esc(d.pt) + '</strong></td><td>' + d.ctl + '</td><td>' + d.val + '</td></tr>'; }).join('') : '';
  $('ctlCard').classList.toggle('hide', !ctl.length);
  $('tblCtl').innerHTML = '<tr><th>Borne</th><th>ΔX (cm)</th><th>ΔY (cm)</th><th>Δ plan (cm)</th><th>ΔZ (cm)</th><th>Verdict</th></tr>' + ctl.map(function (c) { return c.st === 'Non mesurée' ? '<tr><td>' + esc(c.name) + '</td><td colspan="4" class="muted">Non mesurée dans le levé</td><td>' + pill('R') + '</td></tr>' : '<tr><td>' + esc(c.name) + '</td><td>' + fr(c.de, 1) + '</td><td>' + fr(c.dn, 1) + '</td><td>' + fr(c.dh, 1) + '</td><td>' + fr(c.dz, 1) + '</td><td>' + pill(c.st) + '</td></tr>'; }).join('');
  $('report').classList.remove('hide');
  $('report').scrollIntoView({ behavior: 'smooth', block: 'start' });
}


// ---------- export ----------
function reportHtml() {
  var css = ''; Array.prototype.forEach.call(document.styleSheets, function (s) { try { Array.prototype.forEach.call(s.cssRules, function (r) { css += r.cssText + '\n'; }); } catch (e) { /* feuille externe */ } });
  var rep = $('report').cloneNode(true);
  rep.querySelectorAll('.noprint').forEach(function (n) { n.remove(); });
  var ta = rep.querySelector('#reserves'); if (ta) { var p = document.createElement('p'); p.textContent = $('reserves').value || '—'; ta.replaceWith(p); }
  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Rapport de qualité ' + esc($('dDossier').value || '') + '</title><style>' + css + '</style></head><body><header class="top"><div class="in"><div><h1>' + esc(window.CGE_CONFIG.cabinet.nom) + ' <span>· Rapport de qualité</span></h1><p>Contrôles selon ISO 19157-1 et la norme qualité du cabinet</p></div></div></header><main>' + rep.innerHTML + '</main><p style="text-align:center;color:#5b6670;font-size:12px">Ouvrez ce fichier dans un navigateur puis Fichier › Imprimer › Enregistrer en PDF.</p></body></html>';
}
var dlP = (window.claude && window.claude.use) ? window.claude.use('downloads') : Promise.resolve(null);
$('btnDl').addEventListener('click', function () {
  var name = 'rapport_qualite_' + ($('dDossier').value || 'dossier').replace(/[^\w\-]+/g, '_') + '_' + new Date().toLocaleDateString('fr-CA') + '.html';
  dlP.then(function (dl) {
    if (!dl) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([reportHtml()], { type: 'text/html' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); $('dlMsg').textContent = 'Rapport téléchargé. Ouvrez-le puis imprimez-le en PDF.'; return; }
    return dl.save({ filename: name, data: new Blob([reportHtml()], { type: 'text/html' }) }).then(function () { $('dlMsg').textContent = 'Rapport téléchargé. Ouvrez-le puis imprimez-le en PDF.'; });
  }).catch(function () { $('dlMsg').textContent = 'Téléchargement annulé.'; });
});
$('btnPrint').addEventListener('click', function () { try { window.print(); } catch (e) {} });
$('btnCopy').addEventListener('click', function () {
  var t = $('report').innerText.replace(/\n{3,}/g, '\n\n');
  try { navigator.clipboard.writeText(t).then(function () { $('dlMsg').textContent = 'Texte du rapport copié.'; }, function () { $('dlMsg').textContent = 'Copie refusée par le navigateur.'; }); } catch (e) { $('dlMsg').textContent = 'Copie indisponible.'; }
});

// ---------- demo ----------
$('btnDemo').addEventListener('click', function () {
  var rows = ['Matricule;X;Y;Z;Code;Solution;HRMS;VRMS;PDOP;Sats;AntH;Date'];
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  rows.push('B1;401250.012;587320.008;24.362;BOR;FIXED;0.008;0.012;1.6;16;1.800;2027-01-14');
  for (var i = 1; i <= 40; i++) {
    var x = 401250 + (i % 8) * 12.5 + rnd(), y = 587320 + Math.floor(i / 8) * 11 + rnd(), z = 24 + 0.05 * (i % 8) + 0.08 * Math.floor(i / 8) + rnd() * 0.05;
    var code = ['BAT', 'CLO', 'TN', 'ARB', 'VOI'][i % 5], sol = 'FIXED', h = 0.006 + rnd() * 0.008, v = 0.01 + rnd() * 0.01, pd = 1.4 + rnd(), sat = 14 + Math.floor(rnd() * 6), ant = 1.8;
    if (i === 7) sol = 'FLOAT'; if (i === 12) h = 0.034; if (i === 18) code = 'XYZ'; if (i === 25) z += 2.4; if (i === 30) ant = 2.0; if (i === 33) pd = 6.2;
    rows.push((i === 21 ? 120 : 100 + i) + ';' + x.toFixed(3) + ';' + y.toFixed(3) + ';' + z.toFixed(3) + ';' + code + ';' + sol + ';' + h.toFixed(3) + ';' + v.toFixed(3) + ';' + pd.toFixed(1) + ';' + sat + ';' + ant.toFixed(3) + ';2027-01-14');
  }
  rows.push('B1;401250.041;587320.011;24.335;BOR;FIXED;0.009;0.013;1.7;15;1.800;2027-01-14');
  loadCsv(rows.join('\n'), 'exemple_leve.csv');
  $('refPts').value = 'B1;401250.000;587320.000;24.350';
  $('dDossier').value = 'DEMO'; $('dClient').value = 'Exemple'; $('dChantier').value = 'Chantier fictif'; $('dTech').value = 'TEC';
  $('runMsg').textContent = 'Exemple chargé : un levé fictif avec des erreurs volontaires. Cliquez sur « Lancer le contrôle ».';
});
})();
