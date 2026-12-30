// e-cadastre : cartothèque des localités et SIG web (Leaflet + Supabase)
import * as D from '../dt/dt-core.js?v=7481a14dae';
import * as G from './sig-core.js?v=7481a14dae';
import { leaflet, fonds } from './leaflet.js?v=7481a14dae';
import * as Y from './ecad-symbologie.js?v=7481a14dae';
import * as T from './ecad-table.js?v=7481a14dae';

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = (v, d = 0) => (+v || 0).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const E = { locs: [], couches: [], cur: null, map: null, layers: {}, data: {}, objets: {}, edit: null, hl: null };
const sb = () => window.gpSB;
const msg = (t, w) => { const e = $('ecMsg'); e.textContent = t; e.style.color = w ? '#b3261e' : ''; };
if (!$('ecCards')) throw new Error('panneau absent');

// ------------------------------------------------------------ cartothèque
async function loadList() {
  if (!sb()) return;
  const [a, b] = await Promise.all([sb().from('ecad_localites').select('*').order('nom'), sb().from('ecad_couches').select('*').order('cree_le')]);
  if (a.error) { msg('Lecture impossible : ' + a.error.message + '. La base e-cadastre est-elle installée ?', true); return; }
  E.locs = a.data || []; E.couches = b.data || []; renderCards();
}
function renderCards() {
  $('ecCards').innerHTML = E.locs.map(l => {
    const C = E.couches.filter(c => c.localite_id === l.id), parc = C.filter(c => c.genre === 'parcelles'), np = parc.reduce((s, c) => s + (c.nb_objets || 0), 0);
    const last = C.length ? new Date(C[C.length - 1].cree_le).toLocaleDateString('fr-FR') : '';
    return `<button type="button" class="mod ec-card" data-id="${l.id}"><span class="${np ? 'live' : 'soon'}">${np ? nf(np) + ' parcelles' : 'Aucune donnée'}</span><h3>${esc(l.nom)}</h3><p>${esc(l.region ? 'Région ' + l.region : '')} · UTM ${l.zone_utm}N<br>${C.length} couche(s)${last ? ' · mise à jour le ' + last : ''}</p></button>`;
  }).join('') || '<p class="muted">Aucune localité.</p>';
  $('ecCards').querySelectorAll('.ec-card').forEach(b => b.addEventListener('click', () => open(b.dataset.id)));
}
addEventListener('gp-session', loadList);
if (window.gpSB) loadList();
$('ecAddLoc').addEventListener('click', () => $('ecLocForm').classList.toggle('hide'));
$('ecLocCancel').addEventListener('click', () => $('ecLocForm').classList.add('hide'));
$('ecLocForm').addEventListener('submit', async e => {
  e.preventDefault(); const lat = parseFloat($('ecLat').value.replace(',', '.')), lon = parseFloat($('ecLon').value.replace(',', '.'));
  const r = await sb().from('ecad_localites').insert({ nom: $('ecNom').value.trim(), region: $('ecRegion').value.trim(), zone_utm: +$('ecZone').value, lat: isFinite(lat) ? lat : null, lon: isFinite(lon) ? lon : null });
  if (r.error) { msg('Création refusée : ' + r.error.message, true); return; }
  $('ecLocForm').reset(); $('ecLocForm').classList.add('hide'); loadList();
});

// ------------------------------------------------------------ SIG web d'une localité
async function open(id) {
  const l = E.locs.find(x => x.id === id); if (!l) return; E.cur = l;
  $('ecList').classList.add('hide'); $('ecView').classList.remove('hide'); $('ecTitle').textContent = l.nom + (l.region ? ' · ' + l.region : '');
  $('ecFound').textContent = ''; $('ecUp').textContent = ''; $('ecSearch').value = '';
  let L; try { L = await leaflet(); } catch (e) { $('ecStats').textContent = e.message; return; }
  if (!E.map) {
    E.map = L.map('ecMap', { zoomControl: true, preferCanvas: true });
    const { Plan: plan, Satellite: sat } = fonds(L);
    sat.addTo(E.map); E.base = { 'Satellite': sat, 'Plan': plan };
    E.ctl = L.control.layers(E.base, {}, { collapsed: true }).addTo(E.map);
    L.control.scale({ imperial: false }).addTo(E.map);
    E.map.on('zoomend moveend', labels);
  }
  setTimeout(() => E.map.invalidateSize(), 50);
  for (const k of Object.keys(E.layers)) { E.map.removeLayer(E.layers[k]); E.ctl.removeLayer(E.layers[k]); }
  E.layers = {}; E.data = {}; E.objets = {}; E.edit = null; T.fermer(); surligner(null);
  if (l.lat != null) E.map.setView([l.lat, l.lon], 15);
  await loadLayers();
}
$('ecBack').addEventListener('click', () => { $('ecView').classList.add('hide'); $('ecList').classList.remove('hide'); renderCards(); });
$('ecFull').addEventListener('click', () => { const w = $('ecWrap'); if (document.fullscreenElement) document.exitFullscreen(); else if (w.requestFullscreen) w.requestFullscreen().then(() => setTimeout(() => E.map.invalidateSize(), 200)); });
document.addEventListener('fullscreenchange', () => setTimeout(() => E.map && E.map.invalidateSize(), 200));

const styleDe = c => { const d = Y.parDefaut(c.genre, E.data[c.id]); return E.edit && E.edit.id === c.id ? E.edit.s : Y.verifier(c.symbologie, d); };
// Objet mis en évidence ; un clic le traverse
function surligner(l) {
  if (E.hl) { E.hl.remove(); E.hl = null; }
  if (l) E.hl = window.L.geoJSON(l.toGeoJSON(), { interactive: false, style: { color: '#b84a10', weight: 4, fillOpacity: 0.1 }, pointToLayer: (f, ll) => window.L.circleMarker(ll, { radius: 10, interactive: false }) }).addTo(E.map);
}
const etendue = l => (l.getBounds ? l.getBounds() : window.L.latLngBounds([l.getLatLng()]));
function popup(p) {
  const P = Object.entries(p), ph = P.filter(([k, v]) => T.estPhoto(k, v));
  return (ph.length ? '<div class="ec-ph">' + ph.map(([k, v]) => `<a href="${esc(v)}" target="_blank" rel="noopener noreferrer" title="Ouvrir ${esc(k)} en grand"><img src="${esc(v)}" alt="${esc(k)}" referrerpolicy="no-referrer"><span>${esc(k)}</span></a>`).join('') + '</div>' : '')
    + '<table class="ec-pop">' + P.filter(x => !ph.includes(x)).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${T.valeur(k, v)}</td></tr>`).join('') + '</table>';
}
// Photo absente ou refusée : le cadre le dit, et le lien reste
document.addEventListener('error', e => { const a = e.target.closest && e.target.closest('.ec-ph a'); if (a && e.target.tagName === 'IMG') { e.target.remove(); a.classList.add('ko'); a.querySelector('span').textContent += ' : photo indisponible, ouvrir le lien'; } }, true);
async function loadLayers() {
  const L = window.L, C = E.couches.filter(c => c.localite_id === E.cur.id);
  let bounds = null;
  for (const c of C) {
    try {
      let gj = E.data[c.id];
      if (!gj) { const r = await sb().storage.from('ecadastre').download(c.chemin); if (r.error) throw r.error; gj = JSON.parse(await r.data.text()); E.data[c.id] = gj; }
      const objets = E.objets[c.id] = new Map();
      const lay = L.geoJSON(gj, {
        style: Y.versLeaflet(styleDe(c)),
        pointToLayer: (f, ll) => L.circleMarker(ll),
        onEachFeature: (f, l2) => { l2.bindPopup(() => popup(f.properties || {}), { minWidth: 240, maxWidth: 340, maxHeight: Math.round(($('ecMap').clientHeight || 480) * 0.65) }); l2._num = f.properties && f.properties.NUM; l2._genre = c.genre; objets.set(f, l2); l2.on('click', () => { if (T.tableOuverte() === c.id) { surligner(l2); T.montrer(f); } }); }
      }).addTo(E.map);
      E.layers[c.id] = lay; E.ctl.addOverlay(lay, esc(c.nom));
      const b = lay.getBounds(); if (b.isValid()) bounds = bounds ? bounds.extend(b) : b;
    } catch (e) { console.error(e); }
  }
  // îlots au-dessus des parcelles
  Object.entries(E.layers).forEach(([id, l]) => { const c = C.find(x => x.id === id); if (c && c.genre === 'ilots') l.bringToFront(); });
  if (bounds) E.map.fitBounds(bounds, { padding: [20, 20] });
  renderSide(); labels();
}
let labelsOn = false;
function labels() {
  if (!E.map) return; const on = E.map.getZoom() >= 18;
  if (on === labelsOn && on === false) return; labelsOn = on;
  for (const lay of Object.values(E.layers)) lay.eachLayer(l => {
    if (l._genre !== 'parcelles' && l._genre !== 'ilots') return;
    if (on && l._num && E.map.getBounds().intersects(etendue(l))) { if (!l.getTooltip()) l.bindTooltip(esc(l._genre === 'ilots' ? 'Îlot ' + l._num : l._num), { permanent: true, direction: 'center', className: 'ec-tip' }); }
    else if (l.getTooltip()) l.unbindTooltip();
  });
}
function renderSide() {
  const C = E.couches.filter(c => c.localite_id === E.cur.id);
  const parc = C.filter(c => c.genre === 'parcelles'), il = C.filter(c => c.genre === 'ilots');
  let anomalies = 0; for (const c of parc) for (const f of (E.data[c.id] || { features: [] }).features) if (f.properties.CONTROLE && f.properties.CONTROLE !== 'OK') anomalies++;
  const surf = parc.reduce((s, c) => s + (c.surface_m2 || 0), 0);
  $('ecStats').innerHTML = `<div class="kpis" style="margin:0;grid-template-columns:1fr 1fr"><div class="kpi"><strong>${nf(parc.reduce((s, c) => s + c.nb_objets, 0))}</strong><span>Parcelles</span></div><div class="kpi"><strong>${nf(il.reduce((s, c) => s + c.nb_objets, 0))}</strong><span>Îlots</span></div><div class="kpi"><strong>${nf(surf / 10000, 2)}</strong><span>Hectares lotis</span></div><div class="kpi"><strong style="color:${anomalies ? '#b3261e' : ''}">${nf(anomalies)}</strong><span>À vérifier</span></div></div>`;
  $('ecLayers').innerHTML = C.length ? C.map(c => `<div class="ec-lay"><input type="checkbox" data-id="${c.id}"${E.layers[c.id] && !E.map.hasLayer(E.layers[c.id]) ? '' : ' checked'} aria-label="Afficher ${esc(c.nom)}"><span title="${esc(c.nom)} · ${esc(c.source)} · ${new Date(c.cree_le).toLocaleDateString('fr-FR')}">${esc(c.nom)} <span class="muted">(${nf(c.nb_objets)})</span></span><button type="button" data-zoom="${c.id}" title="Zoomer" aria-label="Zoomer sur ${esc(c.nom)}">⌖</button><button type="button" data-dl="${c.id}" title="Télécharger (GeoJSON)" aria-label="Télécharger ${esc(c.nom)}">⭳</button><button type="button" data-del="${c.id}" title="Supprimer" aria-label="Supprimer ${esc(c.nom)}" style="color:#b3261e">×</button></div>${E.data[c.id] ? `<div class="ec-act"><button type="button" data-tab="${c.id}">Table attributaire</button><button type="button" data-sty="${c.id}" aria-expanded="${!!E.edit && E.edit.id === c.id}">Symbologie</button></div>` : ''}<div class="ec-sty" id="ecSty-${c.id}"></div>`).join('') : '<p class="muted" style="font-size:13px;margin:0">Aucune couche : ajoutez le plan de la localité ci-dessous.</p>';
  $('ecLayers').querySelectorAll('input').forEach(i => i.addEventListener('change', () => { const l = E.layers[i.dataset.id]; if (!l) return; if (i.checked) l.addTo(E.map); else E.map.removeLayer(l); }));
  $('ecLayers').querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => { const l = E.layers[b.dataset.zoom]; if (l && l.getBounds().isValid()) E.map.fitBounds(l.getBounds()); }));
  $('ecLayers').querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', () => { const c = C.find(x => x.id === b.dataset.dl), gj = E.data[c.id]; if (!gj) return; const u = URL.createObjectURL(new Blob([JSON.stringify(gj)], { type: 'application/geo+json' })); const a = document.createElement('a'); a.href = u; a.download = (E.cur.nom + '_' + c.nom).replace(/[^\w\-]+/g, '_') + '.geojson'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 3000); }));
  $('ecLayers').querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { if (T.tableOuverte() === b.dataset.tab) return T.fermer(); surligner(null); const c = C.find(x => x.id === b.dataset.tab); T.ouvrir(c.id, c.nom, E.data[c.id]); tailleCarte(); $('ecTab').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }));
  $('ecLayers').querySelectorAll('[data-sty]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.sty, ferme = E.edit && E.edit.id === id; abandonner(); if (!ferme) { const c = C.find(x => x.id === id); E.edit = { id, s: structuredClone(styleDe(c)), nb: 5, methode: 'quantiles', rampe: 'bleu' }; } renderSide(); }));
  reglerSymbologie(); legende();
  $('ecLayers').querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => delLayer(b.dataset.del)));
}
async function delLayer(id) {
  const c = E.couches.find(x => x.id === id); if (!c || !confirm('Supprimer la couche « ' + c.nom + ' » de ' + E.cur.nom + ' ? Cette action est définitive.')) return;
  const r = await sb().from('ecad_couches').delete().eq('id', id); if (r.error) { alert('Suppression refusée : ' + r.error.message); return; }
  await sb().storage.from('ecadastre').remove([c.chemin]);
  if (T.tableOuverte() === id) T.fermer();
  if (E.edit && E.edit.id === id) E.edit = null;
  if (E.layers[id]) { E.map.removeLayer(E.layers[id]); E.ctl.removeLayer(E.layers[id]); delete E.layers[id]; }
  E.couches = E.couches.filter(x => x.id !== id); renderSide();
}

// ------------------------------------------------------------ table attributaire
const tailleCarte = () => setTimeout(() => E.map && E.map.invalidateSize(), 50);
T.brancher((id, f) => { const l = E.objets[id] && E.objets[id].get(f); if (!l) return; const b = etendue(l); surligner(l); if (b.isValid()) E.map.fitBounds(b, { maxZoom: 19, padding: [60, 60] }); }, () => { surligner(null); tailleCarte(); });

// ------------------------------------------------------------ symbologie
const coucheDe = id => E.couches.find(x => x.id === id);
function appliquer(c) { if (E.layers[c.id]) E.layers[c.id].setStyle(Y.versLeaflet(styleDe(c))); legende(); }
function abandonner() { if (!E.edit) return; const c = coucheDe(E.edit.id); E.edit = null; if (c) appliquer(c); }
function legende() {
  const L = E.couches.filter(c => c.localite_id === E.cur.id && E.data[c.id]).map(c => {
    const s = styleDe(c), R = Y.legende(s, E.data[c.id], c.nom), p = Math.round(s.opacite * 100);
    return (s.mode === 'unique' ? '' : `<strong>${esc(c.nom)}</strong>`) + R.map(r => `<span><i style="background:${s.remplir ? `color-mix(in srgb,${r.c} ${p}%,transparent)` : 'transparent'};border-color:${s.trait && s.trait !== '#ffffff' ? s.trait : r.c}"></i>${esc(r.t)}</span>`).join('');
  });
  $('ecLeg').innerHTML = L.join(''); $('ecLeg').classList.toggle('hide', !L.length);
}
function reglerSymbologie(note) {
  if (!E.edit) return; const c = coucheDe(E.edit.id), box = c && $('ecSty-' + c.id); if (!box) return;
  const e = E.edit, s = e.s, gj = E.data[c.id], F = Y.champs(gj), num = F.filter(f => f.num);
  const opt = (L, v) => L.map(o => `<option value="${esc(o[0])}"${String(o[0]) === String(v) ? ' selected' : ''}>${esc(o[1])}</option>`).join('');
  const coul = (k, v, t) => `<label class="ec-col"><input type="color" data-k="${k}" value="${v}"><span>${esc(t)}</span></label>`;
  const plage = (k, t, a, b, p) => `<label class="ec-rng"><span>${t}</span><input type="range" data-n="${k}" min="${a}" max="${b}" step="${p}" value="${s[k]}"></label>`;
  let h = `<label class="lbl">Représentation<select data-a="mode">${opt([['unique', 'Couleur unique']].concat(F.length ? [['valeurs', 'Une couleur par valeur']] : [], num.length ? [['tranches', 'Dégradé par tranches']] : []), s.mode)}</select></label>`;
  if (s.mode !== 'unique') h += `<label class="lbl">Champ<select data-a="champ">${opt((s.mode === 'tranches' ? num : F).map(f => [f.nom, f.nom]), s.champ)}</select></label>`;
  if (s.mode === 'tranches') h += `<div class="ec-2"><label class="lbl">Classes<select data-a="nb">${opt([3, 4, 5, 6, 7].map(n => [n, n]), e.nb)}</select></label><label class="lbl">Couleurs<select data-a="rampe">${opt(Object.entries(Y.RAMPES).map(([k, r]) => [k, r.nom]), e.rampe)}</select></label></div><label class="lbl">Découpage<select data-a="methode">${opt([['quantiles', 'Autant d’objets par classe'], ['egaux', 'Intervalles égaux']], e.methode)}</select></label>`;
  if (s.mode === 'unique') h += coul('fond', s.fond, 'Couleur');
  else {
    const L = s.mode === 'valeurs' ? s.valeurs.map(v => [v.c, v.v || 'Sans valeur']) : s.classes.map(k => [k.c, nf(k.min, 2) + ' à ' + nf(k.max, 2)]);
    h += '<div class="ec-cols">' + L.map((v, i) => coul(i, v[0], v[1])).join('') + coul('autres', s.autres, s.mode === 'valeurs' ? 'Autres valeurs' : 'Sans valeur') + '</div>';
    if (s.mode === 'valeurs' && e.total > s.valeurs.length) h += `<p class="muted">${nf(e.total)} valeurs différentes : les ${Y.MAX_VALEURS} plus fréquentes ont leur couleur.</p>`;
  }
  h += `<label class="ec-col"><input type="checkbox" data-b="remplir"${s.remplir ? ' checked' : ''}><span>Remplir les surfaces</span></label>` + plage('opacite', 'Opacité', 0, 1, 0.05) + plage('epaisseur', 'Contour', 0, 8, 0.1)
    + `<label class="ec-col"><input type="checkbox" data-b="trait"${s.trait ? ' checked' : ''}><span>Contour d’une autre couleur</span></label>` + (s.trait ? coul('trait', s.trait, 'Couleur du contour') : '')
    + (gj.features.some(f => f.geometry && /Point$/.test(f.geometry.type)) ? plage('rayon', 'Taille des points', 1, 20, 1) : '')
    + `<div class="row" style="gap:6px;margin-top:8px"><button type="button" class="btn small" data-x="ok">Enregistrer</button><button type="button" class="btn small sec" data-x="defaut">Par défaut</button><button type="button" class="btn small sec" data-x="non">Annuler</button></div><p class="ec-note" role="status">${esc(note || '')}</p>`;
  box.innerHTML = h;
  const maj = foyer => { appliquer(c); reglerSymbologie(); const x = foyer && $('ecSty-' + c.id).querySelector(foyer); if (x) x.focus(); };
  const calculer = () => {
    if (s.mode === 'valeurs') { const r = Y.valeursDe(gj, s.champ); s.valeurs = r.valeurs; e.total = r.total; }
    if (s.mode === 'tranches') s.classes = Y.classer(gj, s.champ, +e.nb, e.methode, e.rampe);
  };
  box.querySelectorAll('[data-a]').forEach(i => i.addEventListener('change', () => {
    const a = i.dataset.a; if (a === 'mode' || a === 'champ') s[a] = i.value; else e[a] = i.value;
    if (a === 'mode' && s.mode !== 'unique') { const L = s.mode === 'tranches' ? num : F; if (!L.some(f => f.nom === s.champ)) s.champ = L[0].nom; s.autres = '#8a949e'; s.remplir = true; s.opacite = Math.max(s.opacite, 0.5); }
    calculer(); maj(`[data-a="${a}"]`);
  }));
  box.querySelectorAll('[data-k]').forEach(i => i.addEventListener('input', () => { const k = i.dataset.k; if (/^\d+$/.test(k)) s[s.mode === 'valeurs' ? 'valeurs' : 'classes'][+k].c = i.value; else s[k] = i.value; appliquer(c); }));
  box.querySelectorAll('[data-n]').forEach(i => i.addEventListener('input', () => { s[i.dataset.n] = +i.value; appliquer(c); }));
  box.querySelectorAll('[data-b]').forEach(i => i.addEventListener('change', () => { const k = i.dataset.b; s[k] = k === 'trait' ? (i.checked ? '#16202a' : '') : i.checked; maj(`[data-b="${k}"]`); }));
  box.querySelector('[data-x=non]').addEventListener('click', () => { abandonner(); renderSide(); });
  box.querySelector('[data-x=defaut]').addEventListener('click', () => { e.s = Y.parDefaut(c.genre, gj); appliquer(c); reglerSymbologie('Couleurs d’origine : enregistrez pour les garder.'); });
  box.querySelector('[data-x=ok]').addEventListener('click', async ev => {
    ev.target.disabled = true; const v = JSON.stringify(s) === JSON.stringify(Y.parDefaut(c.genre, gj)) ? null : structuredClone(s);
    const r = await sb().rpc('ecad_symbologie', { p_couche: c.id, p_style: v });
    if (r.error) { if (E.edit === e) reglerSymbologie('Enregistrement refusé : ' + r.error.message); return; }
    c.symbologie = v; if (E.edit === e) { E.edit = null; renderSide(); $('ecUp').textContent = 'Symbologie de « ' + c.nom + ' » enregistrée.'; }
  });
}

// ------------------------------------------------------------ recherche d'un lot
function search() {
  const q = $('ecSearch').value.trim(); if (!q) return; const hits = [];
  for (const lay of Object.values(E.layers)) lay.eachLayer(l => { if (l._genre === 'parcelles' && l._num && String(l._num).split('&').includes(q)) hits.push(l); });
  surligner(null);
  if (!hits.length) { $('ecFound').textContent = 'Lot ' + q + ' introuvable dans les couches affichées.'; return; }
  const l = hits[0]; E.map.fitBounds(etendue(l), { maxZoom: 19, padding: [60, 60] });
  surligner(l);
  setTimeout(() => l.openPopup(), 350);
  $('ecFound').textContent = hits.length > 1 ? hits.length + ' parcelles portent ce numéro : la première est affichée.' : 'Lot ' + q + ' trouvé.';
}
$('ecGo').addEventListener('click', search);
$('ecSearch').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); search(); } });

// ------------------------------------------------------------ ajout de données
let libre = null;
async function readPlan(f) {
  const buf = await f.arrayBuffer(), head = new TextDecoder('latin1').decode(new Uint8Array(buf.slice(0, 6)));
  if (/\.dwg$/i.test(f.name) || /^AC10\d\d/.test(head)) {
    if (!libre) { const mod = await import('../dt/vendor/libredwg/dist/libredwg-web.js'); libre = { lib: await mod.LibreDwg.create(new URL('../dt/vendor/libredwg/wasm', import.meta.url).href), T: mod.Dwg_File_Type }; }
    const data = libre.lib.dwg_read_data(new Uint8Array(buf), libre.T.DWG); if (!data) throw new Error('DWG illisible, enregistrez-le en DXF');
    const db = libre.lib.convert(data); try { libre.lib.dwg_free(data); } catch (e) { /* rien */ } return D.fromLibreDwg(db);
  }
  return D.parseDXF(buf);
}
const up = t => { $('ecUp').textContent = t; };
async function store(genre, nom, gj, source, surf) {
  const path = E.cur.id + '/' + Date.now() + '_' + genre + '.geojson';
  const r = await sb().storage.from('ecadastre').upload(path, new Blob([JSON.stringify(gj)], { type: 'application/geo+json' }), { contentType: 'application/geo+json', upsert: false });
  if (r.error) throw new Error('envoi refusé : ' + r.error.message);
  const ins = await sb().from('ecad_couches').insert({ localite_id: E.cur.id, nom, genre, chemin: path, nb_objets: gj.features.length, surface_m2: surf, source }).select().single();
  if (ins.error) { await sb().storage.from('ecadastre').remove([path]); throw new Error('enregistrement refusé : ' + ins.error.message); }
  E.couches.push(ins.data); E.data[ins.data.id] = gj;
}
$('ecFile').addEventListener('change', async () => {
  const files = [...$('ecFile').files]; if (!files.length || !E.cur) return; $('ecFile').disabled = true;
  const bilans = [];
  for (const f of files) {
    try {
      const base = f.name.replace(/\.[^.]+$/, '');
      if (/\.(geo)?json$/i.test(f.name)) {
        up('Lecture de ' + f.name + '…'); const gj = JSON.parse(await f.text()); if (!gj.features) throw new Error('ce fichier n’est pas une collection GeoJSON');
        const genre = /ilot|îlot/i.test(f.name) ? 'ilots' : /parcel|lot/i.test(f.name) ? 'parcelles' : 'autre';
        const surf = gj.features.reduce((s, x) => s + (+(x.properties || {}).SURF_M2 || 0), 0) || null;
        up('Envoi de ' + f.name + '…'); await store(genre, base, gj, f.name, surf); bilans.push(f.name + ' : ' + gj.features.length + ' objets');
      } else {
        up('Lecture de ' + f.name + '…'); const M = await readPlan(f);
        const g = D.guessLayers(M), r = D.guessTextRoles(M);
        up('Reconstruction des parcelles de ' + f.name + '…'); await new Promise(res => setTimeout(res, 20));
        const { out, rep } = G.convert(M, { lim: new Set(g.lots), ilotLim: new Set(g.ilots), numTxt: l => r.lot.includes(l), ilotTxt: l => r.ilot.includes(l), idTxt: r.id.length ? l => r.id.includes(l) : null, sectionLim: r.sectionLim.length ? new Set(r.sectionLim) : null, sectionTxt: l => r.sectionTxt.includes(l), seulementNumerotees: true });
        if (!out.parcelles.length) throw new Error('aucune parcelle fermée et numérotée trouvée (calques des lots : ' + (g.lots.join(', ') || 'aucun') + ', numéros : ' + (r.lot.join(', ') || 'aucun') + ')');
        const crs = E.cur.zone_utm === 29 ? 32629 : 32630, surf = out.parcelles.reduce((s, p) => s + p.a.SURF_M2, 0);
        up('Envoi des parcelles…'); await store('parcelles', base + ' – parcelles', JSON.parse(G.toGeoJSON('poly', out.parcelles, crs)), f.name, surf);
        if (out.ilots.length) { up('Envoi des îlots…'); await store('ilots', base + ' – îlots', JSON.parse(G.toGeoJSON('poly', out.ilots, crs)), f.name, out.ilots.reduce((s, p) => s + p.a.SURF_M2, 0)); }
        const P = rep.parcelles;
        bilans.push(`${f.name} : ${out.parcelles.length} parcelles, ${out.ilots.length} îlots (calques ${g.lots.join(', ')} ; numéros ${r.lot.join(', ')})${P.doublons.length ? ' · ' + P.doublons.length + ' doublon(s)' : ''}${P.orphelins.length ? ' · ' + P.orphelins.length + ' numéro(s) hors contour fermé' : ''}`);
      }
    } catch (e) { console.error(e); bilans.push(f.name + ' : impossible, ' + e.message); }
  }
  up(bilans.join(' — '));
  for (const k of Object.keys(E.layers)) { E.map.removeLayer(E.layers[k]); E.ctl.removeLayer(E.layers[k]); } E.layers = {};
  await loadLayers();
  $('ecFile').disabled = false; $('ecFile').value = '';
});
addEventListener('resize', () => { if (E.map && !$('ecView').classList.contains('hide')) setTimeout(() => E.map.invalidateSize(), 50); });
window.__gpEC = E;
