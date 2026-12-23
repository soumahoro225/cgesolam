/* CGE SOLAM · contrôle public d'un dossier technique */
const base = window.supabase.createClient(window.CGE_CONFIG.base.url, window.CGE_CONFIG.base.cle);
const $ = id => document.getElementById(id);
$('noteEssai').hidden = !!window.CGE_CONFIG.base.url;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
async function verifier(code) {
  const c = norm(code), res = $('res');
  res.classList.remove('hide');
  if (c.length !== 8) { res.innerHTML = '<div class="verdict warn"><strong>Code incomplet</strong>Le code compte 8 caractères (lettres et chiffres).</div>'; return; }
  $('c').value = c.slice(0, 4) + '-' + c.slice(4);
  res.innerHTML = '<p class="muted">Vérification en cours…</p>';
  try {
    const r = await base.rpc('verifier_dt', { p_code: c }); if (r.error) throw r.error;
    const t = Array.isArray(r.data) ? r.data[0] : r.data;
    if (!t) { res.innerHTML = '<div class="verdict ko"><strong>Code inconnu</strong>Aucun dossier technique enregistré ne correspond à ce code. Vérifiez la saisie ; si le code est correct, ce document n’a pas été établi avec l’application de CGE SOLAM.</div>'; return; }
    const auteur = 'CGE SOLAM';
    const d = new Date(t.genere_le);
    const lignes = [['N° du dossier', t.numero], ['Nature', 'Dossier technique de ' + String(t.nature || '').toLowerCase()], ['Lotissement', t.lotissement], ['Îlot', t.ilot], ['Lot', t.lot], ['Centre', t.centre],
      ['Surface', t.surface_m2 != null ? Number(t.surface_m2).toLocaleString('fr-FR', { minimumFractionDigits: 3 }) + ' m²' : ''], ['Bornes', t.nb_bornes], ['Établi le', d.toLocaleDateString('fr-FR') + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })]]
      .filter(([, v]) => v !== '' && v != null);
    res.innerHTML = (t.annule
      ? '<div class="verdict ko"><strong>Dossier annulé</strong>Ce dossier a été établi par ' + auteur + ' puis annulé le ' + new Date(t.annule_le).toLocaleDateString('fr-FR') + '. Il ne doit plus être utilisé.</div>'
      : '<div class="verdict ok"><strong>Dossier authentique</strong>Ce dossier technique a bien été établi par ' + auteur + '. Comparez les informations ci-dessous avec le document présenté.</div>') +
      '<dl>' + lignes.map(([a, b]) => '<dt>' + esc(a) + '</dt><dd>' + esc(b) + '</dd>').join('') + '</dl>';
  } catch (e) {
    res.innerHTML = '<div class="verdict warn"><strong>Vérification impossible pour le moment</strong>Vérifiez votre connexion Internet puis réessayez.</div>';
  }
}
$('f').addEventListener('submit', e => { e.preventDefault(); verifier($('c').value); });
const p = new URLSearchParams(location.search).get('c');
if (p) verifier(p); else $('c').focus();
