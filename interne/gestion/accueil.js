/* CGE SOLAM · Tableau de bord : interventions du jour, affaires en retard, impayés, étalonnages */
import { $, esc, dfr, today, fcfa, jours } from './comptoir.js?v=abe7e3a566';
import { retards, etalonnages, JOURS_ETALONNAGE } from './calculs.js?v=abe7e3a566';
import { aLOuverture, aller, tout, brancherAffaires } from './onglet.js?v=abe7e3a566';

const G = () => window.gpG, factu = () => document.body.classList.contains('factu');
const hm = t => t ? String(t).slice(0, 5).replace(':', 'h') : '';
const pluriel = (n, s) => n + ' ' + s + (n > 1 ? 's' : '');
const MAX = 8;
let tour = 0;

const tableau = (cols, lignes) => '<table class="stack"><thead><tr>' + cols.map(c => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' + lignes.join('') + '</tbody></table>';
const suite = (n, texte) => n > MAX ? '<p class="muted" style="margin:8px 0 0">' + texte.replace('#', n - MAX) + '</p>' : '';
const affaire = d => '<strong>' + esc(G().refTxt(d)) + '</strong>' + (d.priorite === 'urgente' ? ' <span class="pill ko">Urgent</span>' : '') + '<br><span class="muted">' + esc([d.client_nom, d.objet].filter(Boolean).join(' · ')) + '</span>';
function motif(r) {
  if (r.type === 'date') return 'Intervention prévue le ' + dfr(r.date) + ', travail de terrain non terminé';
  if (r.type === 'intervention') return 'Intervention du ' + dfr(r.date) + ' non marquée « réalisée »';
  return 'Procédure, étape « ' + esc(r.libelle) + ' » : délai dépassé';
}

async function charger() {
  const moi = ++tour, g = G(), j = today(), lu = async t => { try { return await tout(t); } catch (e) { return null; } };
  const [pr, et, fa] = await Promise.all([lu('procedures'), lu('procedure_etapes'), factu() ? lu('factures') : []]);
  if (moi !== tour) return;
  $('tbDate').textContent = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const iv = g.interv.filter(i => i.jour === j && i.statut !== 'annulee' && (g.isAdmin() || i.agent_id === g.me.id)).sort((a, b) => (a.heure_debut || '').localeCompare(b.heure_debut || ''));
  $('tbIv').innerHTML = iv.length ? tableau(['Heure', 'Affaire', 'Agent', 'Lieu', ''], iv.map(i => {
    const d = g.dossiers.find(x => x.id === i.dossier_id), m = g.matOf(i.id);
    return '<tr class="dRow" data-id="' + i.dossier_id + '" tabindex="0"><td><strong>' + (esc([hm(i.heure_debut), hm(i.heure_fin)].filter(Boolean).join(' à ')) || 'Journée') + '</strong></td><td>' + (d ? affaire(d) : '—') + '</td><td>' + esc(g.techName(i.agent_id)) + '</td><td>' + (i.lieu === 'bureau' ? 'Bureau' : 'Terrain') + (i.adresse ? ' · ' + esc(i.adresse) : '') + (m.length ? '<br><span class="muted">' + m.map(x => esc(x.code)).join(', ') + '</span>' : '') + '</td><td>' + (i.statut === 'realisee' ? '<span class="pill ok">Réalisée</span>' : '<span class="pill info">Prévue</span>') + '</td></tr>';
  })) : '<p class="muted" style="margin:0">Aucune intervention aujourd’hui.</p>';

  const re = g.dossiers.map(d => ({ d, r: retards(d, j, g.interv, pr || [], et || []) })).filter(x => x.r.length).sort((a, b) => b.r[0].jours - a.r[0].jours);
  $('tbRe').innerHTML = (pr && et ? '' : '<p class="msg">Les délais des procédures n’ont pas pu être lus : la liste est incomplète.</p>')
    + (re.length ? tableau(['Affaire', 'Responsable', 'Pourquoi', 'Retard'], re.slice(0, MAX).map(({ d, r }) => '<tr class="dRow" data-id="' + d.id + '" tabindex="0"><td>' + affaire(d) + '</td><td>' + esc(g.techName(d.technicien_id)) + '</td><td>' + r.map(motif).join('<br>') + '</td><td><span class="pill ko">' + r[0].jours + ' j</span></td></tr>')) + suite(re.length, 'Et # autres, dans l’onglet Affaires.') : '<p class="muted" style="margin:0">Aucune affaire en retard.</p>');

  const im = (fa || []).filter(f => (f.statut === 'emise' || f.statut === 'partielle') && f.type !== 'avoir').map(f => ({ f, reste: Math.max(0, f.total_ttc - f.paye), n: f.echeance && f.echeance < j ? jours(f.echeance, j) : 0 })).filter(x => x.reste > 0).sort((a, b) => b.n - a.n || b.reste - a.reste);
  const ech = im.filter(x => x.n), somme = l => l.reduce((s, x) => s + x.reste, 0);
  if (factu()) $('tbIm').innerHTML = !fa ? '<p class="msg">Les factures n’ont pas pu être lues.</p>' : im.length ? '<p style="margin:0 0 8px"><strong>' + fcfa(somme(im)) + '</strong> à encaisser, dont <strong>' + fcfa(somme(ech)) + '</strong> en retard.</p>' + tableau(['Facture', 'Client', 'Échéance', 'Reste dû (TTC)'], im.slice(0, MAX).map(({ f, reste, n }) => { const c = g.clients.find(x => x.id === f.client_id); return '<tr><td><strong>' + esc(f.numero) + '</strong></td><td>' + esc(c ? c.nom : '—') + '</td><td>' + dfr(f.echeance) + (n ? ' <span class="pill ko">' + n + ' j de retard</span>' : '') + '</td><td><strong>' + fcfa(reste) + '</strong></td></tr>'; })) + suite(im.length, 'Et # autres, dans Facturation.') : '<p class="muted" style="margin:0">Aucune facture impayée.</p>';

  const e = etalonnages(g.materiel, j);
  $('tbEt').innerHTML = (e.prevoir.length ? tableau(['Matériel', 'Date limite', ''], e.prevoir.slice(0, MAX).map(m => { const n = jours(j, m.prochain_etalonnage); return '<tr><td><strong>' + esc(m.code) + '</strong><br><span class="muted">' + esc(m.designation) + '</span></td><td>' + dfr(m.prochain_etalonnage) + '</td><td>' + (n < 0 ? '<span class="pill ko">Dépassé de ' + -n + ' j</span>' : '<span class="pill warn">' + (n ? 'Dans ' + n + ' j' : 'Aujourd’hui') + '</span>') + '</td></tr>'; })) + suite(e.prevoir.length, 'Et # autres, dans Matériel.') : '<p class="muted" style="margin:0">Aucun étalonnage dans les ' + JOURS_ETALONNAGE + ' jours.</p>')
    + (e.sansDate.length ? '<p class="msg">' + pluriel(e.sansDate.length, 'appareil') + ' de mesure sans date d’étalonnage : ' + e.sansDate.map(m => esc(m.code)).join(', ') + '.</p>' : '');

  $('tbKpi').innerHTML = [[iv.length, g.isAdmin() ? 'Interventions du jour' : 'Mes interventions du jour', 'tbIvC'], [re.length, 'Affaires en retard', 'tbReC']]
    .concat(factu() ? [[fa ? ech.length : '—', 'Factures en retard' + (ech.length ? ' · ' + fcfa(somme(ech)) : ''), 'tbImC']] : [], [[e.prevoir.length, 'Étalonnages à prévoir (' + JOURS_ETALONNAGE + ' j)', 'tbEtC']])
    .map(k => '<button type="button" class="kpi" data-vers="' + k[2] + '"><strong>' + k[0] + '</strong><span>' + k[1] + '</span></button>').join('');
  $('tbKpi').querySelectorAll('button').forEach(b => b.addEventListener('click', () => $(b.dataset.vers).scrollIntoView({ behavior: 'smooth', block: 'start' })));
  ['tbIv', 'tbRe'].forEach(id => brancherAffaires($(id)));
}

$('tbPlan').addEventListener('click', () => aller('plan'));
$('tbAff').addEventListener('click', () => aller('aff'));
$('tbMat').addEventListener('click', () => aller('mat'));
$('tbFac').addEventListener('click', () => { aller('fac'); document.querySelector('#faTabs [data-v=impayes]').click(); });
$('tbMaj').addEventListener('click', () => G() && G().reload());
aLOuverture('acc', charger);
