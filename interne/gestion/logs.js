/* CGE SOLAM · Logs et métriques en temps réel (direction seulement) */
import { $, esc, dfr } from './comptoir.js?v=8f93b8167f';
import { aLOuverture, visible } from './onglet.js?v=8f93b8167f';

const G = () => window.gpG, sb = () => window.gpSB;
const LOT = 200, CADENCE = 10000;
const OBJETS = { absences: 'Absence', achat_paiements: 'Règlement d’achat', achats: 'Achat', clients: 'Client', couts_horaires: 'Coût horaire', devis: 'Devis', documents: 'Document', dossiers: 'Affaire', dt_registre: 'Dossier technique', equipe_fiches: 'Fiche de l’équipe', equipe_membres: 'Membre sans compte', factures: 'Facture', fournisseurs: 'Fournisseur', impressions: 'Impression', interventions: 'Intervention', locations: 'Location', materiel: 'Matériel', offre_bibliotheque: 'Bibliothèque des offres', opportunites: 'Appel d’offres ou prospect', paiements: 'Paiement', parametres: 'Réglage', pointages: 'Feuille d’activité', procedures: 'Procédure', profils: 'Compte de l’équipe', suivi_documents: 'Document montré au client', suivi_liens: 'Suivi client' };
const ACTIONS = { ajout: ['Ajout', 'ok'], modification: ['Modification', 'info'], suppression: ['Suppression', 'ko'] };
const CONNEXIONS = { connexion: ['Connexion', 'ok'], ouverture: ['Ouverture', 'na'], deconnexion: ['Déconnexion', 'na'], inactivite: ['Inactivité', 'warn'], echec: ['Mot de passe erroné', 'ko'], mdp_change: ['Mot de passe changé', 'info'] };
const nb = n => (+n || 0).toLocaleString('fr-FR');
const taille = o => o < 1048576 ? nb(Math.ceil(o / 1024)) + ' Ko' : (o / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' Mo';
const heure = d => { const x = new Date(d); return x.toLocaleDateString('fr-FR') + ' ' + x.toLocaleTimeString('fr-FR'); };
const nom = id => { const p = G().team.find(t => t.id === id); return p ? p.nom : id ? 'Compte supprimé' : 'Base ou lien client'; };

let V = null, canalV = null;
let M = null, lignes = [], nbLots = 1, canal = null, direct = false, minuterie = null, enCours = false, encore = false, vus = null;

// ---------- lecture ----------
// La base ne rend que 1 000 lignes à la fois : lit la suite par tranches. Une ligne arrivée entre deux tranches décale les autres, d'où le tri des doublons.
async function derniers(table, col, n) {
  const vues = new Map();
  for (let de = 0; de < n; de += 1000) {
    const a = Math.min(n, de + 1000), r = await sb().from(table).select('*').order(col, { ascending: false }).order('id', { ascending: false }).range(de, a - 1);
    if (r.error) return r;
    r.data.forEach(x => { if (!vues.has(x.id)) vues.set(x.id, x); });
    if (r.data.length < a - de) return { data: [...vues.values()], complet: true };
  }
  return { data: [...vues.values()], complet: false };
}
async function charger() {
  if (!G() || !G().isAdmin()) return;
  if (enCours) { encore = true; return; }
  enCours = true;
  try {
    const n = LOT * nbLots, lire = (t, col) => derniers(t, col, n);
    const [m, a, c, e] = await Promise.all([sb().rpc('metriques', { p_jours: +$('lgPer').value }), lire('journal_actions', 'id'), lire('connexions', 'id'), lire('journal_erreurs', 'dernier_le')]);
    const absent = [m, a, e].some(r => r.error && ['PGRST202', 'PGRST205', '42P01', '42883'].includes(r.error.code));
    if (absent) { arreter(); M = null; etat('na', 'Non installé'); $('lgKpi').innerHTML = $('lgGraphe').innerHTML = $('lgMembres').innerHTML = $('lgJours').innerHTML = ''; $('lgPlus').classList.add('hide'); $('lgListe').innerHTML = '<p class="msg">Les journaux ne sont pas encore installés dans la base (fichier base/logs.sql).</p>'; return; }
    const ko = [m, a, c, e].find(r => r.error); if (ko) throw new Error(ko.error.message);
    M = m.data; visites();
    const listes = [[a, 'le', 'action'], [c, 'le', 'connexion'], [e, 'dernier_le', 'erreur']];
    // Une liste coupée ne doit pas laisser croire que les autres types étaient seuls avant cette date.
    const limite = Math.max(0, ...listes.filter(l => !l[0].complet).map(l => +new Date(l[0].data.at(-1)[l[1]])));
    lignes = listes.flatMap(([r, col, type]) => r.data.map(x => ({ type, x, t: +new Date(x[col]), cle: type + x.id + (x.nb || '') }))).filter(l => l.t >= limite).sort((p, q) => q.t - p.t);
    $('lgPlus').classList.toggle('hide', !limite);
    rendre();
    etat(direct ? 'ok' : 'info', (direct ? 'En direct' : 'Mise à jour toutes les 10 s') + ' · ' + new Date().toLocaleTimeString('fr-FR'));
  } catch (err) { etat('ko', 'Interrompu : ' + err.message); }
  finally { enCours = false; if (encore) { encore = false; setTimeout(charger, 1000); } }
}
function etat(cls, texte) { $('lgEtat').className = 'pill ' + cls; $('lgEtat').textContent = texte; }

// ---------- visites du site public ----------
async function visites() {
  const tour = visites.tour = (visites.tour || 0) + 1, r = await sb().rpc('visites_site', { p_jours: +$('lgPer').value });
  if (tour !== visites.tour) return; // une demande plus récente est partie, par exemple après un changement de période
  if (r.error) { V = null; $('viDepuis').textContent = ''; $('viCorps').innerHTML = '<p class="msg">' + (['PGRST202', '42883'].includes(r.error.code) ? 'Le compteur de visites n’est pas encore installé dans la base (fichier base/visites.sql).' : 'Visites illisibles : ' + esc(r.error.message)) + '</p>'; return; }
  V = r.data;
  // Liaison à part : si ce compteur manque dans la base, les logs restent en direct.
  if (minuterie && !canalV && sb().channel) canalV = sb().channel('visites-direction').on('postgres_changes', { event: '*', schema: 'public', table: 'visites' }, () => { clearTimeout(visites.t); visites.t = setTimeout(visites, 400); }).subscribe();
  $('viDepuis').textContent = V.depuis ? 'Comptées depuis le ' + dfr(V.depuis) + '.' : 'Aucune visite comptée pour l’instant.';
  const ouvert = $('viCorps').querySelector('details[open]');
  $('viCorps').innerHTML = '<div class="kpis">' + [[nb(V.maintenant), 'Sur le site depuis 5 min'], [nb(V.aujourdhui), 'Visiteurs aujourd’hui'], [nb(V.visites), 'Visites sur la période'], [nb(V.pages), 'Pages ouvertes'], [V.visites ? Math.round(100 * V.mobiles / V.visites) + ' %' : '—', 'Sur téléphone']].map(k => '<div class="kpi"><strong>' + k[0] + '</strong><span>' + k[1] + '</span></div>').join('') + '</div><h3 class="lg-h">Visiteurs par jour</h3><div class="lg-graphe" id="viGraphe"></div><details' + (ouvert ? ' open' : '') + '><summary class="muted">Voir les chiffres par jour</summary><div class="tw" id="viJours"></div></details><h3 class="lg-h">D’où ils viennent</h3><div class="tw">' + (V.sources.length ? '<table><thead><tr><th>Origine</th><th class="num">Visites</th></tr></thead><tbody>' + V.sources.map(s => '<tr><td>' + esc(s.source || 'Accès direct ou origine inconnue') + '</td><td class="num">' + nb(s.n) + '</td></tr>').join('') + '</tbody></table>' : '<p class="muted" style="margin:0">Aucune visite sur la période.</p>') + '</div>';
  graphe($('viGraphe'), $('viJours'), V.jours.map(j => ({ jour: j.jour, n: j.n })), 'visiteur', 'Visiteurs');
}

// ---------- temps réel : la base prévient, et une relecture régulière prend le relais si la liaison est coupée ----------
function demarrer() {
  if (minuterie || !G() || !G().isAdmin()) return;
  let tour = 0;
  // Liaison directe : une relecture par minute suffit, pour les tailles et les lignes manquées pendant une coupure.
  minuterie = setInterval(() => { if (!direct || ++tour % 6 === 0) charger(); }, CADENCE);
  if (sb().channel) {
    const signal = () => { clearTimeout(signal.t); signal.t = setTimeout(charger, 400); };
    canal = sb().channel('logs-direction');
    ['journal_actions', 'connexions', 'journal_erreurs'].forEach(table => canal.on('postgres_changes', { event: '*', schema: 'public', table }, signal));
    const c = canal; c.subscribe(s => { if (c !== canal) return; const avant = direct; direct = s === 'SUBSCRIBED'; if (direct !== avant) charger(); });
  }
  charger();
}
function arreter() { clearInterval(minuterie); minuterie = null; direct = false; const c = canal; canal = null; if (c) sb().removeChannel(c); if (canalV) { sb().removeChannel(canalV); canalV = null; } }
function suivre() { if (G() && visible('logs') && !document.hidden && !$('panel-dossiers').classList.contains('hide')) { if (minuterie) charger(); else demarrer(); } else if (minuterie) arreter(); }

// ---------- affichage ----------
function rendre() {
  const total = M.jours.reduce((s, j) => s + j.actions, 0), S = k => M.membres.reduce((s, m) => s + +m[k], 0);
  const recents = M.membres.filter(m => Date.now() - new Date(m.dernier) < 15 * 60000);
  $('lgKpi').innerHTML = [[nb(recents.length), 'Membres actifs depuis 15 min'], [nb(total), 'Actions'], [nb(S('connexions')), 'Connexions'], [nb(M.echecs), 'Mots de passe erronés'], [nb(M.erreurs), 'Erreurs techniques'], [taille(+M.taille_base), 'Taille de la base'], [taille(+M.taille_fichiers), nb(M.fichiers) + ' fichier' + (M.fichiers > 1 ? 's' : '') + ' déposé' + (M.fichiers > 1 ? 's' : '')]].map(k => '<div class="kpi"><strong>' + k[0] + '</strong><span>' + k[1] + '</span></div>').join('');
  $('lgDepuis').textContent = M.depuis ? 'Actions suivies depuis le ' + dfr(M.depuis) + '.' : 'Aucune action enregistrée pour l’instant : le suivi commence à l’installation du journal.';
  graphe($('lgGraphe'), $('lgJours'), M.jours.map(j => ({ jour: j.jour, n: j.actions })), 'action', 'Actions');
  const ms = M.membres.slice().sort((a, b) => b.actions - a.actions || new Date(b.dernier) - new Date(a.dernier));
  $('lgMembres').innerHTML = ms.length ? '<table class="stack re-t"><thead><tr><th>Membre</th><th class="num">Actions</th><th class="num">Connexions</th><th class="num">Erreurs</th><th>Dernière activité</th></tr></thead><tbody>' + ms.map(m => '<tr><td><strong>' + esc(nom(m.user_id)) + '</strong></td><td class="num" data-l="Actions">' + nb(m.actions) + '</td><td class="num" data-l="Connexions">' + nb(m.connexions) + '</td><td class="num" data-l="Erreurs">' + nb(m.erreurs) + '</td><td>' + heure(m.dernier) + '</td></tr>').join('') + '</tbody></table>' : '<p class="muted" style="margin:0">Aucune activité sur la période.</p>';
  const sel = $('lgQui'), v = sel.value, h = '<option value="">Tous</option>' + G().team.map(p => '<option value="' + esc(p.id) + '">' + esc(p.nom) + '</option>').join('');
  if (sel.dataset.h !== h) { sel.innerHTML = h; sel.dataset.h = h; sel.value = v; }
  liste();
}

function graphe(el, tableau, J, unite, titre) {
  const max = Math.max(1, ...J.map(j => j.n)), W = 720, H = 170, B = 22, HAUT = 18, pas = W / J.length, l = Math.min(24, Math.max(2, pas - 2)), y = v => (H - B) - v / max * (H - B - HAUT);
  const barre = (j, i) => { const x = i * pas + (pas - l) / 2, t = y(j.n), r = Math.min(4, l / 2, H - B - t); return j.n ? '<path d="M' + x + ' ' + (H - B) + 'V' + (t + r) + 'q0 ' + -r + ' ' + r + ' ' + -r + 'h' + (l - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + (H - B) + 'z"/>' : ''; };
  const pasDate = Math.ceil(J.length / 7), pic = J.findIndex(j => j.n === max), jj = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + titre + ' par jour, au plus ' + max + '. Détail dans le tableau ci-dessous."><line x1="0" x2="' + W + '" y1="' + (H - B) + '" y2="' + (H - B) + '"/>'
    + J.map((j, i) => '<g class="lg-j" data-i="' + i + '"><rect x="' + i * pas + '" y="0" width="' + pas + '" height="' + (H - B) + '"/>' + barre(j, i) + '</g>').join('')
    + (pic >= 0 ? '<text x="' + Math.min(W - 12, Math.max(12, (pic + .5) * pas)) + '" y="' + (y(max) - 5) + '" text-anchor="middle">' + nb(max) + '</text>' : '')
    + J.map((j, i) => (J.length - 1 - i) % pasDate ? '' : '<text x="' + Math.min(W - 16, Math.max(16, (i + .5) * pas)) + '" y="' + (H - 5) + '" text-anchor="middle">' + jj(j.jour) + '</text>').join('') + '</svg><div class="lg-bulle hide"></div>';
  const bulle = el.querySelector('.lg-bulle');
  el.querySelectorAll('.lg-j').forEach(g => {
    g.addEventListener('pointerenter', () => { const i = +g.dataset.i; bulle.innerHTML = '<strong>' + nb(J[i].n) + '</strong> ' + unite + (J[i].n > 1 ? 's' : '') + ', ' + dfr(J[i].jour); bulle.style.left = Math.min(76, Math.max(24, (i + .5) / J.length * 100)) + '%'; bulle.classList.remove('hide'); });
    g.addEventListener('pointerleave', () => bulle.classList.add('hide'));
  });
  tableau.innerHTML = '<table><thead><tr><th>Jour</th><th class="num">' + titre + '</th></tr></thead><tbody>' + J.slice().reverse().map(j => '<tr><td>' + dfr(j.jour) + '</td><td class="num">' + nb(j.n) + '</td></tr>').join('') + '</tbody></table>';
}

function decrire({ type, x }) {
  if (type === 'action') return { qui: nom(x.user_id), pill: ACTIONS[x.action], texte: (OBJETS[x.objet] || x.objet) + ' ' + (x.objet === 'profils' ? nom(x.ligne) : x.objet === 'couts_horaires' || x.objet === 'equipe_fiches' ? 'de ' + nom(x.ligne) : x.repere || 'n° ' + x.ligne), detail: x.champs.length ? 'Champs : ' + x.champs.join(', ').replace(/_/g, ' ') : '' };
  if (type === 'connexion') return { qui: x.user_id ? nom(x.user_id) : x.email || '—', pill: CONNEXIONS[x.evenement] || [x.evenement, 'na'], texte: x.appareil, detail: x.ip ? 'IP ' + x.ip : '' };
  return { qui: nom(x.user_id), pill: ['Erreur' + (x.nb > 1 ? ' × ' + x.nb : ''), 'ko'], texte: x.message, detail: [x.source, x.page, x.appareil].filter(Boolean).join(' · ') };
}
function liste() {
  const ty = $('lgType').value, qui = $('lgQui').value, q = $('lgQ').value.trim().toLowerCase(), anciennes = vus;
  const rows = lignes.map(l => ({ l, d: decrire(l) })).filter(({ l, d }) => (!ty || l.type === ty) && (!qui || l.x.user_id === qui) && (!q || [d.qui, d.pill[0], d.texte, d.detail].join(' ').toLowerCase().includes(q)));
  $('lgListe').innerHTML = rows.length ? '<table class="stack"><thead><tr><th>Date et heure</th><th>Qui</th><th>Événement</th><th>Détail</th></tr></thead><tbody>' + rows.map(({ l, d }) => {
    const aff = l.x.dossier_id && G().dossiers.some(k => k.id === l.x.dossier_id);
    return '<tr' + (anciennes && !anciennes.has(l.cle) ? ' class="lg-neuf"' : '') + '><td>' + heure(l.t) + '</td><td>' + esc(d.qui) + '</td><td><span class="pill ' + d.pill[1] + '">' + esc(d.pill[0]) + '</span></td><td>' + esc(d.texte) + (d.detail ? '<br><span class="muted">' + esc(d.detail) + '</span>' : '') + (aff ? '<br><button type="button" class="btn small sec" data-aff="' + l.x.dossier_id + '">Ouvrir l’affaire</button>' : '') + '</td></tr>';
  }).join('') + '</tbody></table>' : '<p class="muted">Aucun événement ne correspond.</p>';
  vus = new Set(lignes.map(l => l.cle));
}

$('lgListe').addEventListener('click', e => { const b = e.target.closest('[data-aff]'); if (b) G().openDossier(+b.dataset.aff); });
$('lgPer').addEventListener('change', charger);
['lgType', 'lgQui'].forEach(id => $(id).addEventListener('change', () => M && liste()));
$('lgQ').addEventListener('input', () => M && liste());
$('lgPlus').addEventListener('click', () => { nbLots++; vus = null; charger(); });
document.querySelectorAll('.subtabs button[data-grp=gest], #familles button').forEach(b => b.addEventListener('click', () => setTimeout(() => { if (!visible('logs')) arreter(); }, 0)));
document.addEventListener('visibilitychange', suivre);
addEventListener('hashchange', () => setTimeout(suivre, 0));
aLOuverture('logs', suivre);
