// e-cadastre : table attributaire d'une couche (recherche, tri, lien avec la carte, export CSV)
import { champs, nombre, texte } from './ecad-symbologie.js?v=7481a14dae';
import { toCSV } from './sig-core.js?v=7481a14dae';

const $ = id => document.getElementById(id);
const esc = s => texte(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = v => v.toLocaleString('fr-FR');
// Adresses contenues dans les attributs : lien, ou photo
const URL_WEB = /^https:\/\/[^\s"'<>]+$/i;
export const estPhoto = (k, v) => typeof v === 'string' && URL_WEB.test(v.trim()) && (/photo|image/i.test(k) || /\.(jpe?g|png|webp|gif)(\?|$)/i.test(v.trim()));
export const valeur = (k, v) => (typeof v === 'string' && URL_WEB.test(v.trim()) ? `<a href="${esc(v.trim())}" target="_blank" rel="noopener noreferrer">${estPhoto(k, v) ? 'Voir la photo' : esc(v)}</a>` : esc(v));
const PAGE = 100;
const T = { id: null, gj: null, cols: [], rows: [], tri: null, sens: 1, page: 0, sel: null, nom: '' };
let surChoix = () => {}, surFermeture = () => {};

export const tableOuverte = () => T.id;
export function brancher(choix, fermeture) { surChoix = choix; surFermeture = fermeture; }
export function ouvrir(id, nom, gj) {
  Object.assign(T, { id, nom, gj, cols: champs(gj), tri: null, sens: 1, page: 0, sel: null });
  $('ecTabQ').value = ''; $('ecTabT').textContent = 'Table attributaire : ' + nom;
  $('ecTab').classList.remove('hide'); $('ecWrap').classList.add('avec-table'); filtrer();
}
export function fermer() {
  if (!T.id) return; Object.assign(T, { id: null, gj: null, rows: [], sel: null });
  $('ecTab').classList.add('hide'); $('ecWrap').classList.remove('avec-table'); surFermeture();
}
// Objet cliqué sur la carte : sa ligne est affichée, même si la recherche la cachait
export function montrer(f) {
  let i = T.rows.indexOf(f); if (i < 0) { $('ecTabQ').value = ''; filtrer(); i = T.rows.indexOf(f); }
  T.sel = f; T.page = Math.max(0, Math.floor(i / PAGE)); dessiner();
  const tr = $('ecTabR').querySelector('tr.sel'), b = $('ecTabS'); if (tr) b.scrollTop = tr.offsetTop - b.clientHeight / 2;
}
function filtrer() {
  const q = $('ecTabQ').value.trim().toLocaleLowerCase('fr'), F = T.gj.features;
  T.rows = q ? F.filter(f => T.cols.some(c => texte((f.properties || {})[c.nom]).toLocaleLowerCase('fr').includes(q))) : F.slice();
  if (T.tri) {
    const col = T.cols.find(c => c.nom === T.tri), cmp = new Intl.Collator('fr', { numeric: true }).compare;
    T.rows = T.rows.map(f => { const v = (f.properties || {})[T.tri]; return { f, v: col.num ? nombre(v) : texte(v) }; })
      .sort((a, b) => { const va = a.v == null || a.v === '', vb = b.v == null || b.v === ''; return va || vb ? va - vb : T.sens * (col.num ? a.v - b.v : cmp(a.v, b.v)); }).map(x => x.f); // cases vides toujours à la fin
  }
  T.page = 0; dessiner(); $('ecTabS').scrollTop = 0;
}
function dessiner() {
  const n = T.rows.length, tot = T.gj.features.length, pages = Math.max(1, Math.ceil(n / PAGE)), d = T.page * PAGE;
  $('ecTabH').innerHTML = '<tr><th aria-label="Voir sur la carte"></th>' + T.cols.map((c, i) => `<th${c.num ? ' class="num"' : ''} aria-sort="${T.tri !== c.nom ? 'none' : T.sens > 0 ? 'ascending' : 'descending'}"><button type="button" data-c="${i}">${esc(c.nom)}${T.tri !== c.nom ? '' : T.sens > 0 ? ' ▲' : ' ▼'}</button></th>`).join('') + '</tr>';
  $('ecTabR').innerHTML = T.rows.slice(d, d + PAGE).map((f, i) => `<tr data-i="${d + i}"${f === T.sel ? ' class="sel"' : ''}><td><button type="button" title="Voir sur la carte" aria-label="Voir l’objet ${d + i + 1} sur la carte">⌖</button></td>` + T.cols.map(c => `<td${c.num ? ' class="num"' : ''}>${valeur(c.nom, (f.properties || {})[c.nom])}</td>`).join('') + '</tr>').join('')
    || `<tr><td colspan="${T.cols.length + 1}" class="muted">Aucun objet ne correspond.</td></tr>`;
  $('ecTabN').textContent = (n === tot ? nf(tot) + ' objet(s)' : nf(n) + ' sur ' + nf(tot) + ' objets') + (T.cols.length ? '' : ', sans attribut');
  $('ecTabPg').textContent = 'Page ' + (T.page + 1) + ' sur ' + pages;
  $('ecTabPrev').disabled = T.page === 0; $('ecTabNext').disabled = T.page >= pages - 1;
}
let att = 0;
$('ecTabQ').addEventListener('input', () => { clearTimeout(att); att = setTimeout(() => T.id && filtrer(), 150); });
$('ecTabClose').addEventListener('click', fermer);
$('ecTabPrev').addEventListener('click', () => { T.page--; dessiner(); $('ecTabS').scrollTop = 0; });
$('ecTabNext').addEventListener('click', () => { T.page++; dessiner(); $('ecTabS').scrollTop = 0; });
$('ecTabH').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const c = T.cols[+b.dataset.c].nom;
  if (T.tri === c) T.sens = -T.sens; else { T.tri = c; T.sens = 1; }
  filtrer(); $('ecTabH').querySelector(`[data-c="${b.dataset.c}"]`).focus();
});
$('ecTabR').addEventListener('click', e => {
  const tr = e.target.closest('tr[data-i]'); if (!tr || e.target.closest('a') || String(getSelection())) return; // texte en cours de copie : pas de zoom
  T.sel = T.rows[+tr.dataset.i]; $('ecTabR').querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); tr.classList.add('sel');
  surChoix(T.id, T.sel);
});
$('ecTabCsv').addEventListener('click', () => {
  const csv = toCSV(T.rows.map(f => ({ a: Object.fromEntries(T.cols.map(c => { const v = (f.properties || {})[c.nom]; return [c.nom.replace(/[;"\r\n]/g, ' '), typeof v === 'number' ? v : texte(v)]; })) })));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = T.nom.replace(/[^\p{L}\p{N}\-]+/gu, '_') + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
});
