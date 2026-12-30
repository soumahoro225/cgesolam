/* CGE SOLAM · préparation de l'offre technique d'un appel d'offres : choix du personnel, du matériel et des références, puis document Word */
import { $, esc, dfr } from './comptoir.js?v=8f93b8167f';
import { tout } from './onglet.js?v=8f93b8167f';
import { MISSIONS, deviner } from './offre-textes.js?v=8f93b8167f';
import { construire } from './offre-word.js?v=8f93b8167f';

const sb = () => window.gpSB, G = () => window.gpG, CAB = window.CGE_CONFIG.cabinet;
const lecture = () => document.body.classList.contains('lecture-seule');
const GENRES = {
  personne: { titre: 'Personnel proposé', un: 'une personne', nom: 'Nom et prénoms', ch: [['fonction', 'Fonction'], ['diplome', 'Diplôme'], ['nationalite', 'Nationalité'], ['experience', 'Années d’expérience']], detail: d => [d.fonction, d.diplome, d.experience && d.experience + ' ans d’expérience'] },
  materiel: { titre: 'Matériel', un: 'un matériel', nom: 'Désignation', ch: [['type', 'Type'], ['propre', 'Quantité en propre'], ['location', 'Quantité en location']], detail: d => [d.type, d.propre && d.propre + ' en propre', d.location && d.location + ' en location'] },
  reference: { titre: 'Références du cabinet', un: 'une référence', nom: 'Nom de la mission', ch: [['client', 'Autorité contractante'], ['montant', 'Montant (FCFA)'], ['lieu', 'Lieu'], ['duree', 'Durée'], ['debut', 'Démarrage'], ['fin', 'Achèvement'], ['effectif', 'Personnel mobilisé'], ['adresse', 'Adresse du client'], ['contact', 'Contact du client'], ['partenaires', 'Partenaires'], ['equipe', 'Équipe'], ['description', 'Description du projet', 1], ['services', 'Services rendus, un par ligne', 1]], detail: d => [d.client, d.lieu, d.debut] }
};
const CAT = { gnss: 'Matériel de chantier', station_totale: 'Matériel de chantier', niveau: 'Matériel de chantier', drone: 'Matériel de chantier', scanner: 'Matériel de chantier', accessoire: 'Matériel de chantier', vehicule: 'Matériel roulant', informatique: 'Informatique' };
const sansAccent = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const VIDES = new Set('pour dans avec leur leurs cette mission realisation operation operations technique travaux projet exemple relative cote ivoire'.split(' '));
const mots = s => new Set(sansAccent(s).split(/[^a-z0-9]+/).filter(m => m.length > 3 && !VIDES.has(m)).map(m => m.slice(0, 7)));
let BIB = [], FI = [], ME = [], S = null; // ME : membres sans compte
const equipe = () => [...G().team, ...ME.map(m => ({ id: m.agent_id, nom: m.nom }))];
// S : appel d'offres ouvert et choix en cours

// Bibliothèque, complétée par les comptes de l'équipe et par l'inventaire du matériel
function lignes(genre) {
  const l = BIB.filter(b => b.genre === genre).map(b => ({ ...b, cle: 'b' + b.id })), connus = new Set(l.map(b => sansAccent(b.titre).trim()));
  if (genre === 'personne') equipe().filter(p => p.actif !== false && p.nom && !connus.has(sansAccent(p.nom).trim())).forEach(p => l.push({ cle: 'e' + p.id, titre: p.nom, donnees: { fonction: (FI.find(f => f.agent_id === p.id) || {}).poste || '' }, source: 'Équipe' }));
  // Un compte « Facturation » ne lit pas les fiches sans compte : le nom et la fonction gardés avec l'offre évitent de perdre la personne.
  if (genre === 'personne' && !G().isAdmin()) Object.entries(S.gens).forEach(([cle, g]) => { if (!l.some(x => x.cle === cle || sansAccent(x.titre).trim() === sansAccent(g.nom).trim())) l.push({ cle, titre: g.nom, donnees: { fonction: g.fonction }, source: 'Offre enregistrée' }); });
  if (genre === 'materiel') {
    const m = new Map();
    G().materiel.filter(a => a.etat !== 'hors_service').forEach(a => { const t = [a.designation, a.marque, a.modele].filter(Boolean).join(' '); const n = sansAccent(t).trim(), e = m.get(n) || { cle: 'm' + t, titre: t, donnees: { type: CAT[a.categorie] || 'Autre', propre: 0 }, source: 'Inventaire' }; e.donnees.propre++; m.set(n, e); });
    // Même matériel dans la bibliothèque : la quantité de l'inventaire fait foi.
    m.forEach(e => { const b = l.find(x => sansAccent(x.titre).trim() === sansAccent(e.titre).trim()); if (b) b.donnees = { ...b.donnees, propre: e.donnees.propre }; else l.push(e); });
  }
  if (genre === 'reference') {
    // Proche : même genre de mission, ou un mot de l'objet que peu d'autres références partagent.
    const o = mots(S.o.objet), m = l.map(r => mots(r.titre + ' ' + (r.donnees.services || ''))), rare = x => m.filter(e => e.has(x)).length <= Math.max(1, l.length * 0.3);
    l.forEach((r, i) => { r.proche = [...m[i]].filter(x => o.has(x) && rare(x)).length + (deviner(r.titre) === S.mission ? 1 : 0); });
    l.sort((a, b) => b.proche - a.proche || a.ordre - b.ordre || a.id - b.id);
  }
  else l.sort((a, b) => (a.source ? 1 : 0) - (b.source ? 1 : 0) || (a.ordre || 0) - (b.ordre || 0));
  return l;
}

export async function ouvrirOffre(o, precedentes) {
  const box = $('opOffre'); box.innerHTML = '<p class="muted">Lecture de la bibliothèque…</p>';
  try { BIB = await tout('offre_bibliotheque'); } catch (e) { box.innerHTML = '<p class="msg">' + (['PGRST205', '42P01'].includes(e.code) ? 'L’offre technique n’est pas encore installée dans la base (fichier base/offre-technique.sql).' : 'Lecture impossible : ' + esc(e.message)) + '</p>'; return; }
  // Les CV et les postes ne sont lisibles que par la direction : pour les autres comptes, la liste revient vide.
  FI = []; ME = []; if (G().isAdmin()) try { ME = await tout('equipe_membres', 'agent_id').catch(() => []); FI = (await tout('equipe_fiches', 'agent_id')).concat(ME); } catch (e) { /* l'offre reste possible sans les CV */ }
  if ($('opOffre') !== box) return; // une autre fiche a été ouverte pendant la lecture
  const avant = precedentes.find(x => x.id !== o.id && x.offre), v = o.offre || {}, repris = o.offre || (avant && avant.offre) || {};
  S = { o, mission: v.mission || deviner(o.objet), semaines: v.semaines || 6, chiffre: repris.chiffre || '', effectif: repris.effectif || '', personne: new Set(repris.personne || []), materiel: new Set(repris.materiel || []), reference: { ...(v.reference || {}) }, gens: repris.gens || {}, deja: !o.offre && avant ? avant.numero : '' };
  // Une ligne de l'équipe ou de l'inventaire entrée depuis dans la bibliothèque remplace l'ancien choix.
  BIB.forEach(b => { const c = b.donnees.origine; if (c && S[b.genre] instanceof Set && S[b.genre].delete(c)) S[b.genre].add('b' + b.id); });
  dessiner();
}

const cabinet = () => BIB.find(b => b.genre === 'cabinet') || { donnees: {} };
function dessiner() {
  const ro = lecture(), id = cabinet().donnees, f = (id, l, contenu) => '<div><label class="lbl" for="' + id + '">' + l + '</label>' + contenu + '</div>';
  $('opOffre').innerHTML = '<h3 class="fmh">Offre technique</h3><p class="muted" style="margin:0 0 10px">Choisissez ce qui doit figurer dans l’offre, puis créez le document Word. Ce qui reste à compléter y est surligné en jaune.' + (S.deja ? ' Le personnel et le matériel sont repris de ' + esc(S.deja) + '.' : '') + '</p><div class="params">'
    + f('ofMis', 'Genre de mission', '<select id="ofMis">' + Object.entries(MISSIONS).map(([k, m]) => '<option value="' + k + '"' + (k === S.mission ? ' selected' : '') + '>' + esc(m.nom) + '</option>').join('') + '</select>')
    + f('ofSem', 'Durée prévue (semaines)', '<input type="number" id="ofSem" min="1" max="104" step="1" value="' + S.semaines + '">')
    + f('ofCa', 'Chiffre d’affaires des derniers exercices', '<input type="text" id="ofCa" value="' + esc(S.chiffre) + '" placeholder="2024 : … ; 2025 : …">')
    + f('ofEff', 'Effectif du cabinet', '<input type="text" id="ofEff" value="' + esc(S.effectif) + '">')
    + f('ofOrd', 'N° d’inscription à l’Ordre', '<input type="text" id="ofOrd" value="' + esc(id.ordre) + '">') + f('ofCre', 'Date de création du cabinet', '<input type="date" id="ofCre" value="' + esc(id.creation) + '">') + f('ofFor', 'Forme juridique', '<input type="text" id="ofFor" value="' + esc(id.forme) + '">') + '</div>'
    + Object.keys(GENRES).map(g => '<details class="of-g"' + (g === 'reference' ? ' open' : '') + '><summary><strong>' + GENRES[g].titre + '</strong> <span class="muted" id="ofN_' + g + '"></span></summary><div id="ofL_' + g + '"></div></details>').join('')
    + '<details class="of-g"><summary><strong>Pièces à insérer</strong> <span class="muted">facultatif</span></summary><p class="muted">PDF, JPG ou PNG. Les pages sont placées dans le document, sans être gardées dans l’espace interne.</p><div class="params">'
    + f('ofAdm', 'Documents administratifs', '<input type="file" id="ofAdm" multiple accept=".pdf,.jpg,.jpeg,.png">') + f('ofAtt', 'Attestations de bonne exécution', '<input type="file" id="ofAtt" multiple accept=".pdf,.jpg,.jpeg,.png">') + '</div>'
    + (G().isAdmin() ? '<label class="task"><input type="checkbox" id="ofCv" checked><span>Insérer les CV déposés dans l’onglet Équipe, pour les personnes choisies</span></label>' : '<p class="muted">Les CV sont réservés à la direction : ils resteront à joindre.</p>') + '</details>'
    + '<div class="row" style="margin-top:14px"><button class="btn" type="button" id="ofWord">Créer le document Word</button>' + (ro ? '' : '<button class="btn sec" type="button" id="ofSave">Enregistrer les choix</button>') + '</div><p id="ofEtat" role="status" style="min-height:20px;font-size:14px"></p>';
  Object.keys(GENRES).forEach(liste);
  $('ofMis').addEventListener('change', () => { S.mission = $('ofMis').value; liste('reference'); });
  $('ofWord').addEventListener('click', word); if ($('ofSave')) $('ofSave').addEventListener('click', async () => { if (await garder()) G().toast('Choix enregistrés.'); });
}
const etat = (t, ko) => { if ($('ofEtat')) { $('ofEtat').textContent = t; $('ofEtat').style.color = ko ? 'var(--ko)' : ''; } };

function compter(g, l) { const n = l.filter(r => g === 'reference' ? S.reference[r.cle] : S[g].has(r.cle)).length; $('ofN_' + g).textContent = n + ' sur ' + l.length; }
function liste(g) {
  const l = lignes(g), box = $('ofL_' + g), ro = lecture();
  box.innerHTML = (l.length ? l.map((r, i) => {
    const id = 'of_' + g + i, choix = g === 'reference' ? '<select id="' + id + '" data-i="' + i + '" aria-label="Place de cette référence">' + [['', 'Ne pas citer'], ['s', 'Spécifique'], ['g', 'Générale']].map(c => '<option value="' + c[0] + '"' + (c[0] === (S.reference[r.cle] || '') ? ' selected' : '') + '>' + c[1] + '</option>').join('') + '</select>' : '<input type="checkbox" id="' + id + '" data-i="' + i + '"' + (S[g].has(r.cle) ? ' checked' : '') + '>';
    return '<div class="task of-l" style="cursor:default">' + choix + '<label for="' + id + '" style="flex:1;cursor:pointer;min-width:0;overflow-wrap:anywhere">' + esc(r.titre) + (r.proche ? ' <span class="pill info">Proche</span>' : '') + (r.donnees.a_verifier ? ' <span class="pill warn">' + esc(r.donnees.a_verifier) + ', à vérifier</span>' : '') + '<br><span class="muted">' + esc([...GENRES[g].detail(r.donnees), r.source && 'Source : ' + r.source].filter(Boolean).join(' · ')) + '</span></label>' + (ro ? '' : '<button class="btn small sec" type="button" data-mod="' + i + '" aria-label="Modifier ' + esc(r.titre) + '">Modifier</button>') + '</div>';
  }).join('') : '<p class="muted">Rien dans la bibliothèque pour l’instant.</p>') + (ro ? '' : '<div class="row" style="margin-top:8px"><button class="btn small sec" type="button" data-add>+ Ajouter ' + GENRES[g].un + '</button>' + (g === 'reference' && G().dossiers.some(d => d.statut === 'livre') ? '<select data-aff aria-label="Reprendre une affaire livrée" style="width:auto;max-width:100%"><option value="">Reprendre une affaire livrée…</option>' + G().dossiers.filter(d => d.statut === 'livre').map(d => '<option value="' + d.id + '">' + esc(G().refTxt(d) + ' · ' + d.client_nom) + '</option>').join('') + '</select>' : '') + '</div>') + '<div data-form></div>';
  compter(g, l);
  box.querySelectorAll('[data-i]').forEach(c => c.addEventListener('change', () => { const r = l[+c.dataset.i]; if (g === 'reference') { if (c.value) S.reference[r.cle] = c.value; else delete S.reference[r.cle]; } else if (c.checked) S[g].add(r.cle); else S[g].delete(r.cle); compter(g, l); }));
  box.querySelectorAll('[data-mod]').forEach(b => b.addEventListener('click', () => saisir(g, l[+b.dataset.mod])));
  const a = box.querySelector('[data-add]'); if (a) a.addEventListener('click', () => saisir(g, null));
  const s = box.querySelector('[data-aff]'); if (s) s.addEventListener('change', () => { const d = G().dossiers.find(x => x.id === +s.value); if (d) saisir(g, { titre: d.objet || G().PRESTA[d.prestation] || '', donnees: { client: d.client_nom, lieu: [d.commune, d.quartier].filter(Boolean).join(', '), montant: d.bc_montant == null ? '' : String(d.bc_montant), debut: dfr(d.date_ouverture) } }); });
}
function saisir(g, r) {
  const box = $('ofL_' + g).querySelector('[data-form]'), D = GENRES[g], d = (r && r.donnees) || {}, long = (id, v) => '<textarea id="' + id + '" rows="4" style="width:100%;font:inherit;padding:7px 10px;border:1px solid #c9cbd8;border-radius:10px">' + esc(v) + '</textarea>';
  box.innerHTML = '<form class="ivf"><div style="flex:1 1 100%"><label class="lbl" for="ofT_' + g + '">' + D.nom + ' *</label><input type="text" id="ofT_' + g + '" value="' + esc(r ? r.titre : '') + '" required></div>' + D.ch.map(c => '<div' + (c[2] ? ' style="flex:1 1 100%"' : '') + '><label class="lbl" for="ofF_' + c[0] + '">' + c[1] + '</label>' + (c[2] ? long('ofF_' + c[0], d[c[0]]) : '<input type="text" id="ofF_' + c[0] + '" value="' + esc(d[c[0]]) + '">') + '</div>').join('')
    + '<div class="row" style="flex:1 1 100%"><button class="btn small" type="submit">' + (d.a_verifier ? 'Enregistrer, c’est vérifié' : 'Enregistrer') + '</button><button class="btn small sec" type="button" data-x>Annuler</button>' + (r && r.id ? '<button class="btn small sec" type="button" data-del style="border-color:#b3261e;color:#b3261e">Supprimer</button>' : '') + '</div></form>';
  const form = box.querySelector('form'); $('ofT_' + g).focus(); form.scrollIntoView({ block: 'nearest' });
  form.querySelector('[data-x]').addEventListener('click', () => { box.innerHTML = ''; });
  const del = form.querySelector('[data-del]'); if (del) del.addEventListener('click', async () => {
    if (!del.dataset.sur) { del.dataset.sur = 1; del.textContent = 'Confirmer la suppression'; return; }
    const q = await sb().from('offre_bibliotheque').delete().eq('id', r.id); if (q.error) { G().toast('Refusé : ' + q.error.message); return; }
    BIB = BIB.filter(b => b.id !== r.id); if (g === 'reference') delete S.reference[r.cle]; else S[g].delete(r.cle); liste(g);
  });
  form.addEventListener('submit', async e => {
    e.preventDefault(); const donnees = {}; D.ch.forEach(c => { const v = $('ofF_' + c[0]).value.trim(); if (v) donnees[c[0]] = v; });
    const origine = d.origine || (r && !r.id && r.cle); if (origine) donnees.origine = origine;
    const v = { titre: $('ofT_' + g).value.trim(), donnees }; if (!v.titre) return;
    const b = form.querySelector('[type=submit]'); b.disabled = true;
    const q = await (r && r.id ? sb().from('offre_bibliotheque').update(v).eq('id', r.id) : sb().from('offre_bibliotheque').insert({ genre: g, ordre: BIB.filter(x => x.genre === g).reduce((m, x) => Math.max(m, x.ordre + 1), 0), ...v })).select().single();
    if (q.error) { b.disabled = false; G().toast('Refusé : ' + q.error.message); return; }
    BIB = BIB.filter(x => x.id !== q.data.id).concat(q.data);
    // Une ligne venue de l'équipe ou de l'inventaire entre dans la bibliothèque : le choix suit. Une ligne qu'on vient d'ajouter est retenue.
    const cle = 'b' + q.data.id;
    if (!r || !r.id) { if (g === 'reference') S.reference[cle] = 's'; else { if (r && r.cle) { const t = S[g].delete(r.cle); if (t) S[g].add(cle); } else S[g].add(cle); } }
    liste(g); G().toast('Enregistré dans la bibliothèque.');
  });
}

function lire() { S.mission = $('ofMis').value; S.semaines = Math.min(104, Math.max(1, Math.round(+$('ofSem').value) || 1)); S.chiffre = $('ofCa').value.trim(); S.effectif = $('ofEff').value.trim(); }
const identite = () => ({ ordre: $('ofOrd').value.trim(), creation: $('ofCre').value, forme: $('ofFor').value.trim() });
async function garder() {
  lire();
  S.gens = Object.fromEntries(lignes('personne').filter(r => r.cle[0] === 'e' && S.personne.has(r.cle)).map(r => [r.cle, { nom: r.titre, fonction: r.donnees.fonction || '' }]));
  const offre = { mission: S.mission, semaines: S.semaines, chiffre: S.chiffre, effectif: S.effectif, personne: [...S.personne], materiel: [...S.materiel], reference: S.reference, gens: S.gens };
  const r = await sb().from('opportunites').update({ offre }).eq('id', S.o.id).select().single();
  if (r.error) { etat('Choix non enregistrés : ' + r.error.message, true); return false; }
  const c = cabinet(), v = identite();
  if (['ordre', 'creation', 'forme'].some(k => (c.donnees[k] || '') !== v[k])) {
    const q = await (c.id ? sb().from('offre_bibliotheque').update({ donnees: v }).eq('id', c.id) : sb().from('offre_bibliotheque').insert({ genre: 'cabinet', titre: CAB.nom, donnees: v })).select().single();
    if (q.error) { etat('Informations du cabinet non enregistrées : ' + q.error.message, true); return false; }
    BIB = BIB.filter(b => b.genre !== 'cabinet').concat(q.data);
  }
  S.o.offre = offre; dispatchEvent(new CustomEvent('offre-gardee', { detail: { id: S.o.id, offre } })); return true;
}

// ---------- images ----------
const charger = u => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = new URL(u, import.meta.url).href; s.onload = ok; s.onerror = () => ko(new Error('un outil n’a pas pu être chargé')); document.head.appendChild(s); });
async function toile(c, nom, type = 'image/jpeg') { const b = await new Promise(ok => c.toBlob(ok, type, 0.82)); return { octets: new Uint8Array(await b.arrayBuffer()), ext: type === 'image/png' ? 'png' : 'jpg', l: c.width, h: c.height, nom }; }
function feuille(l, h) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(l); c.height = Math.round(h); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return [c, x]; }
async function pages(f, nom) {
  if (/\.pdf$/i.test(nom)) {
    if (!window.pdfjsLib) await charger('../ged/vendor/pdfjs/pdf.min.js');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('../ged/vendor/pdfjs/pdf.worker.min.js', import.meta.url).href;
    const d = await window.pdfjsLib.getDocument({ data: new Uint8Array(await f.arrayBuffer()), isEvalSupported: false }).promise, out = [];
    if (d.numPages > 30) throw new Error(nom + ' a plus de 30 pages');
    for (let i = 1; i <= d.numPages; i++) { const pg = await d.getPage(i), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: 1500 / Math.max(v0.width, v0.height) }), [c, x] = feuille(v.width, v.height); await pg.render({ canvasContext: x, viewport: v }).promise; out.push(await toile(c, nom + ', page ' + i)); }
    d.destroy(); return out;
  }
  let im; try { im = await createImageBitmap(f); } catch (e) { throw new Error(nom + ' est illisible'); }
  const k = Math.min(1, 1500 / Math.max(im.width, im.height)), [c, x] = feuille(im.width * k, im.height * k); x.drawImage(im, 0, 0, c.width, c.height); im.close(); return [await toile(c, nom)];
}
async function logo() {
  const i = new Image(); i.src = new URL('../images/logo.svg', import.meta.url).href; await i.decode();
  const c = document.createElement('canvas'); c.width = 652; c.height = 600; c.getContext('2d').drawImage(i, 0, 0, 652, 600); return toile(c, 'Logo', 'image/png');
}

async function word() {
  const b = $('ofWord'), moi = S, o = S.o; b.disabled = true;
  try {
    lire(); if (!lecture() && !await garder()) return;
    const c = { ...CAB, ...identite() };
    etat('Préparation du document…');
    if (!window.JSZip) await charger('../dt/vendor/jszip.min.js');
    const suite = async champ => { const l = []; for (const f of $(champ).files) l.push(...await pages(f, f.name)); return l; };
    const images = { admin: await suite('ofAdm'), attestations: await suite('ofAtt'), cv: [] }, joindre = [];
    const personnes = lignes('personne').filter(r => S.personne.has(r.cle)), refs = lignes('reference');
    for (const r of personnes) {
      const t = r.cle[0] === 'e' ? r.cle.slice(1) : (equipe().find(q => sansAccent(q.nom).trim() === sansAccent(r.titre).trim()) || {}).id, f = $('ofCv') && $('ofCv').checked && FI.find(q => q.agent_id === t && q.cv);
      if (f && /\.(pdf|jpe?g|png)$/i.test(f.cv)) { const q = await sb().storage.from('equipe').download(f.cv); if (q.error) joindre.push(r.titre); else images.cv.push(...await pages(q.data, f.cv.split('/').pop())); }
      else joindre.push(r.titre);
    }
    if (S !== moi) return; // une autre offre a été ouverte entre-temps
    const d = { mission: S.mission, semaines: S.semaines, chiffre: S.chiffre, effectif: S.effectif, personnes, materiel: lignes('materiel').filter(r => S.materiel.has(r.cle)), references: { specifiques: refs.filter(r => S.reference[r.cle] === 's'), generales: refs.filter(r => S.reference[r.cle] === 'g') }, images, joindre };
    const doc = await construire(window.JSZip, { o, c, d, logo: await logo(), date: dfr }), u = URL.createObjectURL(doc), a = document.createElement('a');
    a.href = u; a.download = 'Offre_technique_' + o.numero + '.docx'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
    const douteux = [...personnes, ...d.materiel, ...d.references.specifiques, ...d.references.generales].filter(r => r.donnees.a_verifier).length;
    etat('Document téléchargé. Complétez les passages en jaune' + (douteux ? (douteux > 1 ? ' et contrôlez les ' + douteux + ' lignes' : ' et contrôlez la ligne') + ' encore « à vérifier »' : '') + '.');
  } catch (e) { etat('Document non créé : ' + e.message, true); } finally { b.disabled = false; }
}
