// Symbologie des couches e-cadastre (cœur sans DOM, testable sous Node)
// style : { mode: 'unique' | 'valeurs' | 'tranches', champ, fond, remplir, opacite, trait ('' : comme le fond), epaisseur, rayon,
//           autres (couleur hors liste), valeurs: [{ v, c }], classes: [{ min, max, c }] }
const HEX = /^#[0-9a-f]{6}$/i;
const borner = (v, a, b, d) => (v !== '' && v != null && isFinite(v) ? Math.min(b, Math.max(a, +v)) : d);
const VERT = '#1f7a4d', AMBRE = '#d98b00', ROUGE = '#b3261e', MARINE = '#0a4180', ROUILLE = '#b84a10', GRIS = '#8a949e';
const LIGNE = f => /LineString$/.test((f.geometry || {}).type);
export const MAX_VALEURS = 40;
export const RAMPES = {
  bleu: { nom: 'Bleus', c: ['#deebf7', '#6baed6', '#08306b'] },
  vert: { nom: 'Verts', c: ['#e5f5e0', '#74c476', '#00441b'] },
  chaud: { nom: 'Jaune à rouge', c: ['#ffffb2', '#fd8d3c', '#bd0026'] },
  contraste: { nom: 'Rouge à vert', c: ['#d73027', '#fee08b', '#1a9850'] }
};
const TEINTES = ['#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd', '#8c564b', '#e377c2', '#bcbd22', '#17becf', '#5b6670'];

export const texte = v => (v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));
export function nombre(v) {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  return typeof v === 'string' && /^\s*-?\d+([.,]\d+)?\s*$/.test(v) ? +v.replace(',', '.') : null;
}
// Champs présents dans la couche ; numérique si toutes les valeurs remplies sont des nombres
export function champs(gj) {
  const m = new Map();
  for (const f of gj.features) for (const [k, v] of Object.entries(f.properties || {})) {
    if (!m.has(k)) m.set(k, { nom: k, num: true, n: 0 });
    if (texte(v) !== '') { const c = m.get(k); c.n++; if (c.num && nombre(v) == null) c.num = false; }
  }
  return [...m.values()].map(c => ({ nom: c.nom, num: c.num && c.n > 0 }));
}
export function couleurRampe(cle, t) {
  const C = (RAMPES[cle] || RAMPES.bleu).c, x = Math.min(1, Math.max(0, t)) * (C.length - 1), i = Math.min(C.length - 2, Math.floor(x));
  return '#' + [1, 3, 5].map(p => { const a = parseInt(C[i].substr(p, 2), 16), b = parseInt(C[i + 1].substr(p, 2), 16); return Math.round(a + (b - a) * (x - i)).toString(16).padStart(2, '0'); }).join('');
}
function hsl(h) { const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (0.45 - 0.28 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
export const teinte = i => TEINTES[i] || hsl((i * 137.5) % 360);

// Valeurs distinctes d'un champ, les plus fréquentes d'abord retenues, puis rangées par ordre naturel
export function valeursDe(gj, champ) {
  const n = new Map(); for (const f of gj.features) { const v = texte((f.properties || {})[champ]); n.set(v, (n.get(v) || 0) + 1); }
  const L = [...n].sort((a, b) => b[1] - a[1]).slice(0, MAX_VALEURS).map(x => x[0]).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
  return { total: n.size, valeurs: L.map((v, i) => ({ v, c: v === '' ? GRIS : teinte(i) })) };
}
export function classer(gj, champ, nb, methode, rampe) {
  const V = gj.features.map(f => nombre((f.properties || {})[champ])).filter(v => v != null).sort((a, b) => a - b);
  if (!V.length) return [];
  const a = V[0], z = V[V.length - 1], max = [];
  for (let i = 1; i <= nb; i++) { const m = i === nb ? z : methode === 'egaux' ? a + (z - a) * i / nb : V[Math.ceil(V.length * i / nb) - 1]; if (!max.length || m > max[max.length - 1]) max.push(m); }
  return max.map((m, i) => ({ min: i ? max[i - 1] : a, max: m, c: couleurRampe(rampe, max.length > 1 ? i / (max.length - 1) : 0.5) }));
}

export function parDefaut(genre, gj) {
  const s = { mode: 'unique', champ: '', fond: ROUILLE, remplir: true, opacite: 0.15, trait: '', epaisseur: 1.5, rayon: 4, autres: GRIS, valeurs: [], classes: [] };
  if (genre === 'ilots') return { ...s, fond: MARINE, remplir: false, epaisseur: 2.5 };
  if (genre === 'parcelles') {
    Object.assign(s, { fond: VERT, opacite: 0.28, epaisseur: 1.2 });
    if (gj && gj.features.some(f => texte((f.properties || {}).CONTROLE))) Object.assign(s, { mode: 'valeurs', champ: 'CONTROLE', autres: ROUGE, valeurs: [{ v: 'OK', c: VERT }, { v: 'PLUSIEURS_NUMEROS', c: AMBRE }, { v: '', c: VERT }] });
    return s;
  }
  if (gj && gj.features.length && gj.features.every(f => !f.geometry || /Point$/.test(f.geometry.type))) return { ...s, opacite: 1, trait: '#ffffff', epaisseur: 1 };
  if (gj && gj.features.some(f => LIGNE(f))) return { ...s, opacite: gj.features.some(f => /Polygon$/.test((f.geometry || {}).type)) ? 0.5 : 1 };
  return s;
}
// Un style lu dans la base vient d'un autre poste : seules des couleurs et des nombres valides passent.
export function verifier(s, defaut) {
  if (!s || typeof s !== 'object') return defaut;
  const c = (v, d) => (HEX.test(v) ? v : d), L = (x, n) => (Array.isArray(x) ? x.slice(0, n).filter(e => e && HEX.test(e.c)) : []);
  return {
    mode: ['unique', 'valeurs', 'tranches'].includes(s.mode) ? s.mode : 'unique', champ: texte(s.champ),
    fond: c(s.fond, defaut.fond), remplir: s.remplir !== false, opacite: borner(s.opacite, 0, 1, defaut.opacite),
    trait: s.trait === '' ? '' : c(s.trait, defaut.trait), epaisseur: borner(s.epaisseur, 0, 10, defaut.epaisseur), rayon: borner(s.rayon, 1, 20, defaut.rayon), autres: c(s.autres, defaut.autres),
    valeurs: L(s.valeurs, MAX_VALEURS).map(e => ({ v: texte(e.v), c: e.c })),
    classes: L(s.classes, 9).filter(e => isFinite(e.min) && isFinite(e.max)).map(e => ({ min: +e.min, max: +e.max, c: e.c }))
  };
}
export function couleurDe(s, p) {
  if (s.mode === 'valeurs') { const v = texte((p || {})[s.champ]), e = s.valeurs.find(x => x.v === v); return e ? e.c : s.autres; }
  if (s.mode === 'tranches') { const v = nombre((p || {})[s.champ]), e = v == null ? null : s.classes.find(x => v <= x.max); return e ? e.c : s.autres; }
  return s.fond;
}
// L'opacité règle le remplissage, ou le trait lui-même quand l'objet est une ligne
export function versLeaflet(s) {
  return f => { const c = couleurDe(s, f.properties), ligne = LIGNE(f); return { opacity: ligne ? s.opacite : 1, color: s.trait || c, weight: s.epaisseur, stroke: s.epaisseur > 0, fill: s.remplir && !ligne, fillColor: c, fillOpacity: s.opacite, radius: s.rayon }; };
}

const NOMS = { OK: 'Parcelle', PLUSIEURS_NUMEROS: 'Plusieurs numéros' };
const nf = v => v.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
// Lignes de légende, limitées à ce qui existe dans la couche
export function legende(s, gj, nom) {
  if (s.mode === 'unique') return [{ c: s.fond, t: nom }];
  const autres = { c: s.autres, t: s.mode === 'tranches' ? 'Sans valeur' : s.champ === 'CONTROLE' ? 'Numéro absent ou en double' : 'Autres valeurs' };
  if (s.mode === 'tranches') {
    const L = s.classes.map(k => ({ c: k.c, t: nf(k.min) + ' à ' + nf(k.max) }));
    return gj.features.some(f => { const v = nombre((f.properties || {})[s.champ]); return v == null || !s.classes.some(k => v <= k.max); }) ? L.concat(autres) : L;
  }
  const connus = new Set(s.valeurs.map(e => e.v)), presents = new Set(gj.features.map(f => texte((f.properties || {})[s.champ])));
  const L = s.valeurs.filter(e => presents.has(e.v)).map(e => ({ c: e.c, t: (s.champ === 'CONTROLE' && NOMS[e.v]) || e.v || 'Sans valeur' }));
  return [...presents].some(v => !connus.has(v)) ? L.concat(autres) : L;
}
