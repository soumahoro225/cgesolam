/* CGE SOLAM · relevé des erreurs techniques rencontrées par l'équipe, pour l'onglet « Logs et métriques » */
(function () {
  'use strict';
  var sb = null, appareil = '', attente = [], vues = {}, envois = 0;
  var IGNORE = /^(Script error\.?|ResizeObserver loop.*)$/;

  function page() {
    var p = (location.hash || '#dossiers').slice(1).split('?')[0], b = document.querySelector('#panel-' + CSS.escape(p) + ' .subtabs button[data-grp][aria-selected=true]');
    [].forEach.call(document.querySelectorAll('#panel-' + CSS.escape(p) + ' .subtabs:not(.hide) button[data-grp][aria-selected=true]'), function (x) { b = x; });
    return p + (b ? ' / ' + b.dataset.sub : '');
  }
  function noter(message, source) {
    message = String(message || '').trim().slice(0, 500); source = String(source || '').slice(0, 200);
    if (!message || IGNORE.test(message)) return;
    var cle = message + '|' + source, t = Date.now();
    if (vues[cle] && t - vues[cle] < 30000) return; // une boucle en erreur ne doit pas noyer la base
    vues[cle] = t;
    var e = { p_message: message, p_source: source, p_page: page() };
    if (sb) envoyer(e); else if (attente.length < 10) attente.push(e);
  }
  function envoyer(e) {
    if (++envois > 50) return;
    e.p_appareil = appareil;
    sb.rpc('noter_erreur', e).then(function () {}, function () {});
  }
  function court(u) { try { return new URL(u, location.href).pathname.split('/').slice(-2).join('/'); } catch (x) { return ''; } }

  addEventListener('error', function (e) { if (e.message) noter(e.message, court(e.filename) + (e.lineno ? ':' + e.lineno : '')); });
  addEventListener('unhandledrejection', function (e) { var r = e.reason; if (r && r.name === 'AbortError') return; noter(r && r.message || r, 'promesse'); });

  window.cgeErreurs = {
    // Une fois le membre connecté : envoie aussi ce qui a été relevé pendant l'ouverture
    brancher: function (client, app) { sb = client; appareil = app; attente.splice(0).forEach(envoyer); },
    // Remplace fetch pour la base : relève les refus et les pannes, sans jamais noter les filtres ni les données envoyées
    fetch: function (u, o) {
      var url = new URL(typeof u === 'string' ? u : u.url || String(u), location.href), chemin = url.pathname;
      var suivi = chemin.indexOf('/auth/') !== 0 && chemin.indexOf('/rpc/noter_') < 0, m = (o && o.method || 'GET');
      // Un nom de fichier peut désigner un client : seul l'espace de fichiers est gardé.
      var source = m + ' ' + (chemin.indexOf('/storage/') === 0 ? 'fichiers' : chemin.replace(/^\/(rest|functions)\/v1\//, ''));
      return fetch(u, o).then(function (r) {
        if (suivi && r.status >= 400) r.clone().json().then(function (d) { if (d.code !== 'PGRST116') noter(d.message || d.error || 'Erreur ' + r.status, source + ' (' + r.status + ')'); }, function () { noter('Erreur ' + r.status, source); });
        return r;
      }, function (e) { if (suivi && e.name !== 'AbortError') noter('Base injoignable : ' + e.message, source); throw e; });
    }
  };
})();
