/* CGE SOLAM · Appels d'offres et prospects : dates limites, pièces à fournir, résultat */
import { $, esc, dfr, today, fcfa, jours, opts } from './comptoir.js?v=ad057f9a32';
import { ouvrirOffre } from './offre.js?v=ad057f9a32';

const sb = () => window.gpSB, G = () => window.gpG;
const TYPE = { appel_offres: 'Appel d’offres', prospect: 'Prospect' };
const STATUTS = {
  appel_offres: { a_etudier: 'À étudier', preparation: 'En préparation', depose: 'Offre déposée', gagne: 'Gagné', perdu: 'Perdu', abandonne: 'Abandonné' },
  prospect: { a_etudier: 'À contacter', preparation: 'En discussion', depose: 'Proposition envoyée', gagne: 'Gagné', perdu: 'Perdu', abandonne: 'Abandonné' }
};
const CLS = { a_etudier: 'na', preparation: 'warn', depose: 'info', gagne: 'ok', perdu: 'ko', abandonne: 'na' };
// Liste de départ, à adapter à chaque dossier d'appel d'offres.
const PIECES = ['Registre du commerce', 'Attestation de régularité fiscale', 'Attestation CNPS', 'Garantie de soumission', 'Références de travaux similaires', 'CV et diplômes du personnel', 'Liste du matériel', 'Offre technique', 'Offre financière'];
const ALERTE = 7; // jours
let OP = [], PI = [], cur = null, pret = false;

const actif = () => document.body.classList.contains('factu');
const lecture = () => document.body.classList.contains('lecture-seule');
const clos = o => ['gagne', 'perdu', 'abandonne'].includes(o.statut);
// Une offre déposée n'a plus de date limite ; un prospect se relance jusqu'au résultat.
const attendue = o => !!o.echeance && !clos(o) && !(o.type === 'appel_offres' && o.statut === 'depose');
const reste = o => jours(today(), o.echeance);
const pieces = id => PI.filter(p => p.opportunite_id === id);
const libEch = t => t === 'prospect' ? 'Prochaine relance' : 'Date limite de dépôt';
const hm = t => t ? String(t).slice(0, 5).replace(':', 'h') : '';

async function charger() {
  if (!G() || !actif() || !sb()) return;
  const r = await Promise.all([sb().from('opportunites').select('*').order('id', { ascending: false }), sb().from('opportunite_pieces').select('*').order('ordre').order('id')]);
  if (r[0].error || r[1].error) { $('opList').innerHTML = '<p class="msg">Module indisponible : vérifiez que base/opportunites.sql a été exécuté (voir base/LISEZMOI.md).</p>'; return; }
  OP = r[0].data || []; PI = r[1].data || []; pret = true;
  $('opNewAo').disabled = $('opNewPr').disabled = lecture();
  kpi(); liste();
  // La fiche ouverte n'est pas redessinée : une saisie en cours serait perdue.
  if (cur) { if (OP.some(o => o.id === cur)) listePieces(); else fermer(); }
}
function kpi() {
  const g = OP.filter(o => o.statut === 'gagne').length, p = OP.filter(o => o.statut === 'perdu').length, att = OP.filter(attendue);
  $('opKpi').innerHTML = [[OP.filter(o => !clos(o)).length, 'En cours'], [att.filter(o => reste(o) >= 0 && reste(o) <= ALERTE).length, 'Échéances sous ' + ALERTE + ' jours'], [att.filter(o => reste(o) < 0).length, 'Échéances dépassées'], [g + p ? Math.round(100 * g / (g + p)) + ' %' : '—', 'Taux de réussite (' + g + ' sur ' + (g + p) + ')']].map(k => '<div class="kpi"><strong>' + k[0] + '</strong><span>' + k[1] + '</span></div>').join('');
}
function pastille(o) {
  if (!attendue(o)) return '';
  const n = reste(o);
  if (n > ALERTE) return '<br><span class="muted">dans ' + n + ' jours</span>';
  return '<br><span class="pill ' + (n < 1 ? 'ko' : 'warn') + '">' + (n < 0 ? (o.type === 'prospect' ? 'À relancer' : 'Dépassée') : n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : 'Dans ' + n + ' jours') + '</span>';
}
function liste() {
  if (!pret) return;
  const q = $('opQ').value.trim().toLowerCase(), t = $('opT').value, f = $('opF').value;
  const rows = OP.filter(o => (!t || o.type === t) && (f === 'encours' ? !clos(o) : f === 'proches' ? attendue(o) && reste(o) <= ALERTE : !f || o.statut === f) && (!q || [o.numero, o.objet, o.organisme, o.reference, o.contact, o.commune, o.source].join(' ').toLowerCase().includes(q)));
  // D'abord ce qui attend une action, de l'échéance la plus proche à la plus lointaine.
  const cle = o => attendue(o) ? '0' + o.echeance : clos(o) ? '2' : '1';
  rows.sort((a, b) => cle(a).localeCompare(cle(b)) || b.id - a.id);
  $('opList').innerHTML = rows.length ? '<table class="stack"><thead><tr><th>N°</th><th>Objet</th><th>Organisme</th><th>Échéance</th><th>Pièces</th><th>Montant</th><th>Statut</th></tr></thead><tbody>' + rows.map(o => {
    const ps = pieces(o.id), ok = ps.filter(p => p.prete).length;
    return '<tr class="dRow" data-o="' + o.id + '" tabindex="0"><td><strong>' + esc(o.numero) + '</strong><br><span class="muted">' + TYPE[o.type] + '</span></td><td>' + esc(o.objet) + (o.reference ? '<br><span class="muted">' + esc(o.reference) + '</span>' : '') + '</td><td>' + esc(o.organisme) + (o.commune ? '<br><span class="muted">' + esc(o.commune) + '</span>' : '') + '</td><td>' + dfr(o.echeance) + (o.heure_limite ? ' à ' + hm(o.heure_limite) : '') + pastille(o) + '</td><td>' + (ps.length ? '<span class="pill ' + (ok === ps.length ? 'ok' : 'na') + '">' + ok + ' sur ' + ps.length + '</span>' : '—') + '</td><td>' + (o.montant == null ? '—' : fcfa(o.montant)) + '</td><td><span class="pill ' + CLS[o.statut] + '">' + STATUTS[o.type][o.statut] + '</span></td></tr>';
  }).join('') + '</tbody></table>' : '<p class="muted">' + (OP.length ? 'Aucune ligne ne correspond aux filtres.' : 'Rien pour l’instant. Commencez par « + Appel d’offres » ou « + Prospect ».') + '</p>';
  $('opList').querySelectorAll('.dRow').forEach(tr => { const go = () => fiche(OP.find(o => o.id === +tr.dataset.o)); tr.addEventListener('click', go); tr.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); });
}

// ---------- fiche ----------
function clientSaisi() {
  const t = $('opOrg').value.trim(), m = t.match(/\((CL-\d+)\)$/);
  if (m) return G().clients.find(c => c.numero === m[1]) || null;
  const s = G().clients.filter(c => c.nom.toLowerCase() === t.toLowerCase());
  return s.length === 1 ? s[0] : null;
}
function fiche(o) {
  if (!o) return;
  cur = o.id || null;
  const ao = o.type === 'appel_offres', c = o.client_id && G().clients.find(x => x.id === o.client_id);
  const champ = (id, l, v, t, plus) => '<div><label class="lbl" for="' + id + '">' + l + '</label><input type="' + (t || 'text') + '" id="' + id + '" value="' + esc(v) + '"' + (t === 'number' ? ' min="0" step="1"' : '') + (plus || '') + '></div>';
  $('opTitle').innerHTML = o.id ? esc(o.numero) + ' <span class="pill ' + CLS[o.statut] + '">' + STATUTS[o.type][o.statut] + '</span>' : ao ? 'Nouvel appel d’offres' : 'Nouveau prospect';
  $('opBody').innerHTML = '<form id="opForm"><fieldset id="opFs" style="border:0;padding:0;margin:0;min-width:0"' + (lecture() ? ' disabled' : '') + '><div class="params">'
    + '<div style="grid-column:1/-1"><label class="lbl" for="opObj">Objet *</label><input type="text" id="opObj" value="' + esc(o.objet) + '" placeholder="' + (ao ? 'Levé topographique et bornage de…' : 'Besoin du prospect') + '"></div>'
    + '<div><label class="lbl" for="opOrg">' + (ao ? 'Organisme qui lance l’appel *' : 'Nom du prospect *') + '</label><input type="text" id="opOrg" list="opOrgDL" autocomplete="off" value="' + esc(c ? c.nom + ' (' + c.numero + ')' : o.organisme) + '"><datalist id="opOrgDL">' + G().clients.map(x => '<option value="' + esc(x.nom + ' (' + x.numero + ')') + '">').join('') + '</datalist></div>'
    + (ao ? champ('opRef', 'Référence de l’avis', o.reference) : '')
    + champ('opEch', libEch(o.type), o.echeance, 'date')
    + (ao ? '<div><label class="lbl" for="opHeure">Heure limite</label><input type="time" id="opHeure" value="' + esc((o.heure_limite || '').slice(0, 5)) + '" style="width:100%;font:inherit;padding:7px 10px;border:1px solid #c9cbd8;border-radius:10px"></div>' + champ('opLieu', 'Lieu de dépôt', o.lieu_depot) : '')
    + champ('opMt', ao ? 'Montant de l’offre (FCFA)' : 'Montant estimé (FCFA)', o.montant, 'number')
    + champ('opContact', 'Personne à contacter', o.contact) + champ('opTel', 'Téléphone', o.telephone) + champ('opMail', 'E-mail', o.email, 'email') + champ('opCom', 'Commune', o.commune)
    + champ('opSrc', ao ? 'Où l’avis a été trouvé' : 'Origine du contact', o.source)
    + '<div><label class="lbl" for="opResp">Responsable</label><select id="opResp"><option value="">—</option>' + gardee(o.responsable_id, G().team, 'Autre membre') + G().team.filter(p => p.actif !== false || p.id === o.responsable_id).map(p => '<option value="' + esc(p.id) + '"' + (p.id === o.responsable_id ? ' selected' : '') + '>' + esc(p.nom) + '</option>').join('') + '</select></div>'
    + '<div><label class="lbl" for="opStatut">Statut</label><select id="opStatut">' + opts(STATUTS[o.type], o.statut) + '</select></div></div>'
    + '<label class="lbl" for="opNotes">Notes</label><input type="text" id="opNotes" value="' + esc(o.notes) + '">'
    + '<div id="opRes"><h3 class="fmh">Résultat</h3><div class="params">' + champ('opDateRes', 'Date du résultat', o.date_resultat, 'date') + '<div id="opAttrB"><label class="lbl" for="opAttr">Attribué à</label><input type="text" id="opAttr" value="' + esc(o.attributaire) + '"></div>' + champ('opMtAttr', 'Montant attribué (FCFA)', o.montant_attribue, 'number') + champ('opMotif', 'Motif ou enseignement', o.motif)
    + '<div id="opAffB"><label class="lbl" for="opAff">Affaire liée</label><select id="opAff"><option value="">—</option>' + gardee(o.dossier_id, G().dossiers, 'Affaire non accessible à ce compte') + G().dossiers.filter(d => d.statut !== 'annule' || d.id === o.dossier_id).map(d => '<option value="' + d.id + '"' + (d.id === o.dossier_id ? ' selected' : '') + '>' + esc(G().refTxt(d) + ' · ' + d.client_nom) + '</option>').join('') + '</select></div></div></div>'
    + '<p id="opErr" role="alert" style="color:#b3261e;font-size:14px;min-height:20px"></p><div class="row"><button class="btn" type="submit" id="opSave">Enregistrer</button>'
    + (o.id && o.statut === 'gagne' && !o.dossier_id && G().isAdmin() ? '<button class="btn sec" type="button" id="opCreer">Créer l’affaire</button>' : '')
    + (o.id ? '<button class="btn small sec" type="button" id="opDel" style="border-color:#b3261e;color:#b3261e">Supprimer</button>' : '') + '</div></fieldset></form><div id="opPieces"></div>' + (o.id && ao ? '<div id="opOffre" style="margin-top:18px"><button class="btn sec" type="button" id="opOffreB">Préparer l’offre technique</button></div>' : '');
  if ($('opOffreB')) $('opOffreB').addEventListener('click', () => ouvrirOffre(OP.find(x => x.id === o.id) || o, OP));
  const resultat = () => { const s = $('opStatut').value; $('opRes').classList.toggle('hide', !clos({ statut: s })); $('opAttrB').classList.toggle('hide', s !== 'perdu'); $('opAffB').classList.toggle('hide', s !== 'gagne'); };
  $('opStatut').addEventListener('change', resultat); resultat();
  $('opOrg').addEventListener('input', () => { const x = clientSaisi(); if (!x) return; [['opTel', 'telephone'], ['opMail', 'email'], ['opCom', 'commune'], ['opContact', 'contact']].forEach(([id, k]) => { if (!$(id).value) $(id).value = x[k] || ''; }); });
  $('opForm').addEventListener('submit', e => { e.preventDefault(); enregistrer(o); });
  if ($('opCreer')) $('opCreer').addEventListener('click', () => creerAffaire(o));
  if ($('opDel')) $('opDel').addEventListener('click', () => confirmer($('opDel'), 'Supprimer définitivement ' + o.numero + ' et sa liste de pièces ?', async () => {
    const r = await sb().from('opportunites').delete().eq('id', o.id); G().toast(r.error ? 'Suppression refusée : ' + r.error.message : o.numero + ' supprimé.'); if (!r.error) { fermer(); charger(); }
  }));
  listePieces();
  $('opPanel').classList.remove('hide'); $('opPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (!o.id) $('opObj').focus({ preventScroll: true });
}
// Une valeur que ce compte n'a pas le droit de lire reste dans la liste : sinon l'enregistrement l'effacerait.
const gardee = (id, connues, texte) => id && !connues.some(x => x.id === id) ? '<option value="' + esc(id) + '" selected>' + texte + '</option>' : '';
function fermer() { cur = null; $('opPanel').classList.add('hide'); }
function confirmer(b, texte, oui) {
  const s = document.createElement('span'); b.disabled = true;
  s.innerHTML = '<strong style="color:#b3261e">' + esc(texte) + '</strong> <button class="btn small" type="button" style="background:#b3261e">Oui, supprimer</button> <button class="btn small sec" type="button">Non</button>'; b.after(s);
  const [o, n] = s.querySelectorAll('button'); o.addEventListener('click', () => { o.disabled = true; oui(); }); n.addEventListener('click', () => { s.remove(); b.disabled = false; });
}
async function enregistrer(o) {
  const val = id => $(id) ? $(id).value.trim() : '', nb = id => val(id) === '' ? null : +val(id), c = clientSaisi(), s = val('opStatut'), fini = clos({ statut: s });
  const v = { type: o.type, objet: val('opObj'), organisme: c ? c.nom : val('opOrg'), client_id: c ? c.id : null, reference: val('opRef'), echeance: val('opEch') || null, heure_limite: val('opHeure') || null, lieu_depot: val('opLieu'), montant: nb('opMt'), contact: val('opContact'), telephone: val('opTel'), email: val('opMail'), commune: val('opCom'), source: val('opSrc'), responsable_id: val('opResp') || null, statut: s, notes: val('opNotes'), date_resultat: fini ? val('opDateRes') || today() : null, attributaire: s === 'perdu' ? val('opAttr') : '', montant_attribue: fini ? nb('opMtAttr') : null, motif: fini ? val('opMotif') : '', dossier_id: s === 'gagne' ? +val('opAff') || null : null };
  $('opErr').textContent = '';
  if (!v.objet || !v.organisme) { $('opErr').textContent = v.objet ? (o.type === 'prospect' ? 'Indiquez le nom du prospect.' : 'Indiquez l’organisme.') : 'Indiquez l’objet.'; return; }
  $('opSave').disabled = true;
  const r = o.id ? await sb().from('opportunites').update(v).eq('id', o.id).select().single() : await sb().from('opportunites').insert(v).select().single();
  if (r.error) { $('opSave').disabled = false; $('opErr').textContent = 'Enregistrement refusé : ' + r.error.message; return; }
  const manque = pieces(r.data.id).filter(p => !p.prete).length;
  G().toast(s === 'depose' && o.statut !== 'depose' && manque ? 'Enregistré, mais ' + manque + ' pièce' + (manque > 1 ? 's ne sont pas cochées.' : ' n’est pas cochée.') : r.data.numero + ' enregistré.');
  cur = r.data.id; await charger(); fiche(r.data);
}
// Ouvre le formulaire habituel des affaires, déjà rempli : la direction vérifie puis enregistre.
function creerAffaire(o) {
  document.querySelector('.subtabs [data-sub=aff]').click(); $('btnNew').click();
  const c = o.client_id && G().clients.find(x => x.id === o.client_id);
  $('fmClient').value = c ? c.nom + ' (' + c.numero + ')' : o.organisme; $('fmClient').dispatchEvent(new Event('input'));
  $('fmObjet').value = o.objet;
  [['fmTel', o.telephone], ['fmMail', o.email], ['fmCommune', o.commune]].forEach(([id, v]) => { if (!$(id).value) $(id).value = v; });
  const mt = o.montant_attribue == null ? o.montant : o.montant_attribue; $('fmBcMt').value = mt == null ? '' : mt;
  G().toast('Une fois l’affaire enregistrée, reliez-la à ' + o.numero + ' dans « Affaire liée ».');
}

// ---------- pièces à fournir ----------
function listePieces() {
  const box = $('opPieces'); if (!box) return;
  const titre = '<h3 class="fmh">Pièces à fournir</h3>';
  if (!cur) { box.innerHTML = titre + '<p class="muted" style="margin:0">Enregistrez d’abord la fiche, puis ajoutez les pièces.</p>'; return; }
  const ps = pieces(cur), ro = lecture(), saisie = $('opPl') ? $('opPl').value : '', id = cur;
  box.innerHTML = titre + (ps.length ? ps.map(p => '<div class="task" style="cursor:default"><input type="checkbox" id="opP' + p.id + '" data-p="' + p.id + '"' + (p.prete ? ' checked' : '') + (ro ? ' disabled' : '') + '><label for="opP' + p.id + '" style="flex:1;cursor:pointer">' + esc(p.libelle) + (p.prete && p.prete_le ? ' <span class="muted">prête le ' + dfr(p.prete_le) + '</span>' : '') + '</label>' + (ro ? '' : '<button class="btn small sec" type="button" data-pd="' + p.id + '" aria-label="Retirer ' + esc(p.libelle) + '">Retirer</button>') + '</div>').join('') : '<p class="muted" style="margin:0">Aucune pièce dans la liste.</p>')
    + '<form class="ivf" id="opPf"><div style="flex:3 1 220px"><label class="lbl" for="opPl">Pièce à ajouter</label><input type="text" id="opPl"></div><div style="align-self:flex-end;flex:0 1 auto"><button class="btn small" type="submit">Ajouter</button></div>' + (ps.length ? '' : '<div style="flex:1 1 100%"><button class="btn small sec" type="button" id="opPm">Ajouter la liste habituelle</button> <span class="muted" style="font-size:13px">À adapter à ce que demande le dossier.</span></div>') + '</form>';
  $('opPl').value = saisie;
  const fait = async (q, focus) => { const r = await q; if (r.error) G().toast('Refusé : ' + r.error.message); await charger(); if (r.error) listePieces(); if (focus && $(focus)) $(focus).focus(); return !r.error; };
  const suite = ps.reduce((m, p) => Math.max(m, p.ordre + 1), 0);
  box.querySelectorAll('[data-p]').forEach(i => i.addEventListener('change', () => { i.disabled = true; fait(sb().from('opportunite_pieces').update({ prete: i.checked, prete_le: i.checked ? today() : null }).eq('id', +i.dataset.p), i.id); }));
  box.querySelectorAll('[data-pd]').forEach(b => b.addEventListener('click', () => { b.disabled = true; fait(sb().from('opportunite_pieces').delete().eq('id', +b.dataset.pd), 'opPl'); }));
  $('opPf').addEventListener('submit', e => { e.preventDefault(); const l = $('opPl').value.trim(); if (!l) return; $('opPl').value = ''; fait(sb().from('opportunite_pieces').insert({ opportunite_id: id, libelle: l, ordre: suite }), 'opPl').then(ok => { if (!ok && $('opPl')) $('opPl').value = l; }); });
  if ($('opPm')) $('opPm').addEventListener('click', () => { $('opPm').disabled = true; fait(sb().from('opportunite_pieces').insert(PIECES.map((l, i) => ({ opportunite_id: id, libelle: l, ordre: i })))); });
}

const vide = type => ({ type, statut: 'a_etudier', responsable_id: G().me.id });
$('opNewAo').addEventListener('click', () => { if (G()) fiche(vide('appel_offres')); });
$('opNewPr').addEventListener('click', () => { if (G()) fiche(vide('prospect')); });
$('opClose').addEventListener('click', fermer);
$('opQ').addEventListener('input', liste);
['opT', 'opF'].forEach(id => $(id).addEventListener('change', liste));
addEventListener('gp-data', charger);
addEventListener('offre-gardee', e => { const o = OP.find(x => x.id === e.detail.id); if (o) o.offre = e.detail.offre; });
if (window.gpG) charger();
