/* CGE SOLAM · fiches de l'équipe : photo, CV, poste et date d'entrée de chaque membre (direction seulement) */
import { $, esc, today } from './comptoir.js?v=8f93b8167f';
import { aLOuverture, tout } from './onglet.js?v=8f93b8167f';

const G = () => window.gpG, fichiers = () => window.gpSB.storage.from('equipe');
const COTE = 480, MAX = 10485760;
const TYPES = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
const POSTES = ['Géomètre-expert', 'Ingénieur géomètre', 'Technicien géomètre', 'Assistante de direction', 'Informaticien', 'Aide topo'];
const BUREAUX = ['Abidjan', 'Bondoukou']; // un onglet chacun, liste reprise dans la base
const photos = new Map(); // chemin du fichier → adresse locale de l'image déjà lue
let F = null, M = [], tour = 0, bureau = null; // F : fiches des comptes ; M : membres sans compte

const membre = id => M.find(x => x.agent_id === id);
const fiche = id => membre(id) || (F || []).find(x => x.agent_id === id) || { agent_id: id };
const etat = (t, ko) => { $('fiEtat').textContent = t || ''; $('fiEtat').style.color = ko ? 'var(--ko)' : ''; };

function anciennete(d) {
  if (!d) return '';
  const a = d.split('-').map(Number), b = today().split('-').map(Number);
  if (d > today()) return 'Entrée à venir';
  const m = (b[0] - a[0]) * 12 + b[1] - a[1] - (b[2] < a[2] ? 1 : 0), ans = Math.floor(m / 12), r = m % 12;
  if (!m) return 'Depuis moins d’un mois';
  return 'Depuis ' + [ans && ans + ' an' + (ans > 1 ? 's' : ''), r && r + ' mois'].filter(Boolean).join(' et ');
}

async function charger() {
  if (!G().isAdmin()) return;
  const moi = ++tour;
  try { const l = await tout('equipe_fiches', 'agent_id'), m = await tout('equipe_membres', 'agent_id').catch(e => { if (e.code === 'PGRST205' || e.code === '42P01') return null; throw e; }); if (moi !== tour) return;
    F = l; M = (m || []).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')); $('fiAjout').classList.toggle('hide', !m); } catch (e) {
    if (moi !== tour) return;
    F = null;
    $('fiList').innerHTML = '<p class="msg">' + (e.code === 'PGRST205' || e.code === '42P01' ? 'Les fiches ne sont pas encore installées dans la base (fichier base/fiches-equipe.sql).' : 'Lecture impossible : ' + esc(e.message)) + '</p>';
    return;
  }
  rendre();
}

function rendre() {
  const gens = [...G().team, ...M.map(m => ({ id: m.agent_id, nom: m.nom, sans: true, initiales: m.nom.split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase() }))];
  // Un membre sans bureau reste visible dans « À classer », qui disparaît une fois vide.
  const de = p => fiche(p.id).bureau || '', nb = b => gens.filter(p => de(p) === b).length, onglets = nb('') ? [...BUREAUX, ''] : BUREAUX;
  if (!onglets.includes(bureau)) bureau = onglets.find(nb) ?? BUREAUX[0];
  $('fiBureaux').innerHTML = onglets.map(b => '<button type="button" role="tab" data-bu="' + b + '" aria-controls="fiList" aria-selected="' + (b === bureau) + '">' + (b || 'À classer') + ' (' + nb(b) + ')</button>').join('');
  $('fiBureaux').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { bureau = b.dataset.bu; rendre(); $('fiBureaux').querySelector('[aria-selected=true]').focus(); }));
  $('fiList').innerHTML = gens.filter(p => de(p) === bureau).map(p => {
    const f = fiche(p.id), id = esc(p.id), nom = esc(p.nom || '—');
    return '<article class="fi" data-id="' + id + '"><div class="fi-ph" data-ph>' + esc(p.initiales || (p.nom || '?')[0]) + '</div><div class="fi-t"><strong>' + nom + '</strong><span class="muted"><span data-po>' + esc(f.poste || 'Poste à préciser') + '</span>' + (p.sans ? ' · sans compte' : p.actif === false ? ' · compte fermé' : '') + '</span>' + (f.a_verifier ? '<span><span class="pill warn">' + esc(f.a_verifier) + ', à vérifier</span> <button type="button" class="lien" data-ok>C’est vérifié</button></span>' : '')
      + '<div class="fi-a"><label class="lien">' + (f.photo ? 'Changer la photo' : 'Ajouter une photo') + '<input type="file" class="fi-f" data-photo accept="image/*" aria-label="Photo de ' + nom + '"></label>' + (f.photo ? '<button type="button" class="lien" data-ret="photo">Retirer</button>' : '') + '</div></div>'
      + '<div class="fi-c"><label class="lbl" for="fiP_' + id + '">Poste</label><select id="fiP_' + id + '" data-poste>' + ['', ...POSTES, ...(f.poste && !POSTES.includes(f.poste) ? [f.poste] : [])].map(x => '<option value="' + esc(x) + '"' + (x === (f.poste || '') ? ' selected' : '') + '>' + (esc(x) || 'À préciser') + '</option>').join('') + '</select></div>'
      + '<div class="fi-c"><label class="lbl" for="fiB_' + id + '">Bureau</label><select id="fiB_' + id + '" data-bureau>' + ['', ...BUREAUX].map(x => '<option value="' + x + '"' + (x === (f.bureau || '') ? ' selected' : '') + '>' + (x || 'À classer') + '</option>').join('') + '</select></div>'
      + '<div class="fi-c"><label class="lbl" for="fiD_' + id + '">Date d’entrée</label><input type="date" id="fiD_' + id + '" min="1950-01-01" max="2100-12-31" value="' + esc(f.date_entree || '') + '"><span class="muted" data-anc>' + anciennete(f.date_entree) + '</span></div>'
      + '<div class="fi-c"><span class="lbl">CV</span>' + (f.cv ? '<button type="button" class="lien fi-n" data-cvdl title="Télécharger le CV">' + esc(f.cv_nom || 'CV') + '</button>' : '<span class="muted">Aucun CV déposé</span>')
      + '<div class="fi-a"><label class="lien">' + (f.cv ? 'Remplacer' : 'Déposer un CV') + '<input type="file" class="fi-f" data-cv accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" aria-label="CV de ' + nom + '"></label>' + (f.cv ? '<button type="button" class="lien" data-ret="cv">Retirer</button>' : '') + '</div></div>' + (p.sans ? '<div class="fi-c"><button type="button" class="lien" data-sup>Supprimer cette fiche</button></div>' : '') + '</article>';
  }).join('') || '<p class="muted">Aucun membre rattaché à ' + bureau + ' pour l’instant. Le bureau se choisit sur la fiche de chaque membre.</p>';
  $('fiList').querySelectorAll('.fi').forEach(brancher);
}

function brancher(el) {
  const id = el.dataset.id, f = fiche(id);
  if (f.photo) montrerPhoto(el.querySelector('[data-ph]'), f.photo);
  el.querySelector('[data-photo]').addEventListener('change', e => deposer(el, 'photo', e.target));
  el.querySelector('[data-cv]').addEventListener('change', e => deposer(el, 'cv', e.target));
  const dl = el.querySelector('[data-cvdl]'); if (dl) dl.addEventListener('click', () => telecharger(f));
  el.querySelectorAll('[data-ret]').forEach(b => b.addEventListener('click', () => {
    if (!b.dataset.sur) { b.dataset.sur = '1'; b.textContent = 'Confirmer le retrait'; b.style.color = 'var(--ko)'; return; }
    const k = b.dataset.ret; occuper(el, true);
    changer(id, k === 'cv' ? { cv: null, cv_nom: null } : { photo: null }, f[k]).then(ok => fini(el, ok, k === 'cv' ? 'CV retiré.' : 'Photo retirée.'));
  }));
  const ok = el.querySelector('[data-ok]'); if (ok) ok.addEventListener('click', () => { occuper(el, true); changer(id, { a_verifier: null }).then(r => fini(el, r, 'Fiche vérifiée.')); });
  const sup = el.querySelector('[data-sup]'); if (sup) sup.addEventListener('click', async () => {
    if (!sup.dataset.sur) { sup.dataset.sur = '1'; sup.textContent = 'Confirmer la suppression'; sup.style.color = 'var(--ko)'; return; }
    occuper(el, true); const r = await window.gpSB.from('equipe_membres').delete().eq('agent_id', id);
    if (r.error) { etat('Suppression refusée : ' + r.error.message, true); occuper(el, false); return; }
    const l = [fiche(id).photo, fiche(id).cv].filter(Boolean); M = M.filter(x => x.agent_id !== id); rendre(); if (l.length) await effacer(l); G().toast('Fiche supprimée.');
  });
  const po = el.querySelector('[data-poste]');
  po.addEventListener('change', async () => {
    if (await changer(id, { poste: po.value || null })) { el.querySelector('[data-po]').textContent = po.value || 'Poste à préciser'; G().toast('Poste enregistré.'); }
    else po.value = fiche(id).poste || '';
  });
  const bu = el.querySelector('[data-bureau]');
  bu.addEventListener('change', async () => {
    const v = bu.value;
    if (await changer(id, { bureau: v || null })) { rendre(); G().toast(v ? 'Membre rattaché à ' + v + '.' : 'Membre à classer.'); }
    else bu.value = fiche(id).bureau || '';
  });
  const d = el.querySelector('input[type=date]');
  const garder = async sortie => {
    const v = d.value;
    // Pendant la frappe, l'année est incomplète : on n'enregistre qu'une date plausible.
    if (!d.validity.valid) { if (sortie) { d.value = fiche(id).date_entree || ''; G().toast('Date non enregistrée : vérifiez le jour, le mois et l’année.'); } return; }
    if (v === (fiche(id).date_entree || '')) return;
    // Une date vide peut n'être qu'une saisie en cours : elle n'est effacée qu'en quittant la case.
    if (!v && !sortie) return;
    if (await changer(id, { date_entree: v || null })) { el.querySelector('[data-anc]').textContent = anciennete(v); G().toast('Date d’entrée enregistrée.'); }
    else d.value = fiche(id).date_entree || '';
  };
  d.addEventListener('change', () => garder(false));
  d.addEventListener('blur', () => garder(true));
}

const occuper = (el, on) => { el.classList.toggle('occupe', on); el.querySelectorAll('input,select,button').forEach(x => { x.disabled = on; }); };
function fini(el, ok, message) { occuper(el, false); if (ok) { G().toast(message); rendre(); } }

// Enregistre la fiche, puis efface le fichier qu'elle remplace.
async function changer(id, v, ancien) {
  etat('');
  const le = new Date().toISOString(), sans = membre(id), r = await (sans ? window.gpSB.from('equipe_membres').update({ ...v, modifie_le: le }).eq('agent_id', id) : window.gpSB.from('equipe_fiches').upsert({ agent_id: id, ...v, modifie_le: le }));
  if (r.error) { etat('Enregistrement refusé : ' + r.error.message, true); return false; }
  if (sans) Object.assign(sans, v); else F = F.filter(x => x.agent_id !== id).concat({ ...fiche(id), ...v });
  if (ancien) await effacer([ancien]);
  return true;
}
async function effacer(chemins) {
  chemins.forEach(c => { if (photos.has(c)) { URL.revokeObjectURL(photos.get(c)); photos.delete(c); } });
  const r = await fichiers().remove(chemins);
  if (r.error) etat('L’ancien fichier n’a pas pu être effacé de la base : ' + r.error.message, true);
}

async function deposer(el, k, champ) {
  const f = champ.files[0], id = el.dataset.id; if (!f) return;
  occuper(el, true); etat('Envoi de ' + f.name + '…');
  let chemin = '', ok = false;
  try {
    const ext = k === 'photo' ? 'jpg' : (f.name.split('.').pop() || '').toLowerCase();
    if (!TYPES[ext]) throw new Error('choisissez un fichier PDF, Word, JPG ou PNG.');
    const corps = k === 'photo' ? await carre(f) : f;
    if (corps.size > MAX) throw new Error('fichier trop volumineux (10 Mo au plus).');
    chemin = id + '/' + k + '_' + crypto.randomUUID() + '.' + ext;
    const up = await fichiers().upload(chemin, corps, { contentType: TYPES[ext], upsert: false });
    if (up.error) { chemin = ''; throw new Error(up.error.message); }
    etat('');
    ok = await changer(id, k === 'cv' ? { cv: chemin, cv_nom: f.name.slice(-150) } : { photo: chemin }, fiche(id)[k]);
    if (!ok) await fichiers().remove([chemin]);
  } catch (e) { etat(f.name + ' : envoi impossible, ' + e.message, true); }
  champ.value = '';
  fini(el, ok, k === 'cv' ? 'CV enregistré.' : 'Photo enregistrée.');
}

// Photo recadrée en carré et allégée : les réglages et la position GPS du téléphone ne sont pas conservés.
async function carre(f) {
  let im; try { im = await createImageBitmap(f); } catch (e) { throw new Error('image illisible par ce navigateur. Utilisez une photo JPG ou PNG.'); }
  const c = Math.min(im.width, im.height), n = Math.min(COTE, c), t = document.createElement('canvas'), x = t.getContext('2d');
  t.width = t.height = n; x.fillStyle = '#fff'; x.fillRect(0, 0, n, n);
  // Sur un portrait en hauteur, le visage est plutôt en haut.
  x.drawImage(im, (im.width - c) / 2, (im.height - c) / 4, c, c, 0, 0, n, n); im.close();
  return new Promise((ok, ko) => t.toBlob(b => b ? ok(b) : ko(new Error('image illisible.')), 'image/jpeg', 0.86));
}
async function montrerPhoto(el, chemin) {
  if (!photos.has(chemin)) { const r = await fichiers().download(chemin); if (r.error) { el.title = 'Photo indisponible'; return; } if (!photos.has(chemin)) photos.set(chemin, URL.createObjectURL(r.data)); }
  const i = new Image(); i.alt = ''; i.src = photos.get(chemin); el.replaceChildren(i);
}
async function telecharger(f) {
  const r = await fichiers().download(f.cv); if (r.error) { etat('Téléchargement impossible : ' + r.error.message, true); return; }
  const u = URL.createObjectURL(r.data), l = document.createElement('a'); l.href = u; l.download = f.cv_nom || 'cv'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}

// Compte effacé définitivement : sa fiche part avec lui, ses fichiers aussi.
// Le dossier est relu dans la base : un autre compte de direction a pu changer la photo ou le CV depuis l'ouverture de l'onglet.
addEventListener('gp-membre-supprime', async e => {
  const r = await fichiers().list(e.detail, { limit: 1000 });
  if (r.error) { etat('Compte supprimé, mais ses fichiers n’ont pas pu être effacés : ' + r.error.message, true); return; }
  if (r.data.length) await effacer(r.data.map(x => e.detail + '/' + x.name));
});
$('fiAjout').addEventListener('submit', async e => {
  e.preventDefault(); const nom = $('fiNom').value.trim(), b = $('fiAjout').querySelector('button'); if (!nom) return;
  b.disabled = true; const r = await window.gpSB.from('equipe_membres').insert(bureau ? { nom, bureau } : { nom }).select().single(); b.disabled = false;
  if (r.error) { etat('Ajout refusé : ' + r.error.message, true); return; }
  $('fiNom').value = ''; M = M.concat(r.data).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')); rendre(); G().toast(nom + ' ajouté à l’équipe.');
});
aLOuverture('equipe', charger);
