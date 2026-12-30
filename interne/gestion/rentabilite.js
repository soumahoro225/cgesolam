/* CGE SOLAM · Rentabilité par affaire et coût horaire des agents (direction seulement) */
import { $, esc, fcfa } from './comptoir.js?v=7ca739e111';
import { rentabilite } from './calculs.js?v=7ca739e111';
import { aLOuverture, tout, brancherAffaires } from './onglet.js?v=7ca739e111';

const G = () => window.gpG;
const h2 = n => (Math.round(n * 100) / 100).toLocaleString('fr-FR') + ' h';
const argent = n => (Math.round(n) < 0 ? '−\u00a0' : '') + fcfa(Math.abs(n));
let X = null, installe = true, tour = 0;

async function charger() {
  if (!G().isAdmin()) return;
  const moi = ++tour;
  try {
    const [factures, achats, pointages, temps, depenses] = await Promise.all(['factures', 'achats', 'pointages', 'pointage_temps', 'pointage_depenses'].map(t => tout(t)));
    let couts = [], ok = true;
    // Seule l'absence de la table est tolérée : une autre panne ferait passer des coûts connus pour manquants.
    try { couts = await tout('couts_horaires', 'agent_id'); } catch (e) { if (e.code !== 'PGRST205' && e.code !== '42P01') throw e; ok = false; }
    if (moi !== tour) return;
    X = { factures, achats, pointages, temps, depenses, couts }; installe = ok;
  } catch (e) { if (moi === tour) { X = null; $('reKpi').innerHTML = ''; $('reAlerte').classList.add('hide'); $('reHors').textContent = ''; $('reCouts').innerHTML = ''; $('reList').innerHTML = '<p class="msg">Lecture impossible : ' + esc(e.message) + '</p>'; } return; }
  rendre(); couts();
}

function rendre() {
  if (!X) return;
  const g = G(), R = rentabilite(g.dossiers, X, $('reVal').checked), q = $('reQ').value.trim().toLowerCase(), s = $('reS').value;
  const rows = R.lignes.filter(({ d }) => (!s || (s === 'livre' ? d.statut === 'livre' : d.statut !== 'livre' && d.statut !== 'annule')) && (!q || [g.refTxt(d), d.client_nom, d.objet, d.commune].join(' ').toLowerCase().includes(q)));
  const tri = $('reT').value;
  rows.sort((a, b) => tri === 'haut' ? b.marge - a.marge : tri === 'facture' ? b.facture - a.facture : a.marge - b.marge);
  const S = k => rows.reduce((x, l) => x + l[k], 0), partiel = S('sansCout') > 0;
  $('reKpi').innerHTML = [[argent(S('facture')), 'Facturé HT'], [argent(S('temps')), 'Temps passé (' + h2(S('heures')) + ')'], [argent(S('achats') + S('depenses')), 'Achats et dépenses'], [argent(S('marge')), 'Marge' + (S('facture') > 0 && !partiel ? ' · ' + Math.round(100 * S('marge') / S('facture')) + ' % du facturé' : '') + (partiel ? ' (sans une partie du temps)' : '')]].map(k => '<div class="kpi"><strong style="font-size:19px">' + k[0] + '</strong><span>' + k[1] + '</span></div>').join('');
  $('reAlerte').classList.toggle('hide', !R.agentsSansCout.length);
  $('reAlerte').textContent = R.agentsSansCout.length ? 'Coût horaire manquant pour ' + R.agentsSansCout.map(a => g.techName(a)).join(', ') + '. Ces heures ne sont pas déduites : les marges marquées « incomplète » sont trop élevées.' : '';
  $('reList').innerHTML = rows.length ? '<table class="stack re-t"><thead><tr><th>Affaire</th><th class="num">Facturé HT</th><th class="num">Temps passé</th><th class="num">Achats</th><th class="num">Dépenses</th><th class="num">Marge</th></tr></thead><tbody>' + rows.map(l => '<tr class="dRow" data-id="' + l.d.id + '" tabindex="0"><td><strong>' + esc(g.refTxt(l.d)) + '</strong> <span class="pill ' + g.STATUT_CLS[l.d.statut] + '">' + g.STATUT[l.d.statut] + '</span><br><span class="muted">' + esc([l.d.client_nom, l.d.objet].filter(Boolean).join(' · ')) + '</span></td><td class="num" data-l="Facturé HT">' + (l.facture ? argent(l.facture) : '<span class="muted">Pas encore facturée</span>') + (l.d.bc_montant ? '<br><span class="muted">commande ' + fcfa(l.d.bc_montant) + '</span>' : '') + '</td><td class="num" data-l="Temps passé">' + (l.temps || !l.sansCout ? argent(l.temps) : '—') + '<br><span class="muted">' + h2(l.heures) + (l.sansCout ? ', dont ' + h2(l.sansCout) + ' sans coût' : '') + '</span></td><td class="num" data-l="Achats">' + argent(l.achats) + '</td><td class="num" data-l="Dépenses">' + argent(l.depenses) + '</td><td class="num" data-l="Marge"><strong' + (l.marge < 0 ? ' style="color:var(--ko)"' : '') + '>' + argent(l.marge) + '</strong>' + (l.sansCout ? '<br><span class="pill warn">Incomplète</span>' : l.taux != null ? '<br><span class="muted">' + Math.round(100 * l.taux) + ' %</span>' : '') + '</td></tr>').join('') + '</tbody></table>' : '<p class="muted">' + (R.lignes.length ? 'Aucune affaire ne correspond.' : 'Aucune affaire n’a encore de facture, de temps ou d’achat.') + '</p>';
  brancherAffaires($('reList'));
  const o = R.hors, hors = [o.facture && argent(o.facture) + ' facturés', o.heures && h2(o.heures) + ' de travail', o.achats && argent(o.achats) + ' d’achats', o.depenses && argent(o.depenses) + ' de dépenses'].filter(Boolean);
  $('reHors').textContent = hors.length ? 'Non rattachés à une affaire, donc absents de ces marges : ' + hors.join(', ') + '.' : '';
}

// ---------- coût horaire par agent ----------
function couts() {
  if (!installe) { $('reCouts').innerHTML = '<p class="msg">La table des coûts horaires n’est pas encore installée dans la base (fichier base/couts-horaires.sql). Le temps passé reste affiché en heures.</p>'; return; }
  const actifs = new Set(X.pointages.map(p => p.agent_id)), val = id => { const c = X.couts.find(x => x.agent_id === id); return c ? +c.cout_horaire : ''; };
  $('reCouts').innerHTML = '<div class="params">' + G().team.filter(p => p.actif !== false || actifs.has(p.id)).map(p => '<div><label class="lbl" for="co_' + esc(p.id) + '">' + esc(p.nom || '—') + ' (FCFA par heure)</label><input type="number" min="1" step="1" inputmode="numeric" id="co_' + esc(p.id) + '" data-ag="' + esc(p.id) + '" value="' + val(p.id) + '"></div>').join('') + '</div>';
  $('reCouts').querySelectorAll('input').forEach(i => i.addEventListener('change', async () => {
    const id = i.dataset.ag, v = i.value.trim();
    if ((v === '' && i.validity.badInput) || (v !== '' && !(Math.round(+v) > 0))) { G().toast('Indiquez un montant supérieur à zéro, ou videz la case.'); i.value = val(id); return; }
    const T = window.gpSB.from('couts_horaires');
    const r = await (v === '' ? T.delete().eq('agent_id', id) : T.upsert({ agent_id: id, cout_horaire: Math.round(+v), modifie_le: new Date().toISOString() }));
    if (r.error) { G().toast('Coût refusé : ' + r.error.message); i.value = val(id); return; }
    X.couts = X.couts.filter(c => c.agent_id !== id).concat(v === '' ? [] : [{ agent_id: id, cout_horaire: Math.round(+v) }]);
    G().toast('Coût horaire enregistré.'); rendre();
  }));
}

$('reQ').addEventListener('input', rendre);
['reS', 'reT', 'reVal'].forEach(id => $(id).addEventListener('change', rendre));
aLOuverture('renta', charger);
