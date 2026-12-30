/* CGE SOLAM · Suivi client : lien privé d'une affaire, à transmettre au client (réservé à la direction) */
import { $, esc, dfr, today } from './comptoir.js?v=7ca739e111';

const sb = () => window.gpSB, G = () => window.gpG;
let cur = null, lien = null, docs = [], versions = [], partages = [], neuf = null;

const actif = () => !!(lien && lien.empreinte && lien.expire_le >= today());
const quand = d => { const x = new Date(d); return x.toLocaleDateString('fr-FR') + ' à ' + x.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
const refuse = r => { if (r.error) G().toast('Refusé : ' + r.error.message); return !!r.error; };

addEventListener('gp-dossier', e => {
  if (!G().isAdmin()) return;
  if (!cur || cur.id !== e.detail.id) { neuf = null; $('svBody').innerHTML = '<p class="muted" style="margin:0">Chargement…</p>'; }
  cur = e.detail; charger();
});

async function charger() {
  const id = cur.id;
  const [l, d] = await Promise.all([sb().from('suivi_liens').select('*').eq('dossier_id', id).maybeSingle(), sb().from('documents').select('*').eq('dossier_id', id).order('sequence')]);
  if (cur.id !== id) return;
  if (l.error || d.error) { $('svBody').innerHTML = '<p class="msg">Suivi client indisponible : vérifiez que base/suivi.sql a été installé (voir base/LISEZMOI.md).</p>'; return; }
  const ouverts = (d.data || []).filter(x => !x.archive_le && x.version > 0), ids = ouverts.map(x => x.id);
  const [v, p] = ids.length ? await Promise.all([sb().from('document_versions').select('id,document_id,version').in('document_id', ids), sb().from('suivi_documents').select('*').in('document_id', ids)]) : [{ data: [] }, { data: [] }];
  if (cur.id !== id) return;
  if (v.error || p.error) { $('svBody').innerHTML = '<p class="msg">Lecture des documents partagés impossible. Rechargez la page.</p>'; return; }
  lien = l.data; docs = ouverts; versions = v.data; partages = p.data;
  afficher();
}

function afficher() {
  const ok = actif(), perime = lien && lien.empreinte && !ok;
  // Un texte en cours de saisie ne doit pas être perdu quand un document est coché.
  const saisi = $('svMsg') && +$('svBody').dataset.dossier === cur.id ? { m: $('svMsg').value, d: $('svDem').checked } : null;
  let h = '<p style="margin:0 0 10px">' + (ok ? '<span class="pill ok">Lien actif</span> jusqu’au ' + dfr(lien.expire_le) + '. ' + (lien.nb_visites ? 'Ouvert ' + lien.nb_visites + ' fois, la dernière le ' + quand(lien.derniere_visite) + '.' : 'Pas encore ouvert.')
    : perime ? '<span class="pill ko">Lien expiré</span> depuis le ' + dfr(lien.expire_le) + '.' : '<span class="pill na">Aucun lien</span> Le client ne peut rien voir.') + '</p>';
  if (neuf && ok) {
    h += '<div class="msg" style="margin:0 0 12px"><strong>Transmettez ce lien maintenant.</strong> Il n’est pas gardé dans l’espace interne et ne sera plus affiché. Toute personne qui l’a peut voir ce suivi.'
      + '<input type="text" id="svLien" readonly aria-label="Lien de suivi" value="' + esc(neuf) + '" style="margin:8px 0">'
      + '<div class="row"><button class="btn small" type="button" id="svCopier">Copier le lien</button>' + (cur.client_tel ? '<button class="btn small sec" type="button" id="svWa">Envoyer par WhatsApp</button>' : '')
      + '<a class="btn small sec" href="' + esc(neuf) + '" target="_blank" rel="noopener">Voir la page du client</a></div></div>';
  }
  h += '<div class="row" style="align-items:flex-end"><div><label class="lbl" for="svJours">Durée du lien</label><select id="svJours" style="width:auto"><option value="90">3 mois</option><option value="180" selected>6 mois</option><option value="365">1 an</option></select></div>'
    + '<button class="btn small' + (ok ? ' sec' : '') + '" type="button" id="svCreer">' + (ok ? 'Remplacer le lien' : 'Créer le lien') + '</button>'
    + (ok ? '<button class="btn small sec" type="button" id="svCouper" style="border-color:#b3261e;color:#b3261e">Couper le lien</button>' : '') + '</div>'
    + '<p class="muted" id="svAide" role="status" style="font-size:13px;margin:6px 0 0">' + (ok ? 'Lien perdu par le client ? Remplacez-le : l’ancien cesse aussitôt de fonctionner.' : '') + '</p>';
  h += '<h4 style="margin:16px 0 2px;font-size:15px">Documents montrés au client</h4>' + (docs.length ? docs.map(d => {
    const p = partages.find(x => x.document_id === d.id), v = p && versions.find(x => x.id === p.version_id), vieux = v && v.version < d.version;
    return '<label class="task"><input type="checkbox" data-doc="' + d.id + '"' + (p ? ' checked' : '') + '> <span>' + esc(d.titre) + ' <span class="muted">· v' + (v ? v.version : d.version) + '</span></span></label>'
      + (vieux ? '<p class="muted" style="font-size:13px;margin:4px 0 8px 30px">Le client voit encore la v' + v.version + '. <button class="btn small sec" type="button" data-maj="' + d.id + '">Montrer la v' + d.version + '</button></p>' : '');
  }).join('') : '<p class="muted" style="margin:4px 0 0">Aucun document déposé dans cette affaire.</p>');
  h += '<form id="svForm" style="margin-top:16px"><label class="lbl" for="svMsg">Message au client (facultatif)</label><textarea id="svMsg" rows="3" style="font-family:inherit" maxlength="1000" placeholder="Exemple : le plan est prêt, il sera déposé au Cadastre cette semaine."></textarea>'
    + '<label class="task" style="border:0"><input type="checkbox" id="svDem"> <span>Montrer les procédures administratives : étapes, dates et pièces à fournir</span></label>'
    + '<button class="btn small" type="submit">Enregistrer</button></form>'
    + '<p class="muted" style="font-size:13px;margin:12px 0 0">Le client voit aussi la référence, l’objet, le lieu, le statut et la date prévue si elle n’est pas dépassée. Il ne voit jamais les notes, le journal, les tâches, les montants ni l’équipe.</p>';
  $('svBody').innerHTML = h; $('svBody').dataset.dossier = cur.id;
  $('svMsg').value = saisi ? saisi.m : lien ? lien.message : ''; $('svDem').checked = saisi ? saisi.d : !!(lien && lien.montrer_demarches);
  brancher(ok);
}

// Une action qui coupe un lien en service demande un second clic.
function deuxFois(b, texte, aide, agir) {
  let pret = false; const avant = b.textContent;
  b.addEventListener('click', () => {
    if (pret) { b.disabled = true; agir(); return; }
    pret = true; b.textContent = texte; $('svAide').textContent = aide;
    setTimeout(() => { if (b.isConnected && !b.disabled) { pret = false; b.textContent = avant; } }, 6000);
  });
}

function brancher(ok) {
  if (ok) {
    deuxFois($('svCreer'), 'Confirmer le remplacement', 'Le lien déjà transmis ne fonctionnera plus.', creer);
    deuxFois($('svCouper'), 'Confirmer la coupure', 'Le client ne pourra plus ouvrir le suivi.', couper);
  } else $('svCreer').addEventListener('click', () => { $('svCreer').disabled = true; creer(); });
  if ($('svCopier')) $('svCopier').addEventListener('click', () => {
    $('svLien').select();
    (navigator.clipboard ? navigator.clipboard.writeText(neuf) : Promise.reject()).then(() => G().toast('Lien copié.'), () => { document.execCommand('copy'); G().toast('Lien copié.'); });
  });
  if ($('svWa')) $('svWa').addEventListener('click', () => {
    let n = cur.client_tel.replace(/\D/g, ''); if (n.length === 10) n = '225' + n;
    const t = 'Bonjour,\nVoici votre lien personnel pour suivre l’avancement de votre dossier ' + G().refTxt(cur) + ' chez CGE SOLAM :\n' + neuf + '\nIl est valable jusqu’au ' + dfr(lien.expire_le) + '. Ne le partagez qu’avec des personnes de confiance.';
    window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(t), '_blank', 'noopener');
  });
  $('svBody').querySelectorAll('[data-doc]').forEach(c => c.addEventListener('change', () => { c.disabled = true; partager(+c.dataset.doc, c.checked); }));
  $('svBody').querySelectorAll('[data-maj]').forEach(b => b.addEventListener('click', () => { b.disabled = true; partager(+b.dataset.maj, true); }));
  $('svForm').addEventListener('submit', async e => {
    e.preventDefault(); const v = { message: $('svMsg').value.trim(), montrer_demarches: $('svDem').checked }, id = cur.id;
    const r = lien ? await sb().from('suivi_liens').update(v).eq('dossier_id', id) : await sb().from('suivi_liens').insert({ dossier_id: id, ...v });
    if (!refuse(r)) { G().toast('Suivi client enregistré.'); if (cur.id === id) charger(); }
  });
}

async function creer() {
  const d = cur, jours = +$('svJours').value, remplace = actif();
  const r = await sb().rpc('suivi_creer', { p_dossier: d.id, p_jours: jours });
  if (refuse(r)) { charger(); return; }
  // Le code est placé après # : il n'est envoyé à aucun serveur lors de l'ouverture de la page.
  const adresse = new URL('suivi/', location.origin + location.pathname).href + '#' + r.data;
  if (cur.id === d.id) neuf = adresse;
  await G().journal(d.id, remplace ? 'Lien de suivi client remplacé.' : 'Lien de suivi client créé.');
  G().openDossier(d.id, true);
}
async function couper() {
  const d = cur, r = await sb().rpc('suivi_fermer', { p_dossier: d.id });
  if (refuse(r)) { charger(); return; }
  neuf = null; await G().journal(d.id, 'Lien de suivi client coupé.');
  G().toast('Lien coupé.'); G().openDossier(d.id, true);
}
async function partager(docId, montrer) {
  const d = cur, doc = docs.find(x => x.id === docId), v = versions.find(x => x.document_id === docId && x.version === doc.version), deja = partages.some(x => x.document_id === docId), t = sb().from('suivi_documents');
  const r = !montrer ? await t.delete().eq('document_id', docId) : !v ? { error: { message: 'fichier introuvable.' } } : deja ? await t.update({ version_id: v.id }).eq('document_id', docId) : await t.insert({ document_id: docId, version_id: v.id });
  if (!refuse(r)) await G().journal(d.id, 'Suivi client : document « ' + doc.titre + ' » ' + (montrer ? 'montré (v' + doc.version + ').' : 'retiré.'));
  if (cur.id === d.id) G().openDossier(d.id, true);
}
