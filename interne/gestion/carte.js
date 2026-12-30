/* CGE SOLAM · Carte des affaires, colorées selon leur statut */
import { $, esc } from './comptoir.js?v=622f98a591';
import { lirePosition } from './calculs.js?v=622f98a591';
import { aLOuverture } from './onglet.js?v=622f98a591';
import { leaflet, fonds } from '../sig/leaflet.js?v=622f98a591';

// Couleurs contrôlées pour les daltoniens ; le repère porte aussi un numéro d'étape.
const ETAPES = { demande: ['1', '#5b6670'], preparation: ['2', '#1a78d6'], terrain: ['3', '#b86800'], traitement: ['4', '#5b35c9'], controle: ['5', '#d6408c'], livre: ['6', '#00806b'], annule: ['×', '#5b6670'] };
const G = () => window.gpG;
const caches = new Set();
let L = null, carte = null, couche = null, cadre = false, pose = null;

const signe = s => '<i class="ca-pt' + (s === 'annule' || s === 'demande' ? ' vide' : '') + '" style="--c:' + ETAPES[s][1] + '">' + ETAPES[s][0] + '</i>';
const lieu = d => [d.adresse_site, d.quartier, d.commune].filter(Boolean).join(', ');

function legende() {
  const n = {}; G().dossiers.forEach(d => { n[d.statut] = (n[d.statut] || 0) + 1; });
  $('caLeg').innerHTML = Object.keys(ETAPES).map(s => '<button type="button" class="ca-leg" data-s="' + s + '" aria-pressed="' + !caches.has(s) + '">' + signe(s) + ' ' + G().STATUT[s] + ' <span class="muted">' + (n[s] || 0) + '</span></button>').join('');
  $('caLeg').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const s = b.dataset.s; if (caches.has(s)) caches.delete(s); else caches.add(s); rendre(); $('caLeg').querySelector('[data-s=' + s + ']').focus(); }));
}
function bulle(d, p) {
  const el = document.createElement('div');
  el.innerHTML = '<strong>' + esc(G().refTxt(d)) + '</strong> <span class="pill ' + G().STATUT_CLS[d.statut] + '">' + G().STATUT[d.statut] + '</span><br>' + esc(d.objet || G().PRESTA[d.prestation]) + '<br>' + esc(d.client_nom) + (lieu(d) ? '<br><span class="muted">' + esc(lieu(d)) + '</span>' : '') + '<br><span class="muted">Responsable : ' + esc(G().techName(d.technicien_id)) + '</span><div class="row" style="gap:10px;margin-top:8px"><button type="button" class="btn small">Ouvrir l’affaire</button><a href="https://www.google.com/maps/dir/?api=1&destination=' + p.lat + ',' + p.lon + '" target="_blank" rel="noopener">Itinéraire</a></div>';
  el.querySelector('button').addEventListener('click', () => G().openDossier(d.id));
  return el;
}
function repere(d, p, k, n) {
  // Affaires au même endroit : les repères s'écartent en cercle, chacun garde sa couleur.
  const r = n > 1 ? Math.max(15, n * 4.5) : 0, a = 2 * Math.PI * k / n, x = Math.round(r * Math.cos(a)), y = Math.round(r * Math.sin(a));
  return L.marker([p.lat, p.lon], { title: G().refTxt(d) + ' · ' + d.client_nom + ' · ' + G().STATUT[d.statut], alt: G().refTxt(d) + ', ' + G().STATUT[d.statut], icon: L.divIcon({ className: 'ca-ic', html: signe(d.statut), iconSize: [28, 28], iconAnchor: [14 - x, 14 - y], popupAnchor: [x, y - 12] }) }).bindPopup(() => bulle(d, p));
}

function rendre() {
  legende();
  const vus = G().dossiers.filter(d => !caches.has(d.statut)).map(d => ({ d, p: lirePosition(d.localisation) }));
  const places = vus.filter(x => !x.p.motif), sans = vus.filter(x => x.p.motif), loin = places.filter(x => x.p.horsCI);
  $('caNb').textContent = places.length + ' affaire' + (places.length > 1 ? 's' : '') + ' sur la carte' + (sans.length ? ', ' + sans.length + ' sans position' : '');
  if (carte) {
    couche.clearLayers();
    const lieux = {}; places.forEach(x => { const c = x.p.lat.toFixed(5) + x.p.lon.toFixed(5); (lieux[c] = lieux[c] || []).push(x); });
    Object.values(lieux).forEach(l => l.forEach((x, k) => repere(x.d, x.p, k, l.length).addTo(couche)));
    const cible = places.filter(x => !x.p.horsCI);
    if (!cadre && cible.length) { cadre = true; carte.fitBounds(cible.map(x => [x.p.lat, x.p.lon]), { padding: [50, 50], maxZoom: 14 }); }
  }
  const admin = G().isAdmin();
  const lignes = loin.map(x => ({ d: x.d, m: 'Position hors de Côte d’Ivoire, à vérifier' })).concat(sans.map(x => ({ d: x.d, m: x.p.motif })));
  $('caSansC').classList.toggle('hide', !lignes.length);
  $('caSans').innerHTML = '<table class="stack"><thead><tr><th>Affaire</th><th>Lieu connu</th><th>À corriger</th><th></th></tr></thead><tbody>' + lignes.map(({ d, m }) => '<tr><td><strong>' + esc(G().refTxt(d)) + '</strong> <span class="pill ' + G().STATUT_CLS[d.statut] + '">' + G().STATUT[d.statut] + '</span><br><span class="muted">' + esc([d.client_nom, d.objet].filter(Boolean).join(' · ')) + '</span></td><td>' + (esc(lieu(d)) || '—') + '</td><td>' + m + (d.localisation ? '<br><span class="muted ca-txt">' + esc(d.localisation) + '</span>' : '') + '</td><td><div class="row" style="gap:6px">' + (admin ? '<button class="btn small" type="button" data-pose="' + d.id + '">Placer sur la carte</button>' : '') + '<button class="btn small sec" type="button" data-ouvrir="' + d.id + '">Ouvrir</button></div></td></tr>').join('') + '</tbody></table>';
  $('caSans').querySelectorAll('[data-ouvrir]').forEach(b => b.addEventListener('click', () => G().openDossier(+b.dataset.ouvrir)));
  $('caSans').querySelectorAll('[data-pose]').forEach(b => b.addEventListener('click', () => commencer(+b.dataset.pose)));
}

// ---------- placer une affaire à la main (direction) ----------
function commencer(id) {
  if (!carte) { G().toast('La carte n’est pas disponible.'); return; }
  finir(); pose = { id, m: null };
  const d = G().dossiers.find(x => x.id === id);
  $('caPoseT').textContent = 'Cliquez sur la carte à l’emplacement de ' + G().refTxt(d) + ' (' + d.client_nom + '), puis enregistrez.' + (d.localisation ? ' La position remplacera le texte actuel, qui restera dans le journal de l’affaire.' : '');
  $('caPose').classList.remove('hide'); $('caOk').disabled = true; $('caMap').classList.add('pose');
  $('caPose').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function finir() {
  if (pose && pose.m) pose.m.remove();
  pose = null; $('caPose').classList.add('hide'); $('caMap').classList.remove('pose');
}
function poser(e) {
  if (!pose) return;
  if (pose.m) pose.m.setLatLng(e.latlng);
  else pose.m = L.marker(e.latlng, { draggable: true, zIndexOffset: 1000, icon: L.divIcon({ className: 'ca-ic', html: '<i class="ca-pt neuf">+</i>', iconSize: [34, 34], iconAnchor: [17, 17] }) }).addTo(carte);
  $('caOk').disabled = false;
}
async function enregistrer() {
  if (!pose || !pose.m) return;
  const g = G(), d = g.dossiers.find(x => x.id === pose.id), q = pose.m.getLatLng().wrap(), t = q.lat.toFixed(6) + ', ' + q.lng.toFixed(6);
  $('caOk').disabled = true;
  const r = await window.gpSB.from('dossiers').update({ localisation: t }).eq('id', d.id).select().single();
  if (r.error) { $('caOk').disabled = false; g.toast('Position refusée : ' + r.error.message); return; }
  await g.journal(d.id, 'Position placée sur la carte : ' + t + (d.localisation ? ' (remplace « ' + d.localisation + ' »)' : '') + '.');
  finir(); g.toast('Position enregistrée.'); g.reload();
}

async function ouvrir() {
  if (!carte) {
    try { L = await leaflet(); } catch (e) { $('caMsg').textContent = 'Fond de ' + e.message; $('caMsg').classList.remove('hide'); rendre(); return; }
    if (!carte) {
      $('caMsg').classList.add('hide');
      const f = fonds(L); carte = L.map('caMap').setView([7.6, -5.55], 7); f.Plan.addTo(carte);
      L.control.layers(f, null, { collapsed: false }).addTo(carte); L.control.scale({ imperial: false }).addTo(carte);
      couche = L.layerGroup().addTo(carte); carte.on('click', poser);
    }
  }
  carte.invalidateSize(); rendre();
}
$('caNon').addEventListener('click', finir);
$('caOk').addEventListener('click', enregistrer);
aLOuverture('carte', ouvrir);
