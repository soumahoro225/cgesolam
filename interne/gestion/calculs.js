/* CGE SOLAM · Règles du tableau de bord, de la carte et de la rentabilité (sans affichage) */
import { utmToLonLat } from '../sig/sig-core.js?v=99b3ed52e7';

export const JOURS_ETALONNAGE = 30;
export const ecart = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);

// ---------- position d'une affaire ----------
const enCI = (lat, lon) => lat > 4 && lat < 11 && lon > -9 && lon < -2.3;
function point(lat, lon) {
  if (!enCI(lat, lon) && enCI(lon, lat)) [lat, lon] = [lon, lat]; // longitude saisie en premier
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return { motif: 'Coordonnées impossibles' };
  return { lat, lon, horsCI: !enCI(lat, lon) };
}
const N = '(-?\\d{1,3}(?:\\.\\d+)?)', PAIRE = N + '\\s*,\\s*\\+?' + N;
const LIENS = ['!3d' + N + '!4d' + N, '[?&](?:q|query|ll|sll|center|destination|daddr)=(?:loc:)?' + PAIRE, 'mlat=' + N + '&mlon=' + N, '/(?:place|search|dir/)/?' + PAIRE, '@' + PAIRE, '#map=[\\d.]+/' + N + '/' + N].map(x => new RegExp(x));

// Lit le champ « localisation » (texte libre) : { lat, lon, horsCI } ou { motif }
export function lirePosition(texte) {
  let t = String(texte || '').trim().replace(/[\u2212\u2013]/g, '-');
  if (!t) return { motif: 'Position non renseignée' };
  if (/^https?:\/\//i.test(t)) {
    try { t = decodeURIComponent(t); } catch (e) { /* lien mal codé : lu tel quel */ }
    for (const r of LIENS) { const m = r.exec(t); if (m) return point(+m[1], +m[2]); }
    return { motif: /goo\.gl/i.test(t) ? 'Lien court : il ne contient pas les coordonnées' : 'Lien sans coordonnées' };
  }
  // Degrés, minutes, secondes : 5°20'53"N 3°55'24"O
  const dms = [...t.matchAll(/(\d{1,3})\s*°\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*['′’]\s*)?(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:"|″|”|''|’’)\s*)?([NSEOW])/gi)];
  if (dms.length === 2) {
    const v = dms.map(m => { const c = m[4].toUpperCase(), n = x => +String(x || 0).replace(',', '.'); return { c, v: (n(m[1]) + n(m[2]) / 60 + n(m[3]) / 3600) * (/[SOW]/.test(c) ? -1 : 1) }; });
    const la = v.find(x => /[NS]/.test(x.c)), lo = v.find(x => /[EOW]/.test(x.c));
    if (la && lo) return point(la.v, lo.v);
  }
  // Degrés décimaux, avec un point ou une virgule
  const p = /^(-?\d{1,3}\.\d+)\s*°?\s*([NS])?\s*[,;\s]\s*(-?\d{1,3}\.\d+)\s*°?\s*([EOW])?$/i.exec(t) || /^(-?\d{1,3},\d+)\s*°?\s*([NS])?\s*[,;\s]\s*(-?\d{1,3},\d+)\s*°?\s*([EOW])?$/i.exec(t);
  if (p) { const n = x => +x.replace(',', '.'), s = (v, c) => /[SOW]/i.test(c || '') ? -Math.abs(v) : v; return point(s(n(p[1]), p[2]), s(n(p[3]), p[4])); }
  // Coordonnées UTM : seulement si la zone est écrite, car la Côte d'Ivoire en a deux
  const grands = t.match(/\d{6,7}(?:[.,]\d{1,3}(?!\d))?/g);
  if (grands && grands.length === 2) {
    const zone = /(?:^|\D)(29|30)(?:\s*N)?(?!\d)/i.exec(t.replace(/\d{6,7}(?:[.,]\d{1,3}(?!\d))?/g, ' '));
    if (!zone) return { motif: 'Coordonnées UTM sans la zone (29N ou 30N)' };
    const [x, y] = grands.map(g => +g.replace(',', '.')), place = (e, n) => { const ll = utmToLonLat(e, n, +zone[1]); return point(ll[1], ll[0]); };
    // Ordre saisi : X puis Y. L'ordre inverse n'est essayé que si le point tombe hors du pays.
    const p = place(x, y), q = p.motif || p.horsCI ? place(y, x) : p;
    return q.motif || q.horsCI ? p : q;
  }
  return { motif: 'Texte sans coordonnées' };
}

// ---------- affaires en retard ----------
// Une affaire n'a pas de date de livraison : le retard se lit sur la date prévue d'intervention, les interventions et les délais des procédures.
export function retards(d, jour, interv, procedures, etapes) {
  if (d.statut === 'livre' || d.statut === 'annule') return [];
  const r = [];
  if (d.date_prevue && d.date_prevue < jour && ['demande', 'preparation', 'terrain'].includes(d.statut)) r.push({ jours: ecart(d.date_prevue, jour), type: 'date', date: d.date_prevue });
  interv.filter(i => i.dossier_id === d.id && i.statut === 'prevue' && i.jour < jour).forEach(i => r.push({ jours: ecart(i.jour, jour), type: 'intervention', date: i.jour }));
  procedures.filter(p => p.dossier_id === d.id && p.statut === 'en_cours').forEach(p => {
    const e = etapes.filter(x => x.procedure_id === p.id && !x.date_faite).sort((a, b) => a.ordre - b.ordre || a.id - b.id)[0];
    const n = e && e.date_debut && e.delai_jours > 0 ? ecart(e.date_debut, jour) - e.delai_jours : 0;
    if (n > 0) r.push({ jours: n, type: 'procedure', libelle: e.libelle });
  });
  return r.sort((a, b) => b.jours - a.jours);
}

// ---------- étalonnages ----------
export function etalonnages(materiel, jour) {
  const actifs = materiel.filter(m => m.etat !== 'hors_service');
  return {
    prevoir: actifs.filter(m => m.prochain_etalonnage && ecart(jour, m.prochain_etalonnage) <= JOURS_ETALONNAGE).sort((a, b) => a.prochain_etalonnage.localeCompare(b.prochain_etalonnage)),
    sansDate: actifs.filter(m => ['gnss', 'station_totale', 'niveau'].includes(m.categorie) && !m.prochain_etalonnage)
  };
}

// ---------- rentabilité, hors taxes ----------
// Facturé : factures et acomptes émis, moins les avoirs. Un achat compte hors taxes si sa TVA est récupérable, sinon TTC.
export function rentabilite(dossiers, X, valideesSeulement) {
  const L = new Map(dossiers.map(d => [d.id, { d, facture: 0, heures: 0, temps: 0, sansCout: 0, achats: 0, depenses: 0 }]));
  const hors = { facture: 0, heures: 0, temps: 0, sansCout: 0, achats: 0, depenses: 0 };
  const cout = new Map(X.couts.map(c => [c.agent_id, +c.cout_horaire])), feuille = new Map(X.pointages.map(p => [p.id, p])), agents = new Set();
  const ligne = id => L.get(id) || hors;
  X.factures.forEach(f => { if (f.statut !== 'brouillon') ligne(f.dossier_id).facture += (f.type === 'avoir' ? -1 : 1) * +f.total_ht; });
  X.achats.forEach(a => { if (a.statut !== 'annule') ligne(a.dossier_id).achats += +(a.tva_deductible ? a.total_ht : a.total_ttc); });
  const compte = p => p && (!valideesSeulement || p.statut === 'valide');
  X.temps.forEach(t => {
    const p = feuille.get(t.pointage_id); if (!compte(p)) return;
    const l = ligne(t.dossier_id), h = +t.heures, c = cout.get(p.agent_id);
    l.heures += h; if (c) l.temps += h * c; else { l.sansCout += h; if (l !== hors) agents.add(p.agent_id); }
  });
  X.depenses.forEach(t => { if (compte(feuille.get(t.pointage_id))) ligne(t.dossier_id).depenses += +t.montant; });
  const lignes = [...L.values()].filter(l => l.facture || l.heures || l.achats || l.depenses);
  lignes.forEach(l => { l.marge = l.facture - l.temps - l.achats - l.depenses; l.taux = l.facture > 0 ? l.marge / l.facture : null; });
  return { lignes, hors, agentsSansCout: [...agents] };
}
