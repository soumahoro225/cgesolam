/* CGE SOLAM · page ouverte par un client avec son lien privé. Le code du lien est après # dans l'adresse. */
(function () {
  'use strict';
  var CFG = window.CGE_CONFIG, CAB = CFG.cabinet, $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function jour(d) { var p = String(d).slice(0, 10).split('-'); return new Date(+p[0], p[1] - 1, +p[2]).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function taille(n) { return n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' Ko' : (n / 1048576).toFixed(1).replace('.', ',') + ' Mo'; }
  var PRESTA = { foncier: 'Foncier', topographie: 'Topographie', sig: 'Cartographie (SIG)', photogrammetrie: 'Photogrammétrie', copropriete: 'Étude de copropriété', impression: 'Impression', autre: 'Votre dossier' };
  // [statut de l'affaire, nom de l'étape, phrase quand l'étape est en cours]
  var ETAPES = [
    ['demande', 'Demande reçue', 'Votre demande est enregistrée.'],
    ['preparation', 'Préparation', 'Nous préparons votre dossier.'],
    ['terrain', 'Terrain', 'Le travail sur le terrain est en cours.'],
    ['traitement', 'Traitement', 'Nous traitons les données de votre dossier.'],
    ['controle', 'Contrôle qualité', 'Votre dossier est en cours de contrôle.'],
    ['livre', 'Livré', 'Votre dossier est terminé et livré.']
  ];
  var tel = CAB.telephone.replace(/[^+\d]/g, '');
  $('contact').innerHTML = 'Appelez le <a href="tel:' + esc(tel) + '">' + esc(CAB.telephone) + '</a> ou écrivez à <a href="mailto:' + esc(CAB.email) + '">' + esc(CAB.email) + '</a>.';
  $('noteEssai').hidden = !!CFG.base.url;

  var base = window.supabase.createClient(CFG.base.url, CFG.base.cle, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }), jeton = '';
  function appeler(corps) { return base.functions.invoke('suivi', { body: Object.assign({ jeton: jeton }, corps) }).then(function (r) { if (r.error || !r.data || r.data.erreur) throw new Error('indisponible'); return r.data; }); }

  function message(titre, texte, reessayer) {
    $('m').innerHTML = '<div class="haut"><h1>' + titre + '</h1><p>' + texte + '</p></div>' + (reessayer ? '<section><button class="btn" type="button" id="re">Réessayer</button></section>' : '');
    if (reessayer) $('re').addEventListener('click', ouvrir);
  }
  function frise(liste, col) { return '<ol class="etapes' + (col ? ' col' : '') + '">' + liste.map(function (e) { return '<li class="' + e.cls + '">' + esc(e.nom) + '<small>' + esc(e.note) + '</small></li>'; }).join('') + '</ol>'; }

  function afficher(s) {
    var rang = ETAPES.findIndex(function (e) { return e[0] === s.statut; }), fini = s.statut === 'livre', annule = s.statut === 'annule', auj = new Date().toLocaleDateString('sv-SE');
    var h = '<div class="haut"><p class="ref">Dossier ' + esc(s.reference) + '</p><h1>' + esc(s.objet || PRESTA[s.prestation] || 'Votre dossier') + '</h1>'
      + '<p>' + [s.objet && s.prestation !== 'autre' ? PRESTA[s.prestation] : '', s.lieu, 'ouvert le ' + jour(s.ouverte_le)].filter(Boolean).map(esc).join(' · ') + '</p>'
      + '<p class="etat">' + (annule ? 'Ce dossier est annulé.' : rang >= 0 ? ETAPES[rang][2] : '') + '</p>'
      + (s.prevue_le && !fini && !annule && s.prevue_le >= auj ? '<p style="margin-top:4px">Date prévue : ' + jour(s.prevue_le) + '</p>' : '') + '</div>';
    if (s.message) h += '<section><h2>Message du cabinet</h2><p class="mot">' + esc(s.message) + '</p></section>';
    if (!annule && rang >= 0) h += '<section><h2>Avancement</h2>' + frise(ETAPES.map(function (e, i) { return i < rang || fini ? { nom: e[1], note: 'Terminé', cls: 'f' } : i === rang ? { nom: e[1], note: 'En cours', cls: 'c' } : { nom: e[1], note: 'À venir', cls: 'v' }; })) + '</section>';
    h += '<section><h2>Vos documents</h2>' + (s.documents.length ? '<ul class="liste docs">' + s.documents.map(function (d) { return '<li><div><h3>' + esc(d.titre) + '</h3><small>' + esc(d.fichier) + ' · ' + taille(d.taille) + ' · ' + jour(d.depose_le) + '</small></div><button class="btn" type="button" data-doc="' + d.id + '" aria-label="Télécharger ' + esc(d.titre) + '">Télécharger</button></li>'; }).join('') + '</ul><p class="err" id="errDoc" role="alert"></p>'
      : '<p>Aucun document pour le moment. Ils apparaîtront ici quand le cabinet les partagera.</p>') + '</section>';
    if (s.demarches.length) h += '<section><h2>Démarches administratives</h2>' + s.demarches.map(function (p) {
      var trouve = false, termine = p.statut === 'terminee';
      return '<div class="dem"><h3>' + esc(p.titre) + '</h3><p>' + esc(p.administration) + (termine ? (p.administration ? ' · ' : '') + '<span class="k">Terminée</span>' : '') + '</p>'
        + frise(p.etapes.map(function (e) { if (e.faite_le) return { nom: e.libelle, note: 'Fait le ' + jour(e.faite_le), cls: 'f' }; if (!trouve && !termine) { trouve = true; return { nom: e.libelle, note: 'En cours', cls: 'c' }; } return { nom: e.libelle, note: termine ? 'Sans date' : 'À venir', cls: 'v' }; }), true)
        + (p.pieces.length ? '<h4>Pièces à fournir</h4><ul class="liste">' + p.pieces.map(function (x) { return '<li><span>' + esc(x.libelle) + '</span>' + (x.recue ? '<span class="k">Reçue</span>' : '<span class="a">À fournir</span>') + '</li>'; }).join('') + '</ul>' : '') + '</div>';
    }).join('') + '</section>';
    h += '<section><p style="color:var(--soft);font-size:15.5px">Lien valable jusqu’au ' + jour(s.expire_le) + '.</p></section>';
    $('m').innerHTML = h;
    Array.prototype.forEach.call(document.querySelectorAll('[data-doc]'), function (b) { b.addEventListener('click', function () { telecharger(b, s.documents.filter(function (d) { return d.id === +b.dataset.doc; })[0]); }); });
  }

  function telecharger(b, d) {
    b.disabled = true; b.textContent = 'Préparation…'; $('errDoc').textContent = '';
    appeler({ document: d.id }).then(function (r) {
      if (r.etat !== 'ouvert') { $('errDoc').textContent = 'Ce document n’est plus partagé. Rechargez la page ou contactez le cabinet.'; return; }
      var a = document.createElement('a'); a.href = r.url; a.download = d.fichier; document.body.appendChild(a); a.click(); a.remove();
    }).catch(function () { $('errDoc').textContent = 'Téléchargement impossible. Vérifiez votre connexion Internet, puis réessayez.'; })
      .then(function () { b.disabled = false; b.textContent = 'Télécharger'; });
  }

  function ouvrir() {
    jeton = location.hash.slice(1).trim().toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(jeton)) { message('Lien incomplet', 'Ouvrez le lien reçu du cabinet en entier, sans en couper la fin.'); return; }
    message('Votre dossier', 'Chargement…');
    appeler({}).then(function (r) {
      if (r.etat === 'ouvert') afficher(r.suivi); else message('Ce lien n’est plus valable', 'Il a expiré ou a été remplacé. Demandez un nouveau lien au cabinet.');
    }).catch(function () { message('Page indisponible pour le moment', 'Vérifiez votre connexion Internet, puis réessayez.', true); });
  }
  addEventListener('hashchange', ouvrir);
  ouvrir();
})();
