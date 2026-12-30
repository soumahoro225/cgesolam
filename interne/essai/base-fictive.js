/* CGE SOLAM · mode essai
   Remplace la base Supabase par des données inventées, gardées dans ce navigateur, tant que config.js ne contient pas d'adresse de base.
   Les numéros, totaux et droits sont des versions simplifiées des règles de la vraie base : ce fichier sert à essayer l'écran, pas à garantir les accès. */
(function () {
  'use strict';
  if (window.CGE_CONFIG.base.url) return;

  var CLE = 'cge_essai_6', SESSION = 'cge_essai_compte', $ = function (id) { return document.getElementById(id); };
  var COMPTOIR = ['locations', 'location_lignes', 'impressions', 'impression_lignes', 'tarifs_impression'];
  var FACTURATION = ['devis', 'devis_lignes', 'factures', 'facture_lignes', 'paiements', 'relances', 'achats', 'achat_paiements', 'fournisseurs', 'categories_achat', 'comptes', 'ecritures', 'ecriture_lignes', 'opportunites', 'opportunite_pieces', 'offre_bibliotheque'];
  var ADMIN_SEUL = ['suivi_liens', 'suivi_documents', 'journal_actions', 'journal_erreurs', 'materiel', 'profils', 'parametres', 'procedure_modeles', 'alertes', 'absences', 'dossiers', 'clients', 'intervention_materiel', 'tarifs_impression', 'categories_achat', 'comptes', 'couts_horaires', 'equipe_fiches', 'equipe_membres'];
  var CLES = { parametres: ['cle'], tarifs_impression: ['format', 'couleur', 'support'], couts_horaires: ['agent_id'], equipe_fiches: ['agent_id'], equipe_membres: ['agent_id'] };
  var fichiers = {}, B = null, compte = null;

  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function jour(n) { var d = new Date(); d.setDate(d.getDate() + n); return iso(d); }
  function heure(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.toISOString(); }
  function copie(x) { return JSON.parse(JSON.stringify(x)); }
  function garder() { try { localStorage.setItem(CLE, JSON.stringify(B)); } catch (e) { /* navigation privée : l'essai reste en mémoire */ } }
  function trouver(t, id) { return B[t].filter(function (x) { return x.id === id; })[0]; }
  function suivant(t) { return B[t].reduce(function (m, x) { return Math.max(m, +x.id || 0); }, 0) + 1; }
  function non(m) { throw new Error(m); }
  function estAdmin() { return compte && compte.role === 'admin'; }
  function reference(date) {
    var an = date.slice(0, 4), n = B.dossiers.filter(function (d) { return d.numero && d.numero.split('/')[2] === an; }).length + 1;
    return String(n).padStart(3, '0') + '/' + date.slice(5, 7) + '/' + an + '/CGE';
  }
  function numero(t, prefixe) {
    var an = jour(0).slice(0, 4), p = prefixe + '-' + an + '-';
    return p + String(B[t].filter(function (x) { return (x.numero || '').indexOf(p) === 0; }).length + 1).padStart(3, '0');
  }

  // ---------- valeurs par défaut et règles, table par table ----------
  function uuid() { return { id: crypto.randomUUID() }; }
  function codeVerification() { var a = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', c = ''; crypto.getRandomValues(new Uint8Array(8)).forEach(function (n) { c += a[n % 32]; }); return c.slice(0, 4) + '-' + c.slice(4); }
  var DEFAUT = {
    dt_registre: function () { return { numero: 'DT-' + jour(0).slice(0, 4) + '-' + String(suivant('dt_registre')).padStart(4, '0'), code: codeVerification(), genere_le: heure(0), genere_par: compte.id, annule_le: null, motif_annulation: null, nb_verifications: 0 }; },
    suivi_liens: function () { return { empreinte: null, expire_le: null, message: '', montrer_demarches: false, nb_visites: 0, derniere_visite: null }; },
    ecad_localites: uuid,
    equipe_membres: function () { return { agent_id: crypto.randomUUID(), poste: null, date_entree: null, photo: null, cv: null, cv_nom: null, a_verifier: null }; },
    ecad_couches: uuid,
    donnees_experts: function () { return { id: crypto.randomUUID(), depose_par: compte.id, depose_le: heure(0), nb_telechargements: 0 }; },
    clients: function () { return { numero: 'CL-' + String(suivant('clients')).padStart(4, '0'), type: 'particulier', contact: '', telephone: '', email: '', adresse: '', commune: '', notes: '' }; },
    dossiers: function () { return { numero: null, statut: 'demande', prestation: 'autre', objet: '', client_nom: '', client_tel: '', client_email: '', commune: '', quartier: '', localisation: '', adresse_site: '', mots_cles: '', priorite: 'normale', notes: '', bc_numero: '', bc_date: null, bc_montant: null, date_prevue: null, technicien_id: null }; },
    taches: function () { return { fait: false, ordre: 0 }; },
    journal: function () { return { auteur: compte && compte.id }; },
    interventions: function () { return { statut: 'prevue', lieu: 'terrain', adresse: '', consignes: '', compte_rendu: '' }; },
    materiel: function (v) { var p = { gnss: 'GNSS', station_totale: 'ST', niveau: 'NIV', drone: 'DRO', scanner: 'SCA', vehicule: 'VEH', informatique: 'INF', accessoire: 'ACC' }[v.categorie] || 'MAT'; return { code: p + '-' + String(B.materiel.filter(function (m) { return m.code.indexOf(p + '-') === 0; }).length + 1).padStart(2, '0'), etat: 'disponible', notes: '', louable: false, tarif_jour: null, caution: null }; },
    absences: function () { return { notes: '' }; },
    documents: function (v) { return { sequence: B.documents.filter(function (d) { return d.dossier_id === v.dossier_id; }).reduce(function (m, d) { return Math.max(m, d.sequence); }, 0) + 1, version: 0, verrouille: false, etat: 'projet', archive_le: null, mots_cles: '', modifie_le: heure(0) }; },
    document_versions: function (v) { return { version: trouver('documents', v.document_id).version + 1, commentaire: '', texte: '' }; },
    devis: function () { return { numero: numero('devis', 'DEV'), statut: 'brouillon', date_devis: jour(0), validite_jours: 30, tva_taux: 18, remise: 0, total_ht: 0, total_tva: 0, total_ttc: 0, notes: '', objet: '', dossier_id: null }; },
    factures: function () { return { numero: null, type: 'facture', statut: 'brouillon', date_facture: null, echeance: null, tva_taux: 18, remise: 0, total_ht: 0, total_tva: 0, total_ttc: 0, paye: 0, notes: '', objet: '', dossier_id: null, devis_id: null }; },
    paiements: function () { return { reference: '', date_paiement: jour(0) }; },
    relances: function () { return { notes: '' }; },
    procedures: function () { return { statut: 'en_cours', date_debut: jour(0), date_fin: null, administration: '', numero_depot: '', notes: '', derniere_relance: null }; },
    procedure_modeles: function () { return { actif: true, administration: '', etapes: [], pieces: [] }; },
    procedure_etapes: function () { return { date_debut: null, date_faite: null, reference: '', bloque: false, notes: '', delai_jours: 0 }; },
    procedure_pieces: function () { return { recue: false, date_recue: null }; },
    locations: function () { return { numero: numero('locations', 'LOC'), piece_identite: '', remise: 0, supplement: 0, paye: 0, caution_montant: 0, caution_statut: 'aucune', mode_paiement: '', retour_reel: null, etat_retour: '', notes: '' }; },
    impressions: function () { return { numero: numero('impressions', 'IMP'), client_id: null, client_nom: '', client_tel: '', paye: 0, mode_paiement: '', statut: 'a_faire', notes: '' }; },
    fournisseurs: function () { return { numero: 'FO-' + String(suivant('fournisseurs')).padStart(4, '0'), contact: '', telephone: '', email: '', adresse: '', ncc: '', categorie: null, notes: '' }; },
    achats: function (v) { return { numero: numero('achats', 'ACH'), statut: 'a_payer', paye: 0, total_ttc: v.total_ht + v.total_tva, ref_fournisseur: '', objet: '', notes: '', dossier_id: null, justificatif: null, justificatif_nom: '' }; },
    achat_paiements: function () { return { date_paiement: jour(0), reference: '' }; },
    opportunites: function () { return { numero: 'OPP-' + String(suivant('opportunites')).padStart(4, '0'), type: 'appel_offres', statut: 'a_etudier', client_id: null, contact: '', telephone: '', email: '', commune: '', reference: '', source: '', lieu_depot: '', echeance: null, heure_limite: null, montant: null, responsable_id: null, date_resultat: null, attributaire: '', montant_attribue: null, motif: '', offre: null, dossier_id: null, notes: '' }; },
    opportunite_pieces: function () { return { ordre: 0, prete: false, prete_le: null }; },
    pointages: function () { return { statut: 'brouillon', remarque_agent: '', remarque_admin: '', soumis_le: null, valide_le: null }; }
  };
  function totaux(t, tl, fk, id) {
    var f = trouver(t, id); if (!f) return;
    var ht = B[tl].filter(function (l) { return l[fk] === id; }).reduce(function (s, l) { return s + Math.round(l.quantite * l.prix_unitaire); }, 0) - (+f.remise || 0);
    f.total_ht = ht; f.total_tva = Math.round(ht * (+f.tva_taux || 0) / 100); f.total_ttc = f.total_ht + f.total_tva;
  }
  // ---------- écritures comptables simplifiées ----------
  function reglage(cle) { return (B.parametres.filter(function (p) { return p.cle === cle; })[0] || {}).valeur || ''; }
  function tresorerie(mode) { return mode === 'especes' || !mode ? ['CA', reglage('cpt_caisse')] : mode === 'virement' || mode === 'cheque' ? ['BQ', reglage('cpt_banque')] : ['MM', reglage('cpt_mobile_money')]; }
  // lignes : [compte, montant au débit (négatif : au crédit), tiers]
  function ecrire(journal, date, piece, libelle, lignes) {
    lignes = lignes.filter(function (l) { return l[1]; }); if (!lignes.length) return;
    var e = { id: suivant('ecritures'), numero: numeroEcriture(journal, date), journal: journal, date_ecriture: date, piece: piece, libelle: libelle, cree_le: heure(0) };
    B.ecritures.push(e);
    lignes.forEach(function (l) { B.ecriture_lignes.push({ id: suivant('ecriture_lignes'), ecriture_id: e.id, compte: l[0], debit: Math.max(l[1], 0), credit: Math.max(-l[1], 0), tiers: l[2] || '', libelle: l[3] || '' }); });
  }
  function numeroEcriture(journal, date) { var p = journal + '-' + date.slice(0, 4) + '-'; return p + String(B.ecritures.filter(function (e) { return e.numero.indexOf(p) === 0; }).length + 1).padStart(4, '0'); }
  function nomClient(id) { return (trouver('clients', id) || {}).nom || ''; }
  function comptoir(v, avant, compte, libelle) {
    var m = v.paye - (avant ? avant.paye : 0); if (!m) return;
    var tr = tresorerie(v.mode_paiement), tva = reglage('compta_tva_comptoir') === 'non' ? 0 : m - Math.round(m / (1 + (+reglage('tva_taux') || 0) / 100));
    ecrire('VC', jour(0), v.numero, libelle + ' ' + v.numero, [[tr[1], m], [reglage(compte), tva - m], [reglage('cpt_tva_collectee'), -tva]]);
  }
  function ecrituresDe(t, v, avant) {
    var tr;
    if (t === 'factures' && avant && avant.statut === 'brouillon' && v.statut === 'emise') {
      var s = v.type === 'avoir' ? -1 : 1;
      ecrire('VT', v.date_facture, v.numero, (s < 0 ? 'Avoir ' : 'Facture ') + v.numero, [[reglage('cpt_clients'), s * v.total_ttc, nomClient(v.client_id)], [reglage('cpt_ventes'), -s * v.total_ht], [reglage('cpt_tva_collectee'), -s * v.total_tva]]);
    }
    if (t === 'paiements') { var f = trouver('factures', v.facture_id); tr = tresorerie(v.mode); ecrire(tr[0], v.date_paiement, v.reference || f.numero, 'Encaissement ' + f.numero, [[tr[1], v.montant], [reglage('cpt_clients'), -v.montant, nomClient(f.client_id)]]); }
    if (t === 'locations') comptoir(v, avant, 'cpt_ventes_location', 'Location');
    if (t === 'impressions') comptoir(v, avant, 'cpt_ventes_impression', 'Impressions');
    if (t === 'achats' && (!avant || (v.statut === 'annule' && avant.statut !== 'annule'))) {
      var c = B.categories_achat.filter(function (x) { return x.code === v.categorie; })[0], q = avant ? -1 : 1, ded = v.tva_deductible ? v.total_tva : 0;
      ecrire('AC', avant ? jour(0) : v.date_achat, v.numero, (avant ? 'Annulation achat ' : 'Achat ') + v.numero, [[c.compte, q * (v.total_ttc - ded)], [reglage(c.immobilisation ? 'cpt_tva_deductible_immo' : 'cpt_tva_deductible'), q * ded], [reglage('cpt_fournisseurs'), -q * v.total_ttc, trouver('fournisseurs', v.fournisseur_id).nom]]);
    }
    if (t === 'achat_paiements') { var a = trouver('achats', v.achat_id); tr = tresorerie(v.mode); ecrire(tr[0], v.date_paiement, v.reference || a.numero, 'Règlement ' + a.numero, [[reglage('cpt_fournisseurs'), v.montant, trouver('fournisseurs', a.fournisseur_id).nom], [tr[1], -v.montant]]); }
  }
  function verifier(t, v, avant) {
    if (t === 'location_lignes') {
      var lo = trouver('locations', v.location_id), ap = trouver('materiel', v.materiel_id);
      if (ap.etat !== 'disponible') non(ap.code + ' n’est pas disponible.');
      if (B.location_lignes.some(function (l) { var o = trouver('locations', l.location_id); return l.materiel_id === ap.id && o.id !== lo.id && (o.statut === 'reservee' || o.statut === 'en_cours') && o.date_sortie <= lo.retour_prevu && o.retour_prevu >= lo.date_sortie; })) non(ap.code + ' est déjà loué sur cette période.');
      if (B.intervention_materiel.some(function (a) { var i = trouver('interventions', a.intervention_id); return a.materiel_id === ap.id && i && i.statut !== 'annulee' && i.jour >= lo.date_sortie && i.jour <= lo.retour_prevu; })) non(ap.code + ' est prévu sur une intervention.');
    }
    if (t === 'achat_paiements') { var ac = trouver('achats', v.achat_id); if (v.montant > ac.total_ttc - ac.paye) non('le montant dépasse le reste à payer.'); }
    if (t === 'comptes' && !avant && B.comptes.some(function (c) { return c.numero === v.numero; })) non('ce compte existe déjà.');
    if (t === 'categories_achat' && !B.comptes.some(function (c) { return c.numero === v.compte; })) non('compte inconnu.');
    if (t === 'dossiers' && v.bc_date && !v.numero) { v.numero = reference(v.bc_date); if (v.statut === 'demande') v.statut = 'preparation'; }
    if (t === 'dossiers' && v.numero && avant && avant.numero && v.bc_date !== avant.bc_date) non('la référence est réservée, la date du bon de commande ne change plus.');
    if (t === 'intervention_materiel') {
      var iv = trouver('interventions', v.intervention_id), m = trouver('materiel', v.materiel_id);
      if (m.etat !== 'disponible') non(m.code + ' n’est pas disponible.');
      if (B.intervention_materiel.some(function (a) { var o = trouver('interventions', a.intervention_id); return a.materiel_id === m.id && o && o.id !== iv.id && o.jour === iv.jour && o.statut !== 'annulee'; })) non(m.code + ' est déjà pris ce jour-là.');
      if (B.location_lignes.some(function (l) { var o = trouver('locations', l.location_id); return l.materiel_id === m.id && (o.statut === 'reservee' || o.statut === 'en_cours') && o.date_sortie <= iv.jour && o.retour_prevu >= iv.jour; })) non(m.code + ' est en location ce jour-là.');
    }
    if (t === 'document_versions' && trouver('documents', v.document_id).verrouille) non('document verrouillé.');
    if (t === 'factures' && avant) {
      if (avant.statut !== 'brouillon' && Object.keys(v).some(function (k) { return k !== 'statut' && JSON.stringify(v[k]) !== JSON.stringify(avant[k]); })) non('une facture émise ne se modifie pas : faites un avoir.');
      if (avant.statut === 'brouillon' && v.statut === 'emise') {
        v.numero = numero('factures', v.type === 'avoir' ? 'AV' : 'FA'); v.date_facture = jour(0);
        if (!v.echeance) v.echeance = jour(+(B.parametres.filter(function (p) { return p.cle === 'echeance_jours'; })[0] || {}).valeur || 30);
      }
    }
    if (t === 'facture_lignes' && trouver('factures', v.facture_id).statut !== 'brouillon') non('facture déjà émise.');
    if (t === 'paiements') { var f = trouver('factures', v.facture_id); if (v.montant > f.total_ttc - f.paye) non('le montant dépasse le reste à payer.'); }
    if (t === 'pointages' && avant && v.statut !== avant.statut) { if (v.statut === 'soumis') v.soumis_le = heure(0); if (v.statut === 'valide') { if (!estAdmin()) non('réservé à la direction.'); v.valide_le = heure(0); } }
    if (t === 'documents') v.modifie_le = heure(0);
    if (t === 'opportunites') v.date_resultat = ['gagne', 'perdu', 'abandonne'].indexOf(v.statut) >= 0 ? v.date_resultat || jour(0) : null;
    if (!estAdmin()) {
      if (t === 'documents' && avant && avant.verrouille && !v.verrouille) non('seule la direction déverrouille un document.');
      if (t === 'documents' && avant && v.etat === 'valide' && avant.etat !== 'valide') non('seule la direction valide un document.');
      if (t === 'interventions' && avant && avant.agent_id !== compte.id) non('cette intervention est attribuée à un autre agent.');
    }
  }
  function apres(t, v, avant) {
    if (t === 'achat_paiements') { var a = trouver('achats', v.achat_id); a.paye += v.montant; a.statut = a.paye >= a.total_ttc ? 'paye' : 'partiel'; }
    if (t === 'devis') totaux('devis', 'devis_lignes', 'devis_id', v.id);
    if (t === 'devis_lignes') totaux('devis', 'devis_lignes', 'devis_id', v.devis_id);
    if (t === 'factures' && v.statut === 'brouillon') totaux('factures', 'facture_lignes', 'facture_id', v.id);
    if (t === 'facture_lignes') totaux('factures', 'facture_lignes', 'facture_id', v.facture_id);
    if (t === 'paiements') { var f = trouver('factures', v.facture_id); f.paye += v.montant; f.statut = f.paye >= f.total_ttc ? 'payee' : 'partielle'; }
    if (t === 'document_versions') { var d = trouver('documents', v.document_id); d.version = v.version; d.verrouille = true; d.modifie_le = heure(0); if (v.version > 1) d.etat = 'nouvelle_version'; }
    ecrituresDe(t, v, avant);
  }
  var ENFANTS = { opportunites: [['opportunite_pieces', 'opportunite_id']], dossiers: [['suivi_liens', 'dossier_id'], ['taches', 'dossier_id'], ['journal', 'dossier_id'], ['interventions', 'dossier_id'], ['documents', 'dossier_id'], ['procedures', 'dossier_id']], interventions: [['intervention_materiel', 'intervention_id']], documents: [['suivi_documents', 'document_id'], ['document_versions', 'document_id']], devis: [['devis_lignes', 'devis_id']], factures: [['facture_lignes', 'facture_id']], procedures: [['procedure_etapes', 'procedure_id'], ['procedure_pieces', 'procedure_id']], pointages: [['pointage_temps', 'pointage_id'], ['pointage_depenses', 'pointage_id']] };
  function effacer(t, id) {
    if (t === 'dossiers' && B.factures.some(function (f) { return f.dossier_id === id; })) non('cette affaire a des factures.');
    if (t === 'factures' && trouver(t, id).statut !== 'brouillon') non('une facture émise ne se supprime pas.');
    (ENFANTS[t] || []).forEach(function (e) { B[e[0]].filter(function (x) { return x[e[1]] === id; }).forEach(function (x) { effacer(e[0], x.id); }); });
    var x = trouver(t, id); journaliser(t, 'suppression', x);
    B[t] = B[t].filter(function (y) { return y.id !== id; });
    if (t === 'devis_lignes') totaux('devis', t, 'devis_id', x.devis_id);
    if (t === 'facture_lignes') totaux('factures', t, 'facture_id', x.facture_id);
  }

  // ---------- ce que voit un technicien ----------
  function visible(t) {
    var rows = B[t] || [];
    if (t === 'profiles') return B.profils.map(function (p) { return { id: p.id, email: p.email, full_name: p.nom, role: p.role === 'admin' ? 'administrateur' : 'technicien', active: p.actif !== false, created_at: heure(0) }; }).filter(function (p) { return estAdmin() || (compte && p.id === compte.id); });
    if (estAdmin()) return rows;
    var moi = compte ? compte.id : '', aff = {};
    B.dossiers.forEach(function (d) { if (d.technicien_id === moi) aff[d.id] = 1; });
    B.interventions.forEach(function (i) { if (i.agent_id === moi) aff[i.dossier_id] = 1; });
    var par = function (cle, dans) { return rows.filter(function (x) { return dans[x[cle]]; }); };
    var ids = function (table) { var o = {}; visible(table).forEach(function (x) { o[x.id] = 1; }); return o; };
    if (t === 'dossiers') return rows.filter(function (d) { return aff[d.id]; });
    if (['taches', 'journal', 'interventions', 'procedures'].indexOf(t) >= 0) return par('dossier_id', aff);
    if (t === 'documents') return par('dossier_id', aff).filter(function (d) { return !d.archive_le || compte.acces_archives; });
    if (t === 'document_versions') return par('document_id', ids('documents'));
    if (t === 'procedure_etapes' || t === 'procedure_pieces') return par('procedure_id', ids('procedures'));
    if (t === 'clients') { if (compte && (compte.acces_comptoir || compte.acces_facturation)) return rows; var c = {}; visible('dossiers').forEach(function (d) { c[d.client_id] = 1; }); return rows.filter(function (x) { return c[x.id]; }); }
    if (t === 'pointages') return rows.filter(function (p) { return p.agent_id === moi; });
    if (t === 'pointage_temps' || t === 'pointage_depenses') return par('pointage_id', ids('pointages'));
    if (FACTURATION.indexOf(t) >= 0) return compte && compte.acces_facturation ? rows : [];
    if (COMPTOIR.indexOf(t) >= 0) return compte && compte.acces_comptoir ? rows : [];
    if (['journal_actions', 'journal_erreurs', 'connexions', 'alertes', 'couts_horaires', 'equipe_fiches', 'equipe_membres', 'suivi_liens', 'suivi_documents'].indexOf(t) >= 0) return [];
    return rows;
  }

  // ---------- requêtes, avec la même écriture que supabase-js ----------
  function Requete(t) { this.t = t; this.op = 'select'; this.f = []; this.tri = []; }
  var R = Requete.prototype;
  R.select = function () { return this; };
  R.insert = function (v) { this.op = 'insert'; this.v = v; return this; };
  R.update = function (v) { this.op = 'update'; this.v = v; return this; };
  R.upsert = function (v) { this.op = 'upsert'; this.v = v; return this; };
  R.delete = function () { this.op = 'delete'; return this; };
  R.eq = function (k, v) { this.f.push(function (x) { return x[k] === v; }); return this; };
  R.in = function (k, v) { this.f.push(function (x) { return v.indexOf(x[k]) >= 0; }); return this; };
  R.gte = function (k, v) { this.f.push(function (x) { return x[k] >= v; }); return this; };
  R.lte = function (k, v) { this.f.push(function (x) { return x[k] <= v; }); return this; };
  R.order = function (k, o) { this.tri.push([k, o && o.ascending === false ? -1 : 1]); return this; };
  R.limit = function (n) { this.de = 0; this.a = n; return this; };
  R.range = function (a, b) { this.de = a; this.a = b + 1; return this; };
  R.is = R.eq;
  R.returns = function () { return this; };
  R.single = function () { this.un = true; return this; };
  R.maybeSingle = function () { this.un = this.peut = true; return this; };
  R.then = function (ok, ko) { var q = this; return new Promise(function (r) { setTimeout(function () { r(q.executer()); }, 0); }).then(ok, ko); };
  R.executer = function () {
    var t = this.t, f = this.f, sauvegarde = copie(B), res;
    try {
      if (!B[t]) non('table inconnue dans l’essai : ' + t);
      var choisis = visible(t).filter(function (x) { return f.every(function (g) { return g(x); }); });
      if (this.op !== 'select') {
        if (!compte) non('connectez-vous.');
        if (!estAdmin() && (compte.lecture_seule || (FACTURATION.indexOf(t) >= 0 && !compte.acces_facturation) || (COMPTOIR.indexOf(t) >= 0 && !compte.acces_comptoir) || (ADMIN_SEUL.indexOf(t) >= 0 && !(t === 'clients' && (compte.acces_comptoir || compte.acces_facturation)) && !(t === 'dossiers' && this.op === 'update' && choisis.every(function (d) { return d.technicien_id === compte.id; }))))) non('réservé à la direction.');
      }
      if (this.op === 'select') {
        this.tri.slice().reverse().forEach(function (c) { choisis = choisis.slice().sort(function (a, b) { var x = a[c[0]], y = b[c[0]]; return (x === y ? 0 : x == null ? 1 : y == null ? -1 : typeof x === 'string' ? x.localeCompare(y) : x < y ? -1 : 1) * c[1]; }); });
        res = this.a == null ? choisis : choisis.slice(this.de, this.a);
      } else if (this.op === 'insert') {
        res = [].concat(this.v).map(function (v) {
          var x = Object.assign({ id: suivant(t), cree_le: heure(0), cree_par: compte.id }, DEFAUT[t] ? DEFAUT[t](v) : {}, copie(v));
          verifier(t, x, null); B[t].push(x); apres(t, x); journaliser(t, 'ajout', x); return x;
        });
      } else if (this.op === 'update') {
        var neuf = this.v;
        res = choisis.map(function (x) { var v = Object.assign(copie(x), copie(neuf)), avant = copie(x); verifier(t, v, x); Object.assign(x, v); apres(t, x, avant); var ch = Object.keys(neuf).filter(function (k) { return JSON.stringify(neuf[k]) !== JSON.stringify(avant[k]); }); if (ch.length) journaliser(t, 'modification', x, ch); return x; });
        if (!res.length) non('modification refusée.');
      } else if (this.op === 'upsert') {
        res = [].concat(this.v).map(function (v) { var x = B[t].filter(function (y) { return CLES[t].every(function (k) { return y[k] === v[k]; }); })[0]; if (x) Object.assign(x, v); else B[t].push(x = copie(v)); return x; });
      } else if (CLES[t]) { B[t] = B[t].filter(function (x) { return choisis.indexOf(x) < 0; }); res = [];
      } else { choisis.forEach(function (x) { effacer(t, x.id); }); res = []; }
      if (this.op !== 'select') garder();
      if (this.un) return res.length === 1 || (this.peut && !res.length) ? { data: res.length ? copie(res[0]) : null, error: null } : { data: null, error: { message: 'aucune ligne trouvée.' } };
      return { data: copie(res), error: null };
    } catch (e) { B = sauvegarde; return { data: null, error: { message: e.message } }; }
  };

  // ---------- carte foncière : lots fictifs, calculés en UTM 30N puis convertis en longitude et latitude ----------
  function versLonLat(x, y, zone) {
    var n = 1 / 298.257223563 / (2 - 1 / 298.257223563), a = 0.9996 * 6378137 / (1 + n) * (1 + n * n / 4), xi = y / a, eta = (x - 500000) / a, xp = xi, ep = eta, r = 180 / Math.PI;
    [n / 2 - 2 * n * n / 3, n * n / 48].forEach(function (b, i) { var j = 2 * (i + 1); xp -= b * Math.sin(j * xi) * Math.cosh(j * eta); ep -= b * Math.cos(j * xi) * Math.sinh(j * eta); });
    var chi = Math.asin(Math.sin(xp) / Math.cosh(ep)), lat = chi + (2 * n - 2 * n * n / 3) * Math.sin(2 * chi) + 7 * n * n / 3 * Math.sin(4 * chi);
    return [6 * zone - 183 + Math.atan2(Math.sinh(ep), Math.cos(xp)) * r, lat * r];
  }
  function rectangle(x, y, l, h) { return { type: 'Polygon', coordinates: [[[x, y], [x, y + h], [x + l, y + h], [x + l, y], [x, y]].map(function (p) { return versLonLat(p[0], p[1], 30); })] }; }
  function planFictif() {
    var lots = [], ilots = [];
    for (var i = 0; i < 3; i++) {
      var x0 = 404000 + i * 122, y0 = 592000;
      ilots.push({ geometry: rectangle(x0, y0, 110, 50), numero: String(i + 1), surface: 5500 });
      for (var k = 0; k < 10; k++) lots.push({ geometry: rectangle(x0 + (k % 5) * 22, y0 + (k < 5 ? 0 : 25), 22, 25), ilot: String(i + 1), lot: String(i * 10 + k + 1), surface: 550 });
    }
    return { lots: lots, ilots: ilots };
  }
  function anneau(g) { return g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0]; }
  function milieu(g) { var a = anneau(g).slice(0, -1); return a.reduce(function (s, p) { return [s[0] + p[0] / a.length, s[1] + p[1] / a.length]; }, [0, 0]); }
  function surface(g) { // en m², sur un plan tangent : suffisant pour un lot
    var a = anneau(g), k = 111195, c = Math.cos(a[0][1] * Math.PI / 180), s = 0;
    for (var i = 0; i + 1 < a.length; i++) s += (a[i][0] - a[0][0]) * (a[i + 1][1] - a[0][1]) - (a[i + 1][0] - a[0][0]) * (a[i][1] - a[0][1]);
    return Math.round(Math.abs(s) / 2 * k * k * c);
  }
  function geojson(objets, proprietes) { return JSON.stringify({ type: 'FeatureCollection', features: objets.map(function (o) { return { type: 'Feature', geometry: o.geometry, properties: proprietes(o) }; }) }); }
  function importer(t, p) {
    var utm = p.p_source_srid === 4326 ? 0 : p.p_source_srid - 32600, tourner = function (c) { return typeof c[0] === 'number' ? (utm ? versLonLat(c[0], c[1], utm) : c.slice(0, 2)) : c.map(tourner); };
    if (p.p_import_mode === 'replace') B[t] = [];
    p.p_feature_collection.features.forEach(function (f) {
      var g = { type: f.geometry.type, coordinates: tourner(f.geometry.coordinates) }, q = f.properties;
      B[t].push({ id: crypto.randomUUID(), import_id: p.p_import_id, geometry: g, reference: q.reference, ilot: q.ilot, numero: q.ilot, lot: q.lot, localite: q.locality, surface: q.area_m2 || surface(g), statut: { BORNEE: 'Bornée', VALIDEE: 'Validée' }[q.status] || 'En étude', occupation: q.land_use, operation: q.operation, approuve: q.approved });
    });
    garder(); return p.p_feature_collection.features.length;
  }
  function carteFonciere() {
    return {
      type: 'FeatureCollection',
      features: B.parcelles.map(function (l) { return { type: 'Feature', id: l.id, geometry: l.geometry, properties: { reference: l.reference, ilot: l.ilot, lot: l.lot, locality: l.localite, areaM2: l.surface, status: l.statut, landUse: l.occupation, operation: l.operation, approved: l.approuve, expertGeo: null, centroid: milieu(l.geometry) } }; }),
      ilots: B.ilots.map(function (l) { return { type: 'Feature', id: l.id, geometry: l.geometry, properties: { reference: l.reference, numero: l.numero, areaM2: l.surface } }; }),
      meta: { count: B.parcelles.length, ilotCount: B.ilots.length, crs: 'EPSG:4326' }
    };
  }
  var PLANS = {
    'essai/parcelles.geojson': function () { return geojson(planFictif().lots, function (l) { return { NUM: l.lot, ILOT: l.ilot, SURF_M2: l.surface, CONTROLE: l.lot === '7' ? 'PLUSIEURS_NUMEROS' : 'OK', REMARQUE: 'Lot fictif' }; }); },
    'essai/ilots.geojson': function () { return geojson(planFictif().ilots, function (l) { return { NUM: l.numero, SURF_M2: l.surface, REMARQUE: 'Îlot fictif' }; }); }
  };

  // ---------- journal des actions et métriques ----------
  var SUIVIES = ['absences', 'achat_paiements', 'achats', 'clients', 'couts_horaires', 'devis', 'documents', 'dossiers', 'dt_registre', 'factures', 'fournisseurs', 'impressions', 'interventions', 'locations', 'materiel', 'offre_bibliotheque', 'opportunites', 'paiements', 'parametres', 'pointages', 'procedures', 'profils', 'suivi_documents', 'suivi_liens'];
  function journaliser(t, action, x, champs) {
    if (SUIVIES.indexOf(t) < 0) return;
    B.journal_actions.push({ id: suivant('journal_actions'), le: heure(0), user_id: compte && compte.id, action: action, objet: t, ligne: String(x.id || x.cle || x.agent_id || ''), repere: x.numero || x.code || x.titre || x.cle || x.nom || '', dossier_id: t === 'dossiers' ? x.id : x.dossier_id || null, champs: champs || [] });
  }
  function metriques(n) {
    var d0 = jour(1 - n), depuis = function (x) { return (x.dernier_le || x.le).slice(0, 10) >= d0; }, A = B.journal_actions.filter(depuis), C = B.connexions.filter(depuis), E = B.journal_erreurs.filter(depuis), m = {}, jours = [];
    for (var i = 1 - n; i <= 0; i++) { var j = jour(i); jours.push({ jour: j, actions: A.filter(function (x) { return x.le.slice(0, 10) === j; }).length }); }
    [[A, 'actions'], [C, 'connexions'], [E, 'erreurs']].forEach(function (l) { l[0].forEach(function (x) { if (!x.user_id) return; var y = m[x.user_id] = m[x.user_id] || { user_id: x.user_id, actions: 0, connexions: 0, erreurs: 0, dernier: '' }, le = x.dernier_le || x.le; if (l[1] !== 'connexions' || x.evenement === 'connexion') y[l[1]] += x.nb || 1; if (le > y.dernier) y.dernier = le; }); });
    return { depuis: B.journal_actions.length ? B.journal_actions[0].le : null, jours: jours, membres: Object.keys(m).map(function (k) { return m[k]; }), echecs: C.filter(function (x) { return x.evenement === 'echec'; }).length, erreurs: E.reduce(function (s, x) { return s + x.nb; }, 0), taille_base: JSON.stringify(B).length, fichiers: B.document_versions.length, taille_fichiers: B.document_versions.reduce(function (s, v) { return s + (v.taille || 0); }, 0) };
  }

  // ---------- fonctions de la base ----------
  function rpc(nom, p) {
    var data = null;
    if (nom === 'noter_connexion' && compte) { B.connexions.push({ id: suivant('connexions'), user_id: compte.id, email: compte.email, evenement: p.p_evenement, appareil: p.p_appareil, ip: '', le: heure(0) }); garder(); }
    if (nom === 'noter_erreur' && compte) { B.journal_erreurs.push({ id: suivant('journal_erreurs'), le: heure(0), dernier_le: heure(0), user_id: compte.id, message: p.p_message, source: p.p_source, page: p.p_page, appareil: p.p_appareil, nb: 1 }); garder(); }
    if (nom === 'metriques') { if (!estAdmin()) return Promise.resolve({ data: null, error: { message: 'réservé à la direction.' } }); data = metriques(p.p_jours); }
    if (nom === 'visites_site') {
      if (!estAdmin()) return Promise.resolve({ data: null, error: { message: 'réservé à la direction.' } });
      var vj = []; for (var k = 1 - p.p_jours; k <= 0; k++) vj.push({ jour: jour(k), n: k < -40 ? 0 : 6 + (k * k * 7) % 11 }); // visites inventées
      var vt = vj.reduce(function (s, x) { return s + x.n; }, 0), vg = Math.round(vt * 0.5), vf = Math.round(vt * 0.2);
      data = { depuis: heure(-40), visites: vt, pages: Math.round(vt * 1.4), mobiles: Math.round(vt * 0.7), aujourdhui: vj[vj.length - 1].n, maintenant: 1, jours: vj, sources: [{ source: 'www.google.com', n: vg }, { source: '', n: vt - vg - vf }, { source: 'm.facebook.com', n: vf }] };
    }
    if (nom === 'mdp_expire') data = false;
    if (nom === 'ecad_symbologie' && compte) { trouver('ecad_couches', p.p_couche).symbologie = copie(p.p_style); garder(); }
    if (nom === 'parcelles_geojson' && compte) data = carteFonciere();
    if (nom === 'import_parcelles_geojson' && estAdmin()) data = importer('parcelles', p);
    if (nom === 'import_ilots_geojson' && estAdmin()) data = importer('ilots', p);
    if (nom === 'donnee_telechargee') { var plan = trouver('donnees_experts', p.p_id); if (plan) { plan.nb_telechargements++; garder(); } }
    if (nom === 'verifier_dt') {
      var c8 = p.p_code.toUpperCase().replace(/[^0-9A-Z]/g, ''), dt = B.dt_registre.filter(function (x) { return x.code.replace('-', '') === c8; })[0];
      if (dt) { dt.nb_verifications++; garder(); data = [Object.assign({}, dt, { annule: !!dt.annule_le, demandeurs: undefined })]; } else data = [];
    }
    if (nom === 'suivi_creer' || nom === 'suivi_fermer') {
      if (!estAdmin()) return Promise.resolve({ data: null, error: { message: 'réservé à la direction.' } });
      var ls = B.suivi_liens.filter(function (x) { return x.dossier_id === p.p_dossier; })[0];
      if (!ls) B.suivi_liens.push(ls = Object.assign({ id: suivant('suivi_liens'), dossier_id: p.p_dossier }, DEFAUT.suivi_liens()));
      // L'essai garde le code tel quel ; la vraie base n'en garde que l'empreinte.
      data = nom === 'suivi_creer' ? (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, '') : null;
      Object.assign(ls, { empreinte: data, expire_le: data && jour(p.p_jours), nb_visites: 0, derniere_visite: null }); garder();
    }
    if (nom === 'saisir_ecriture') {
      var inconnu = p.p_lignes.filter(function (l) { return !B.comptes.some(function (c) { return c.numero === l.compte; }); })[0];
      if (!compte || !(estAdmin() || compte.acces_facturation)) return Promise.resolve({ data: null, error: { message: 'réservé à la facturation.' } });
      if (inconnu) return Promise.resolve({ data: null, error: { message: 'le compte ' + inconnu.compte + ' n’existe pas au plan comptable.' } });
      ecrire('OD', p.p_date, p.p_piece, p.p_libelle, p.p_lignes.map(function (l) { return [l.compte, l.debit - l.credit, '', l.libelle]; })); garder();
    }
    if (nom === 'recherche_documents') {
      var q = p.q.toLowerCase(); data = [];
      visible('documents').forEach(function (d) {
        var v = B.document_versions.filter(function (x) { return x.document_id === d.id && x.version === d.version; })[0], i = v ? v.texte.toLowerCase().indexOf(q) : -1;
        if (i >= 0) data.push({ document_id: d.id, rang: 1, extrait: v.texte.slice(Math.max(0, i - 40), i) + '«' + v.texte.substr(i, q.length) + '»' + v.texte.substr(i + q.length, 60) });
      });
    }
    return Promise.resolve({ data: data, error: null });
  }
  // Même réponse que base/suivi.sql : ce que voit le client avec son lien.
  function suivi(b) {
    // L'espace interne a pu changer dans un autre onglet : repartir de ce qui est enregistré, pour ne pas l'écraser en comptant la visite.
    try { var frais = JSON.parse(localStorage.getItem(CLE)); if (frais && frais.suivi_liens) B = frais; } catch (e) { /* mémoire seule */ }
    var l = B.suivi_liens.filter(function (x) { return b.jeton && x.empreinte === b.jeton && x.expire_le >= jour(0); })[0], d = l && trouver('dossiers', l.dossier_id);
    if (!d) return Promise.resolve({ etat: 'inconnu' });
    var ds = B.suivi_documents.map(function (s) { return { o: trouver('documents', s.document_id), v: trouver('document_versions', s.version_id) }; }).filter(function (x) { return x.o && x.v && x.o.dossier_id === d.id && !x.o.archive_le; });
    if (b.document !== undefined) {
      var f = ds.filter(function (x) { return x.o.id === b.document; })[0];
      return f ? stockage().createSignedUrl(f.v.chemin).then(function (r) { return r.error ? { erreur: r.error.message } : { etat: 'ouvert', url: r.data.signedUrl }; }) : Promise.resolve({ etat: 'inconnu' });
    }
    l.nb_visites++; l.derniere_visite = heure(0); garder();
    return Promise.resolve({ etat: 'ouvert', suivi: {
      reference: d.numero || 'Demande n° ' + d.id, prestation: d.prestation, objet: d.objet, lieu: [d.commune, d.quartier].filter(Boolean).join(', '), statut: d.statut,
      ouverte_le: d.date_ouverture || jour(0), prevue_le: d.date_prevue, message: l.message, expire_le: l.expire_le,
      demarches: !l.montrer_demarches ? [] : B.procedures.filter(function (p) { return p.dossier_id === d.id && p.statut !== 'abandonnee'; }).map(function (p) {
        return { titre: p.titre, administration: p.administration, statut: p.statut,
          etapes: B.procedure_etapes.filter(function (e) { return e.procedure_id === p.id; }).sort(function (x, y) { return x.ordre - y.ordre; }).map(function (e) { return { libelle: e.libelle, faite_le: e.date_faite }; }),
          pieces: B.procedure_pieces.filter(function (x) { return x.procedure_id === p.id; }).map(function (x) { return { libelle: x.libelle, recue: x.recue }; }) };
      }),
      documents: ds.map(function (x) { return { id: x.o.id, titre: x.o.titre, fichier: x.v.nom_fichier, taille: x.v.taille, depose_le: x.v.cree_le }; })
    } });
  }
  function equipe(b) {
    if (!estAdmin()) return { erreur: 'Réservé à la direction.' };
    var p = B.profils.filter(function (x) { return x.id === b.id; })[0];
    if (b.action === 'creer') {
      if (B.profils.some(function (x) { return x.email === b.email; })) return { erreur: 'Un compte existe déjà avec cet e-mail.' };
      var n = Object.assign({ id: 'essai-' + Date.now(), actif: true, lecture_seule: false }, b); delete n.action; B.profils.push(n); garder();
      return { email: b.email, envoye: false, raison: 'mode essai, aucun e-mail n’est envoyé', lien: '(lien fictif)' };
    }
    if (b.action === 'envoyer' || b.action === 'lien') return { email: p.email, envoye: false, raison: 'mode essai, aucun e-mail n’est envoyé', lien: '(lien fictif)' };
    if (p.id === compte.id) return { erreur: 'Vous ne pouvez pas désactiver votre propre compte.' };
    if (b.action === 'supprimer' && !B.dossiers.some(function (d) { return d.technicien_id === p.id; }) && !B.interventions.some(function (i) { return i.agent_id === p.id; }) && !B.pointages.some(function (i) { return i.agent_id === p.id; })) { B.profils = B.profils.filter(function (x) { return x !== p; }); garder(); return { supprime: true }; }
    p.actif = b.action === 'reactiver'; garder(); return { actif: p.actif };
  }
  function stockage() {
    return {
      upload: function (chemin, f) { fichiers[chemin] = f; return Promise.resolve({ data: { path: chemin }, error: null }); },
      download: function (chemin) {
        var f = fichiers[chemin] ? fichiers[chemin] : PLANS[chemin] ? new Blob([PLANS[chemin]()], { type: 'application/geo+json' }) : (chemin.indexOf('essai/') === 0 ? new Blob(['Document fictif de l’essai CGE SOLAM.\r\nCe fichier ne contient aucune donnée réelle.\r\n'], { type: 'text/plain' }) : null);
        return Promise.resolve(f ? { data: f, error: null } : { data: null, error: { message: 'Dans l’essai, un fichier déposé n’est plus disponible après rechargement de la page.' } });
      },
      createSignedUrl: function (chemin) { return this.download(chemin).then(function (r) { return r.error ? r : { data: { signedUrl: URL.createObjectURL(r.data) }, error: null }; }); },
      list: function (d) { return Promise.resolve({ data: Object.keys(fichiers).filter(function (c) { return c.indexOf(d + '/') === 0; }).map(function (c) { return { name: c.slice(d.length + 1) }; }), error: null }); },
      remove: function (l) { l.forEach(function (c) { delete fichiers[c]; }); return Promise.resolve({ data: [], error: null }); }
    };
  }

  // ---------- comptes ----------
  function connecter(email) {
    var p = B.profils.filter(function (x) { return x.email === email && x.actif !== false; })[0]; if (!p) return null;
    compte = p; try { sessionStorage.setItem(SESSION, email); } catch (e) { /* session gardée en mémoire */ }
    return { id: p.id, email: p.email };
  }
  var auth = {
    getSession: function () { var e = null; try { e = sessionStorage.getItem(SESSION); } catch (x) { /* rien */ } var u = e && connecter(e); return Promise.resolve({ data: { session: u ? { user: u, access_token: 'essai' } : null } }); },
    getUser: function () { return Promise.resolve({ data: { user: compte ? { id: compte.id, email: compte.email } : null } }); },
    signInWithPassword: function (i) { var u = connecter(i.email); return Promise.resolve(u ? { data: { user: u }, error: null } : { data: {}, error: { message: 'invalid' } }); },
    signOut: function () { compte = null; try { sessionStorage.removeItem(SESSION); } catch (e) { /* rien */ } return Promise.resolve({ error: null }); },
    resetPasswordForEmail: function () { return Promise.resolve({ error: { message: 'mode essai, aucun e-mail n’est envoyé.' } }); },
    updateUser: function () { return Promise.resolve({ data: {}, error: { message: 'pas de mot de passe dans l’essai.' } }); },
    onAuthStateChange: function () {}
  };

  // ---------- données inventées, datées par rapport à aujourd'hui ----------
  function depart() {
    var D = 'essai-direction', T = 'essai-technicien', C = 'essai-cartographe';
    var profil = function (id, nom, ini, email, role, plus) { return Object.assign({ id: id, nom: nom, initiales: ini, email: email, role: role, actif: true, acces_dossiers: true, acces_archives: false, acces_comptoir: false, acces_facturation: false, outils_metier: true, lecture_seule: false }, plus); };
    B = {};
    ['offre_bibliotheque', 'visites', 'journal_actions', 'journal_erreurs', 'dt_registre', 'ecad_localites', 'ecad_couches', 'donnees_experts', 'spatial_imports', 'parcelles', 'ilots', 'profiles', 'clients', 'dossiers', 'taches', 'journal', 'interventions', 'materiel', 'intervention_materiel', 'absences', 'documents', 'document_versions', 'suivi_liens', 'suivi_documents', 'pointages', 'pointage_temps', 'pointage_depenses', 'devis', 'devis_lignes', 'factures', 'facture_lignes', 'paiements', 'relances', 'procedure_modeles', 'procedures', 'procedure_etapes', 'procedure_pieces', 'connexions', 'alertes', 'parametres', 'couts_horaires', 'equipe_fiches'].concat(COMPTOIR, FACTURATION.slice(6)).forEach(function (t) { B[t] = []; });
    B.profils = [profil(D, 'Direction (démo)', 'DIR', 'direction@demo.example', 'admin'), profil(T, 'Technicien terrain (démo)', 'TT', 'technicien@demo.example', 'technicien'), profil(C, 'Cartographe (démo)', 'CA', 'cartographe@demo.example', 'technicien')];
    B.parametres = [['inactivite_min', '30'], ['seuil_echecs', '5'], ['duree_mdp_jours', '90'], ['longueur_mdp', '10'], ['tva_taux', '18'], ['devis_validite', '30'], ['echeance_jours', '30'], ['compta_tva_comptoir', 'oui'], ['conditions_location', 'Conditions à rédiger par le cabinet (exemple).'], ['cpt_clients', '411'], ['cpt_tva_collectee', '4431'], ['cpt_ventes', '706'], ['cpt_ventes_location', '7083'], ['cpt_ventes_impression', '7071'], ['cpt_caisse', '571'], ['cpt_banque', '521'], ['cpt_mobile_money', '5215'], ['cpt_fournisseurs', '401'], ['cpt_tva_deductible', '4452'], ['cpt_tva_deductible_immo', '4451']].map(function (x) { return { cle: x[0], valeur: x[1] }; });
    // Numéros donnés pour l'exemple : le plan comptable est à valider par le comptable du cabinet.
    B.comptes = [['241', 'Matériel et outillage'], ['401', 'Fournisseurs'], ['411', 'Clients'], ['4431', 'TVA facturée sur ventes'], ['4451', 'TVA récupérable sur immobilisations'], ['4452', 'TVA récupérable sur achats'], ['521', 'Banque'], ['5215', 'Mobile Money'], ['571', 'Caisse'], ['6053', 'Carburant et autres énergies'], ['6055', 'Fournitures de bureau'], ['608', 'Bornes et petites fournitures'], ['622', 'Locations'], ['706', 'Prestations de services'], ['7071', 'Impressions de plans'], ['7083', 'Locations de matériel']].map(function (x) { return { numero: x[0], libelle: x[1] }; });
    B.categories_achat = [['carburant', 'Carburant', '6053'], ['bornes', 'Bornes et matériaux', '608'], ['bureau', 'Fournitures de bureau', '6055'], ['loyer', 'Loyer', '622'], ['materiel', 'Matériel topographique', '241', true]].map(function (x, i) { return { code: x[0], libelle: x[1], compte: x[2], immobilisation: !!x[3], ordre: i }; });
    [['A0', 3000], ['A1', 2000], ['A2', 1000], ['A3', 500], ['A4', 100]].forEach(function (f) { ['nb', 'couleur'].forEach(function (c, i) { ['papier', 'calque'].forEach(function (s, j) { B.tarifs_impression.push({ format: f[0], couleur: c, support: s, prix: f[1] * (1 + i) * (1 + j) }); }); }); });
    compte = B.profils[0];
    var ajout = function (t, v) { var r = new Requete(t).insert(v).executer(); if (r.error) throw new Error(t + ' : ' + r.error.message); return Array.isArray(v) ? r.data : r.data[0]; };
    var change = function (t, id, v) { var r = new Requete(t).update(v).eq('id', id).executer(); if (r.error) throw new Error(t + ' : ' + r.error.message); };
    var c = ajout('clients', [
      { nom: 'Famille Exemple', telephone: '00 00 00 00 01', commune: 'Bingerville', adresse: 'Adresse fictive 1' },
      { nom: 'SCI Démonstration', type: 'entreprise', contact: 'Gérance (démo)', telephone: '00 00 00 00 02', commune: 'Cocody', adresse: 'Adresse fictive 2' },
      { nom: 'Mairie Exemple', type: 'collectivite', contact: 'Service technique (démo)', telephone: '00 00 00 00 03', commune: 'Bondoukou', adresse: 'Adresse fictive 3' },
      { nom: 'Coopérative Modèle', type: 'entreprise', telephone: '00 00 00 00 04', commune: 'Bondoukou', adresse: 'Adresse fictive 4' }]);
    var affaire = function (cl, v, statut) { var d = ajout('dossiers', Object.assign({ client_id: cl.id, client_nom: cl.nom, client_tel: cl.telephone, commune: cl.commune }, v)); if (statut) change('dossiers', d.id, { statut: statut }); return d; };
    var d1 = affaire(c[0], { prestation: 'foncier', objet: 'Bornage contradictoire et dossier d’ACD', adresse_site: 'Lot 00, îlot 00 (fictif)', mots_cles: 'bornage, ACD', bc_numero: 'BC-DÉMO-1', bc_date: jour(-40), bc_montant: 590000, technicien_id: T, date_prevue: jour(1), localisation: '5.3553, -3.8851' }, 'terrain');
    var d2 = affaire(c[1], { prestation: 'topographie', objet: 'Levé topographique d’un terrain de 2 ha', adresse_site: 'Site fictif', mots_cles: 'levé, courbes', bc_numero: 'BC-DÉMO-2', bc_date: jour(-25), bc_montant: 1180000, technicien_id: C, date_prevue: jour(-6), priorite: 'urgente', localisation: 'https://www.google.com/maps/place/Exemple/@5.36,-3.96,15z' }, 'traitement');
    var d3 = affaire(c[2], { prestation: 'foncier', objet: 'Implantation d’un lotissement', mots_cles: 'lotissement, implantation', bc_numero: 'BC-DÉMO-3', bc_date: jour(-12), bc_montant: 2950000, technicien_id: T, date_prevue: jour(4), localisation: 'Derrière le marché (exemple)' });
    affaire(c[3], { prestation: 'foncier', objet: 'Délimitation pour certificat foncier', mots_cles: 'certificat foncier', technicien_id: null, date_prevue: jour(-9), localisation: '30N 387000 888000' });
    [[d1, ['Pièces foncières du client collectées', 'Riverains convoqués', 'GNSS prêt'], 2], [d2, ['Devis validé par le client', 'Système de coordonnées du chantier défini', 'Rendez-vous confirmé'], 3], [d3, ['Plan de lotissement récupéré', 'Bornes commandées', 'GNSS prêt'], 1]].forEach(function (x) { ajout('taches', x[1].map(function (l, i) { return { dossier_id: x[0].id, libelle: l, ordre: i, fait: i < x[2] }; })); });
    var m = ajout('materiel', [{ designation: 'Récepteur GNSS, base (démo)', categorie: 'gnss', prochain_etalonnage: jour(20) }, { designation: 'Récepteur GNSS, mobile (démo)', categorie: 'gnss', prochain_etalonnage: jour(200) }].map(function (x) { return Object.assign({ marque: '', modele: '', numero_serie: 'FICTIF' }, x); }).slice(0, 1));
    m = m.concat(ajout('materiel', { designation: 'Récepteur GNSS, mobile (démo)', categorie: 'gnss', marque: '', modele: '', numero_serie: 'FICTIF', prochain_etalonnage: jour(200) }));
    m = m.concat(ajout('materiel', { designation: 'Station totale (démo)', categorie: 'station_totale', marque: '', modele: '', numero_serie: 'FICTIF', prochain_etalonnage: jour(-5) }));
    ajout('materiel', { designation: 'Véhicule de terrain (démo)', categorie: 'vehicule', marque: '', modele: '', numero_serie: 'FICTIF', etat: 'maintenance' });
    var nv = ajout('materiel', { designation: 'Niveau optique (démo)', categorie: 'niveau', marque: '', modele: '', numero_serie: 'FICTIF', louable: true, tarif_jour: 10000, caution: 50000 });
    var iv = ajout('interventions', [
      { dossier_id: d1.id, agent_id: T, jour: jour(1), heure_debut: '08:00', heure_fin: '12:00', adresse: 'Bingerville (site fictif)', consignes: 'Bornage en présence des riverains' },
      { dossier_id: d3.id, agent_id: T, jour: jour(4), heure_debut: '07:30', heure_fin: '16:00', adresse: 'Bondoukou (site fictif)', consignes: 'Première journée d’implantation' },
      { dossier_id: d2.id, agent_id: C, jour: jour(0), heure_debut: '09:00', heure_fin: '17:00', lieu: 'bureau', consignes: 'Calcul et dessin du plan' },
      { dossier_id: d2.id, agent_id: T, jour: jour(-6), heure_debut: '08:00', heure_fin: '15:00', adresse: 'Cocody (site fictif)', statut: 'realisee', compte_rendu: 'Levé terminé (exemple)' }]);
    ajout('intervention_materiel', [{ intervention_id: iv[0].id, materiel_id: m[0].id }, { intervention_id: iv[0].id, materiel_id: m[1].id }, { intervention_id: iv[1].id, materiel_id: m[2].id }]);
    ajout('absences', { agent_id: C, motif: 'formation', du: jour(2), au: jour(3), notes: 'Exemple' });
    // Étapes données pour l'exemple : à régler avec la pratique du cabinet.
    var mo = ajout('procedure_modeles', [
      { nom: 'Dossier d’ACD (modèle à adapter)', administration: 'Service à préciser', etapes: [{ l: 'Constitution du dossier', d: 15 }, { l: 'Dossier technique et signature du géomètre-expert', d: 15 }, { l: 'Dépôt du dossier', d: 7 }, { l: 'Instruction', d: 90 }, { l: 'Remise au client', d: 7 }], pieces: ['Pièce d’identité', 'Attestation ou lettre d’attribution', 'Plan du terrain'] },
      { nom: 'Bornage contradictoire (modèle à adapter)', administration: '', etapes: [{ l: 'Convocation des riverains', d: 10 }, { l: 'Bornage sur le terrain', d: 7 }, { l: 'Procès-verbal signé', d: 7 }], pieces: ['Titre ou attestation', 'Contacts des riverains'] }]);
    var pr = ajout('procedures', { dossier_id: d1.id, titre: mo[0].nom, administration: mo[0].administration, date_debut: jour(-38) });
    ajout('procedure_etapes', mo[0].etapes.map(function (e, i) { return { procedure_id: pr.id, ordre: i, libelle: e.l, delai_jours: e.d, date_debut: i === 0 ? jour(-38) : i === 1 ? jour(-20) : null, date_faite: i === 0 ? jour(-20) : null }; }));
    ajout('procedure_pieces', mo[0].pieces.map(function (l, i) { return { procedure_id: pr.id, libelle: l, recue: i < 2, date_recue: i < 2 ? jour(-30) : null }; }));
    [[d1, 'Procès-verbal de bornage (projet)', 'rapport', 'bornage', 'Procès-verbal de bornage contradictoire, document fictif pour l’essai.'], [d2, 'Plan topographique', 'plan', 'courbes', 'Plan topographique au 1/500, document fictif pour l’essai.'], [d2, 'Carnet de terrain', 'calcul', 'GNSS', 'Carnet de terrain, points fictifs.']].forEach(function (x, i) {
      var doc = ajout('documents', { dossier_id: x[0].id, titre: x[1], categorie: x[2], mots_cles: x[3] });
      ajout('document_versions', { document_id: doc.id, chemin: 'essai/' + (i + 1) + '.txt', nom_fichier: 'document-fictif-' + (i + 1) + '.txt', taille: 108, type_mime: 'text/plain', texte: x[4] });
      if (i === 1) change('documents', doc.id, { etat: 'valide' });
    });
    var dv = ajout('devis', [{ client_id: c[1].id, dossier_id: d2.id, objet: 'Levé topographique de 2 ha', date_devis: jour(-30) }]).concat(ajout('devis', { client_id: c[3].id, objet: 'Délimitation pour certificat foncier', date_devis: jour(-3) }));
    ajout('devis_lignes', [{ devis_id: dv[0].id, ordre: 0, designation: 'Levé topographique (montant fictif)', quantite: 2, unite: 'ha', prix_unitaire: 400000 }, { devis_id: dv[0].id, ordre: 1, designation: 'Plan et rapport (montant fictif)', quantite: 1, unite: 'forfait', prix_unitaire: 200000 }, { devis_id: dv[1].id, ordre: 0, designation: 'Délimitation (montant fictif)', quantite: 1, unite: 'forfait', prix_unitaire: 350000 }]);
    change('devis', dv[0].id, { statut: 'accepte' }); change('devis', dv[1].id, { statut: 'envoye' });
    var fa = ajout('factures', { type: 'acompte', client_id: c[1].id, dossier_id: d2.id, devis_id: dv[0].id, objet: 'Acompte 50 % · Levé topographique', echeance: jour(-4) });
    ajout('facture_lignes', { facture_id: fa.id, ordre: 0, designation: 'Acompte de 50 % (montant fictif)', quantite: 1, unite: 'forfait', prix_unitaire: 500000 });
    change('factures', fa.id, { statut: 'emise' });
    ajout('paiements', { facture_id: fa.id, montant: 300000, mode: 'virement', reference: 'FICTIF' });
    var lo = ajout('locations', { client_id: c[3].id, piece_identite: 'FICTIF', date_sortie: jour(-1), retour_prevu: jour(2), jours: 3, total: 30000, paye: 30000, mode_paiement: 'especes', caution_montant: 50000, caution_statut: 'encaissee', statut: 'en_cours' });
    ajout('location_lignes', { location_id: lo.id, materiel_id: nv.id, tarif_jour: 10000 });
    var im = ajout('impressions', { client_nom: 'Client de passage (démo)', total: 8000, paye: 5000, mode_paiement: 'wave' });
    ajout('impression_lignes', { impression_id: im.id, designation: 'Plan fictif', format: 'A1', couleur: 'couleur', support: 'papier', quantite: 2, prix_unitaire: 4000 });
    var fo = ajout('fournisseurs', [{ nom: 'Station Exemple', categorie: 'carburant' }]).concat(ajout('fournisseurs', { nom: 'Quincaillerie Démo', categorie: 'bornes' }));
    var ac = ajout('achats', { fournisseur_id: fo[0].id, date_achat: jour(-2), echeance: jour(-2), categorie: 'carburant', dossier_id: d1.id, objet: 'Carburant de mission (montant fictif)', total_ht: 40000, tva_taux: 18, total_tva: 7200, tva_deductible: true });
    ajout('achat_paiements', { achat_id: ac.id, montant: 47200, mode: 'especes' });
    ajout('achats', { fournisseur_id: fo[1].id, date_achat: jour(-1), echeance: jour(20), categorie: 'bornes', dossier_id: d3.id, objet: '50 bornes (montant fictif)', total_ht: 150000, tva_taux: 18, total_tva: 27000, tva_deductible: true });
    // Heures fictives ; le cartographe reste sans coût horaire pour montrer une marge incomplète.
    var lundi = -6 - (new Date().getDay() + 6) % 7 - 1; // lundi de la semaine passée
    var po = ajout('pointages', [{ agent_id: T, semaine: jour(lundi), statut: 'valide' }]).concat(ajout('pointages', { agent_id: C, semaine: jour(lundi), statut: 'soumis' }));
    ajout('pointage_temps', [{ pointage_id: po[0].id, dossier_id: d2.id, jour: jour(lundi + 1), activite: 'terrain', heures: 7, notes: 'Exemple' }, { pointage_id: po[0].id, dossier_id: d1.id, jour: jour(lundi + 2), activite: 'terrain', heures: 6, notes: 'Exemple' }, { pointage_id: po[1].id, dossier_id: d2.id, jour: jour(lundi + 2), activite: 'bureau', heures: 5, notes: 'Exemple' }, { pointage_id: po[0].id, dossier_id: null, jour: jour(lundi + 3), activite: 'administratif', heures: 2, notes: 'Exemple' }]);
    ajout('pointage_depenses', { pointage_id: po[0].id, dossier_id: d2.id, jour: jour(lundi + 1), nature: 'repas', montant: 5000, notes: 'Exemple' });
    B.couts_horaires = [{ agent_id: T, cout_horaire: 3000 }];
    B.offre_bibliotheque = [];
    ajout('offre_bibliotheque', [
      { genre: 'cabinet', titre: 'CGE SOLAM', donnees: { ordre: '000/0000 (exemple)', creation: '2020-01-01', forme: 'Forme exemple' } },
      { genre: 'personne', titre: 'Awa Exemple', ordre: 0, donnees: { fonction: 'Chef de mission', diplome: 'Ingénieur géomètre', nationalite: 'Ivoirienne', experience: '12' } },
      { genre: 'personne', titre: 'Yao Exemple', ordre: 1, donnees: { fonction: 'Opérateur technique', diplome: 'Technicien supérieur géomètre', nationalite: 'Ivoirienne', experience: '5', a_verifier: '2019' } },
      { genre: 'reference', titre: 'Levé topographique d’un site industriel de 10 ha (exemple)', ordre: 0, donnees: { client: 'Société Fictive', montant: '3000000', lieu: 'Ville Exemple', duree: '1 mois', debut: 'Mars 2025', fin: 'Avril 2025', effectif: '6 personnes', description: 'État des lieux avant aménagement (exemple).', services: 'Levé de détail\nNivellement général\nPlan topographique' } },
      { genre: 'reference', titre: 'Bornage de 40 lots (exemple)', ordre: 1, donnees: { client: 'Commune Démonstration', montant: '5000000', lieu: 'Bourg Exemple', duree: '2 mois', debut: 'Juin 2024', services: 'Bornage\nDossier technique' } }]);
    B.equipe_membres = [{ agent_id: crypto.randomUUID(), nom: 'Koffi Exemple', bureau: 'Abidjan', poste: 'Aide topo', a_verifier: '2019' }];
    B.equipe_fiches = [{ agent_id: T, bureau: 'Bondoukou', poste: 'Technicien géomètre', date_entree: jour(-800) }];
    var op = ajout('opportunites', [
      { objet: 'Levé topographique d’une voie communale (exemple)', organisme: c[2].nom, client_id: c[2].id, commune: c[2].commune, reference: 'AO-FICTIF-01', source: 'Journal (exemple)', lieu_depot: 'Service fictif', echeance: jour(5), heure_limite: '10:00', montant: 4500000, statut: 'preparation', responsable_id: D }]);
    ajout('opportunites', { type: 'prospect', objet: 'Bornage de dix lots (exemple)', organisme: 'Promoteur Exemple', telephone: '00 00 00 00 05', commune: 'Bingerville', source: 'Recommandation (exemple)', echeance: jour(-2), montant: 1500000, statut: 'preparation', responsable_id: D });
    ajout('opportunites', { objet: 'Plan de lotissement (exemple)', organisme: 'Commune Démonstration', reference: 'AO-FICTIF-02', echeance: jour(-30), montant: 3200000, statut: 'perdu', date_resultat: jour(-10), attributaire: 'Cabinet Exemple', montant_attribue: 2900000, motif: 'Offre moins-disante (exemple)' });
    ajout('opportunite_pieces', ['Registre du commerce', 'Attestation de régularité fiscale', 'Offre technique', 'Offre financière'].map(function (l, i) { return { opportunite_id: op[0].id, libelle: l, ordre: i, prete: i < 2, prete_le: i < 2 ? jour(-1) : null }; }));
    [[d1, 'Affaire créée en projet (exemple).'], [d2, 'Levé terminé, plan en cours de dessin (exemple).'], [d3, 'Implantation programmée avec la commune (exemple).']].forEach(function (x) { ajout('journal', { dossier_id: x[0].id, message: x[1] }); });
    var pf = planFictif(), lieu = 'Lotissement fictif';
    B.parcelles = pf.lots.map(function (l, i) { return { id: crypto.randomUUID(), import_id: null, geometry: l.geometry, reference: 'DÉMO-I' + l.ilot + '-L' + l.lot, ilot: l.ilot, lot: l.lot, localite: lieu, surface: l.surface, statut: ['Bornée', 'Validée', 'En étude'][i % 3], occupation: 'Habitation (exemple)', operation: 'Exemple', approuve: i % 3 === 1 ? 'OUI' : 'NON' }; });
    B.ilots = pf.ilots.map(function (l) { return { id: crypto.randomUUID(), import_id: null, geometry: l.geometry, reference: 'DÉMO-I' + l.numero, numero: l.numero, surface: l.surface }; });
    var ec = ajout('ecad_localites', { nom: 'Localité fictive', region: 'exemple', zone_utm: 30, lat: 5.355, lon: -3.866 });
    ajout('ecad_couches', [{ localite_id: ec.id, nom: 'Parcelles fictives', genre: 'parcelles', chemin: 'essai/parcelles.geojson', nb_objets: 30, surface_m2: 16500, source: 'exemple' }, { localite_id: ec.id, nom: 'Îlots fictifs', genre: 'ilots', chemin: 'essai/ilots.geojson', nb_objets: 3, surface_m2: 16500, source: 'exemple' }]);
    // Étale l'historique fictif sur les dernières semaines
    B.journal_actions.forEach(function (x, i, l) { var d = new Date(); d.setHours(d.getHours() - Math.round(Math.pow(1 - i / l.length, 1.5) * 24 * 26)); x.le = d.toISOString(); if (i % 3) x.user_id = i % 3 === 1 ? T : C; });
    compte = null; garder();
  }

  try { B = JSON.parse(localStorage.getItem(CLE)); } catch (e) { B = null; }
  if (!B || !B.profils) depart();
  ['suivi_liens', 'suivi_documents', 'equipe_fiches', 'equipe_membres', 'offre_bibliotheque'].forEach(function (t) { B[t] = B[t] || []; }); // essai commencé avant l'arrivée de ces tables

  window.supabase = { createClient: function () { return { auth: auth, from: function (t) { return new Requete(t); }, rpc: rpc, storage: { from: stockage }, functions: { invoke: function (n, o) { return Promise.resolve(n === 'suivi' ? suivi(o.body) : equipe(o.body)).then(function (d) { return { data: d, error: null }; }); } } }; } };

  if (!$('essai')) return; // carte foncière, levé et vérification : seule la base fictive est utile
  $('essai').classList.remove('hide'); $('gateEssai').classList.remove('hide');
  ['gUser', 'gPass', 'gBtn', 'gForgot'].forEach(function (id) { var e = $(id), l = document.querySelector('label[for=' + id + ']'); e.classList.add('hide'); if (l) l.classList.add('hide'); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-essai]'), function (b) { b.addEventListener('click', function () { $('gUser').value = b.dataset.essai; $('gPass').value = 'essai'; $('gateForm').requestSubmit(); }); });
  $('btnPwd').classList.add('hide');
  $('essaiRaz').addEventListener('click', function () { try { localStorage.removeItem(CLE); localStorage.removeItem('cge_essai_5'); } catch (e) { /* rien */ } auth.signOut().then(function () { location.reload(); }); });
})();
